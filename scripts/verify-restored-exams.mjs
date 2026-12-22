import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { getUnseenQuestions } from '../src/lib/practiceHistory.js';
import { summarizeWrongAnswers } from '../src/lib/wrongAnswers.js';
import { restoredExamSolutions } from '../src/data/restoredExamSolutions.js';
import { pickRestoredExamQuestion } from '../src/lib/restoredExamPractice.js';
import { getRestoredProblemBlocks } from '../src/lib/restoredProblemPresentation.js';

const source = JSON.parse(readFileSync('src/data/restoredExamsSource.json', 'utf8'));
const authModule = '\0restored-exam-test-auth';
const server = await createServer({ configFile: false, plugins: [react(), {
  name: 'restored-exam-test-auth',
  enforce: 'pre',
  resolveId(id) { if (id === '../contexts/AuthContext') return authModule; },
  load(id) { if (id === authModule) return 'export let testAuth = {}; export function setTestAuth(value) { testAuth = value; } export function useAuth() { return testAuth; } export function getSafeReturnPath(value) { return value; }'; },
}], server: { middlewareMode: true, hmr: false } });
try {
  const { restoredExams, restoredExamQuestions } = await server.ssrLoadModule('/src/data/restoredExams.js');
  const { RestoredBlocks, default: RestoredExamPanel } = await server.ssrLoadModule('/src/components/RestoredExamPanel.jsx');
  const { setTestAuth } = await server.ssrLoadModule(authModule);
  const { default: ProtectedRoute } = await server.ssrLoadModule('/src/components/ProtectedRoute.jsx');
  const { default: RestoredExamPrivatePage } = await server.ssrLoadModule('/src/pages/RestoredExamPrivatePage.jsx');
  assert.equal(restoredExams.length, 11);
  assert.equal(restoredExamQuestions.length, 220);
  assert.equal(new Set(restoredExamQuestions.map(q => q.id)).size, 220);
  const posts = ['562', '561', '558', '554', '540', '495', '483', '476', '453', '420', '372'];
  let images = 0;
  for (const [i, exam] of restoredExams.entries()) {
    assert.ok(exam.sourceUrl.endsWith(`/${posts[i]}`));
    assert.equal(exam.author, 'Life-Journey');
    assert.equal(exam.license, 'https://creativecommons.org/licenses/by/4.0/');
    assert.match(exam.sourceSha256, /^[a-f0-9]{64}$/);
    assert.equal(exam.questions.length, 20);
    assert.equal(restoredExamSolutions[exam.id].length, 20);
    assert.deepEqual(exam.questions.map(q => q.number), Array.from({ length: 20 }, (_, n) => n + 1));
    for (const q of exam.questions) {
      assert.ok(q.blocks.length > 0 && q.answerBlocks.length > 0);
      assert.ok(q.explanation.every(step => step.length >= 20), `${q.id}: 충분한 풀이 설명`);
      const original = source[i].questions[q.number - 1];
      assert.deepEqual(q.blocks, original.blocks, `${q.id}: 문제 조건·숫자·코드 보존`);
      const displayed = getRestoredProblemBlocks(q);
      if (q.blocks.some(block => block.type === 'image')) {
        images++;
        assert.ok(displayed.length >= q.blocks.length, `${q.id}: 자료 누락`);
        assert.ok(displayed.some(b => ['table', 'diagram', 'code'].includes(b.type) || b.text?.includes('→')), q.id);
      }
      for (const blocks of [displayed, q.answerBlocks]) {
        const html = renderToStaticMarkup(createElement(RestoredBlocks, { blocks }));
        assert(!html.includes('<img'), `${q.id}: 원문 이미지 직접 표시 금지`);
        for (const block of blocks) {
          assert.ok(['text', 'code', 'diagram', 'table'].includes(block.type), q.id);
          if (block.type === 'diagram') {
            assert.ok(html.includes('<svg') && html.includes('<details>') && html.includes('role="img"'));
            assert.ok(!html.includes('undefined') && block.description.length > 20, q.id);
          } else if (block.type === 'table') {
            assert.ok(block.rows.length > 0 && html.includes('<table'));
            assert.ok(block.rows.every(row => row.length === block.rows[0].length), `${q.id}: 각 행의 열 수 일치`);
          } else {
            assert.equal(typeof block.text, 'string');
            assert.ok(block.text.trim());
            const escaped = block.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
            assert.ok(html.includes(escaped), `${q.id}: ${block.type} 원문 렌더링 보존`);
          }
        }
      }
    }
  }
  const lookup = new Map(restoredExamQuestions.map(q => [`exam:${q.id}`, q]));
  for (const q of restoredExamQuestions) {
    const blocks = getRestoredProblemBlocks(q).filter(b => b.type === 'table');
    const html = renderToStaticMarkup(createElement(RestoredBlocks, { blocks }));
    assert.equal((html.match(/<thead>/gu) ?? []).length, blocks.length, `${q.id}: 표 머리글 분리`);
    assert.equal((html.match(/<td\b/gu) ?? []).length, blocks.reduce((n, b) => n + b.rows.slice(1).flat().length, 0), `${q.id}: 본문 셀 유실 없음`);
    if (blocks.some(b => b.rows.slice(1).flat().includes(''))) assert(html.includes('aria-label="답안 빈칸"'));
  }
  const codeQuestions = restoredExamQuestions.filter(q => q.walkthrough);
  assert.equal(codeQuestions.length, 109);
  for (const q of codeQuestions) {
    setTestAuth({ appRole: 'pro', isLoading: false, user: { id: 'test-user' } });
    const before = renderToStaticMarkup(createElement(RestoredExamPanel, { question: q }));
    assert(!before.includes('restored-walk-steps') && !before.includes('다음에 헷갈리지 않으려면'), `${q.id}: 제출 전 해설 숨김`);
    const reviewed = renderToStaticMarkup(createElement(RestoredExamPanel, { question: q, reviewAttempt: { is_correct: false } }));
    assert(reviewed.includes('풀이 과정 · 코드 위치별로 따라가기') && reviewed.includes('restored-walk-steps'), `${q.id}: 기록·오답 해설`);
    assert(reviewed.includes(q.language === 'SQL' ? '주석으로 보는 SQL' : '주석으로 보는 코드'));
    for (const role of ['user','invalid']) {
      setTestAuth({ appRole: role, isLoading: false });
      const hidden = renderToStaticMarkup(createElement(RestoredExamPanel, { question: q, reviewAttempt: { is_correct: false } }));
      assert(!hidden.includes('restored-walk-steps') && !hidden.includes('주석으로 보는'), `${q.id}: 일반 권한 차단`);
    }
  }
  console.log('PASS: 복원 코드 109문항 제출 전 해설 비공개·Pro 복습 상세 주석·일반 권한 차단');
  const first = restoredExamQuestions[0];
  const empty = new Set();
  for (let i = 0; i < restoredExamQuestions.length; i++) {
    assert.equal(pickRestoredExamQuestion(restoredExamQuestions, empty, undefined, () => (i + 0.5) / 220).id, restoredExamQuestions[i].id, '모든 회차의 220문항을 랜덤 후보에 포함');
  }
  assert.equal(pickRestoredExamQuestion(restoredExamQuestions, new Set(lookup.keys())), null, '전체 완료');
  assert.equal(pickRestoredExamQuestion([], empty), null, '빈 문제은행');
  assert.notEqual(pickRestoredExamQuestion(restoredExamQuestions, empty, first.id, () => 0).id, first.id, '다른 문제는 현재 문제 제외');
  assert.notEqual(pickRestoredExamQuestion(restoredExamQuestions, new Set([`exam:${first.id}`]), undefined, () => 0).id, first.id, '정답·오답 모두 재출제 제외');
  assert.equal(pickRestoredExamQuestion([first], empty, first.id).id, first.id, '남은 하나를 건너뛰어도 완료 처리하지 않음');
  const completed = new Set();
  while (completed.size < 220) {
    const picked = pickRestoredExamQuestion(restoredExamQuestions, completed);
    assert.ok(picked && !completed.has(`exam:${picked.id}`));
    completed.add(`exam:${picked.id}`);
  }
  assert.equal(pickRestoredExamQuestion(restoredExamQuestions, completed), null, '중복 없이 전체 풀이 후 종료');
  for (const appRole of ['user', 'pro', 'admin', undefined, 'invalid']) {
    setTestAuth({ appRole, user: { id: 'test-only' }, isLoading: false, isLoggedIn: true, hasNickname: true });
    const route = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/restored-exams'] }, createElement(ProtectedRoute, { requiredRole: 'pro', accessDeniedElement: createElement(RestoredExamPrivatePage) }, createElement('p', null, '검증용 복원 문제 본문'))));
    if (appRole === 'pro' || appRole === 'admin') assert.ok(route.includes('검증용 복원 문제 본문') && !route.includes('비공개 페이지입니다.'), `${appRole}: 정상 풀이 화면 유지`);
    else assert.ok(route.includes('비공개 페이지입니다.') && !route.includes('검증용 복원 문제 본문'), `${appRole}: 본문 대신 비공개 화면`);
    for (const mode of [{}, { isRetry: true }, { reviewAttempt: { is_correct: false } }]) {
      const panel = renderToStaticMarkup(createElement(RestoredExamPanel, { question: first, onClose() {}, ...mode }));
      if (appRole === 'pro' || appRole === 'admin') assert.ok(panel.includes(mode.reviewAttempt ? first.title : '>실기 복원 문제</h2>'), `${appRole}: 문제·복습 허용, 개념 제목은 해설에서만 공개`);
      else assert.ok(panel.includes('Pro 이상 전용 문제입니다.') && !panel.includes(first.title) && !panel.includes('내 답안') && !panel.includes('풀이 과정'), `${appRole}: 문제·해설·자기채점 차단`);
    }
  }
  setTestAuth({ appRole: 'pro', isLoading: true });
  assert.ok(!renderToStaticMarkup(createElement(RestoredExamPanel, { question: first })).includes(first.title), '권한 확인 중에는 문제 미노출');
  assert.match(readFileSync('src/App.jsx', 'utf8'), /function RestoredExamRoute\(\)\s*\{\s*return <ProtectedRoute requiredRole="pro" accessDeniedElement=\{<RestoredExamPrivatePage \/>\}>/);
  const attempt = { practice_type: 'exam', question_id: first.id, is_correct: false };
  assert.equal(getUnseenQuestions(restoredExams[0].questions, 'exam', new Set(lookup.keys())).length, 0);
  assert.equal(getUnseenQuestions(restoredExams[0].questions, 'exam', new Set([`exam:${first.id}`])).length, 19);
  assert.equal(summarizeWrongAnswers([attempt], lookup).pending[0].question.id, first.id);
  assert.equal(summarizeWrongAnswers([{ ...attempt, is_correct: true }, attempt], lookup).resolvedCount, 1);
  const restoredById = id => restoredExamQuestions.find(q => q.id === 'past-' + id);
  const questionText = id => getRestoredProblemBlocks(restoredById(id)).map(b => b.text ?? b.rows?.flat().join(' ')).join('\n');
  const answerText = id => restoredById(id).answerBlocks.map(b => b.text).join('\n');
  assert.match(questionText('2025-1-q15'), /1 → 2 → \( ⑦ \)/);
  assert.match(answerText('2025-1-q15'), /\(7\) ③ → ④ → ⑤ → ② → ⑥$/);
  assert.equal(answerText('2023-2-q3'), '박영희\n박영희\n박영희');
  for (const n of [5, 8, 11, 12, 18]) {
    assert.match(questionText('2023-1-q' + n), /학습용으로 재구성한 보기/);
  }
  for (const [id, leak] of [['2023-1-q8', /트로이|바이러스|웜/], ['2023-1-q18', /외부|내부|개념/]]) {
    const table = getRestoredProblemBlocks(restoredById(id)).find(b => b.type === 'table');
    assert.doesNotMatch(table.rows.flat().join(' '), leak);
  }
  assert.doesNotMatch(questionText('2025-1-q14').split('생성 구조 행위')[0], /어댑터|Adapter/);
  assert.doesNotMatch(questionText('2025-2-q2').split('[보기]')[0], /속성|Attribute/);
  assert.match(questionText('2025-2-q4'), /현재 작업의 남은 실행 시간/);
  assert.match(questionText('2023-2-q16'), /검색할 때도 같은 키/);
  assert.doesNotMatch(questionText('2023-2-q16'), /동적으로 크기가 증가|index/);
  assert.match(questionText('2023-2-q17'), /이 뷰에 의존하는 다른 뷰/);
  assert.match(questionText('2023-3-q20'), /고객번호가 NULL이 아니면/);
  assert.doesNotMatch(questionText('2024-2-q11'), /최단 경로 비용/);
  assert.match(questionText('2025-1-q2'), /표의 ㄱ, ㄴ, ㄷ/);
  assert.match(questionText('2025-1-q4'), /ㄹ. 스케어웨어/);
  assert.match(answerText('2026-1-q15'), /심볼릭 링크.*소프트 링크/);
  const split = restoredById('2023-3-q14').walkthrough;
  assert.equal(split.input, '2 3\n');
  assert.ok(questionText('2023-3-q14').replace(/ +\n/g, '\n').endsWith(split.expectedOutput));
  const fixed = restoredExamQuestions.find(q => q.id === 'past-2023-2-q4');
  assert.ok(fixed.answerBlocks[0].text.startsWith('INSERT INTO'));
  assert.ok(restoredExamQuestions.find(q => q.id === 'past-2023-3-q5').answerBlocks[0].text === '->');
  const commands = restoredExamQuestions.find(q => q.id === 'past-2025-3-q3');
  assert.ok(commands.blocks.some(b => b.text?.startsWith('4. 파일을 복사')));
  assert.equal(commands.answerBlocks.length, 4, '문제 안의 번호 목록을 새 문항으로 오인하지 않음');
  assert.equal(restoredExamQuestions.find(q => q.id === 'past-2025-3-q4').answerBlocks.length, 5);
  assert.ok(restoredExamQuestions.find(q => q.id === 'past-2023-2-q19').blocks.some(b => b.type === 'code'), '구형 코드 표도 코드 블록으로 복원');
  assert.equal(images, 34);
  for (const q of restoredExamQuestions) {
    for (const block of q.blocks.filter(b => b.type === 'image')) {
      assert(!existsSync(`public${block.src}`), `${q.id}: 원문 이미지 배포 방지`);
      assert(!block.source.includes('?'), 'CDN 임시 서명은 배포하지 않음');
    }
  }
  const malicious = renderToStaticMarkup(createElement(RestoredBlocks, { blocks: [{ type: 'text', text: '<script>alert(1)</script>' }] }));
  assert.ok(malicious.includes('&lt;script&gt;') && !malicious.includes('<script>'));
  console.log(`PASS: 전체 220문항 랜덤 후보·중복 제외·완료 처리, Pro/Admin 허용 및 일반 계정 문제·해설·오답 복습 차단, 11회차 출처·${images}개 자료 재구성·원문 보존·오답 연동`);
} finally {
  await server.close();
}
