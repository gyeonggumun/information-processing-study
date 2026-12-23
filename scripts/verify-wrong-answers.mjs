import assert from 'node:assert/strict';
import { summarizeWrongAnswers, wrongAnswerPresentation } from '../src/lib/wrongAnswers.js';
import { summarizePracticeHistory, summarizePracticeStatistics } from '../src/lib/practiceHistory.js';
import { matchesWrittenAnswer } from '../src/lib/writtenAnswer.js';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

const questionMap = new Map(['exam:e1', 'C:c1', 'Java:j1', 'Python:p1', 'SQL:s1'].map((key) => [key, { title: key }]));
const attempt = (practice_type, question_id, is_correct) => ({ practice_type, question_id, is_correct });
const history = [
  attempt('SQL', 's1', true),
  attempt('C', 'c1', false),
  attempt('exam', 'e1', false),
  attempt('Python', 'p1', false),
  attempt('Java', 'j1', false),
  attempt('SQL', 's1', false),
  attempt('exam', 'e1', true),
  attempt('C', 'removed', false),
];

const summary = summarizeWrongAnswers(history, questionMap);
assert.deepEqual(summary.pending.map(({ key }) => key), ['C:c1', 'exam:e1', 'Python:p1', 'Java:j1']);
assert.equal(summary.resolvedCount, 1);
assert.equal(summary.totalWrongAttempts, 6);
assert.equal(summary.unavailableCount, 1);

const afterRetry = summarizeWrongAnswers([attempt('exam', 'e1', true), ...history], questionMap);
assert.deepEqual(afterRetry.pending.map(({ key }) => key), ['C:c1', 'Python:p1', 'Java:j1']);
assert.equal(afterRetry.resolvedCount, 2);

assert.ok(matchesWrittenAnswer({ acceptedAnswers: ['정규화', 'Normalization'] }, ' normalization '));
assert.ok(!matchesWrittenAnswer({ acceptedAnswers: ['정규화'] }, '반정규화'));

console.log('오답노트: 최신 풀이 기준 목록, 재풀이 완료, 유형 통합, 답안 채점 검증 완료');

assert.deepEqual(wrongAnswerPresentation('exam', { restored:true,id:'past-2026-1-q7',examId:'2026-1',number:7,title:'오버로딩과 동적 바인딩' }), { label:'실기 복원 문제',title:'2026년 1회 · 7번 문제' });
assert.equal(wrongAnswerPresentation('exam', { restored:true,id:'past-2023-3-q11',title:'재귀 정답 단서' }).title,'2023년 3회 · 11번 문제');
assert.equal(wrongAnswerPresentation('exam', { restored:true,title:'정답 단서' }).title,'실기 복원 문제');
assert.deepEqual(wrongAnswerPresentation('exam', { similar:true,sourceQuestionId:'past-2025-2-q7',title:'실기 유사 · 프록시' }), { label:'실기 유사 문제',title:'2025년 2회 · 7번 유형' });
assert.equal(wrongAnswerPresentation('exam', { similar:true,sourceQuestionId:'invalid',title:'정답 단서' }).title,'실기 유사 문제');
assert.equal(wrongAnswerPresentation('exam', { subject:'소프트웨어 설계',title:'프록시 패턴' }).title,'소프트웨어 설계 문제');
assert.equal(wrongAnswerPresentation('exam', { subject:'알 수 없는 분류',title:'정답 단서' }).title,'기출문제');
for (const type of ['C','Java','Python','SQL']) assert.deepEqual(wrongAnswerPresentation(type, { title:'정답을 암시하는 코드 제목' }), { label:type,title:type === 'SQL' ? 'SQL 쿼리 문제' : `${type} 코드 문제` });

const mockId = '\0wrong-title-attempts';
const server = await createServer({ configFile:false,plugins:[react(),{
  name:'wrong-title-attempts',enforce:'pre',
  resolveId(id) { if (['./usePracticeAttempts', '../contexts/AuthContext'].includes(id)) return mockId; },
  load(id) { if (id === mockId) return `
    let records = [], appRole = 'pro', error = '';
    export function setRecords(value, role = 'pro', message = '') { records = value; appRole = role; error = message; }
    export function useAuth() { return { appRole }; }
    export function usePracticeAttempts() { return { attempts: records, isLoading: false, error, refresh() {} }; }
  `; },
}],optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false} });
try {
  const { practiceQuestions,previousQuestions,codeQuestions } = await server.ssrLoadModule('/src/data/studyData.js');
  const { restoredExamQuestions } = await server.ssrLoadModule('/src/data/restoredExams.js');
  const { similarExamQuestions, previousSimilarExamQuestions } = await server.ssrLoadModule('/src/data/similarExams.js');
  const { default: Page } = await server.ssrLoadModule('/src/pages/WrongAnswersPage.jsx');
  const { setRecords } = await server.ssrLoadModule(mockId);
  const all = new Map([
    ...similarExamQuestions.map(q => [`exam:${q.id}`,q]),
    ...previousSimilarExamQuestions.map(q => [`exam:${q.id}`,q]),
    ...Object.entries(previousQuestions).flatMap(([type,qs]) => qs.map(q => [`${type}:${q.id}`,q])),
    ...restoredExamQuestions.map(q => [`exam:${q.id}`,q]),
    ...practiceQuestions.map(q => [`exam:${q.id}`,q]),
    ...Object.entries(codeQuestions).flatMap(([type,qs]) => qs.map(q => [`${type}:${q.id}`,q])),
  ]);
  setRecords([...all.keys()].map(key => {const [practice_type,question_id]=key.split(':');return {practice_type,question_id,is_correct:false};}));
  const html = renderToStaticMarkup(createElement(MemoryRouter,null,createElement(Page)));
  const rows = [...html.matchAll(/class="wrong-question-title">([^<]*)<\/span>/g)].map(m => m[1]);
  const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');
  assert.equal(rows.length,all.size);
  for (const [i,[key,q]] of [...all].entries()) {
    const type=key.split(':')[0];
    const display=wrongAnswerPresentation(type,q);
    assert.equal(rows[i],escape(display.title),`${key}: 실제 목록 제목`);
    if (type !== 'exam') assert.equal(display.title,type === 'SQL' ? 'SQL 쿼리 문제' : `${type} 코드 문제`,`${key}: 코드 제목 중립 표시`);
    else if (q.restored) assert.match(display.title,/^\d{4}년 \d+회 · \d+번 문제$/);
    else if (q.similar) assert.match(display.title,/^\d{4}년 \d+회 · \d+번 유형$/);
    else assert(/^(소프트웨어 설계|소프트웨어 개발|데이터베이스 구축|정보시스템 구축 ?관리) 문제$/.test(display.title) || display.title === '기출문제',`${key}: 과목명만 표시`);
  }
  console.log(`PASS: 현재·보관 오답 ${all.size}문항의 실제 목록 제목 검증, 복원/유사 출처만 표시·일반 기출 과목명·코드 제목 중립 표시`);

  const { default: History } = await server.ssrLoadModule('/src/pages/PracticeHistoryPage.jsx');
  const historyCases = [
    ...['C', 'Java', 'Python', 'SQL'].map(type => [type, codeQuestions[type][0]]),
    ['C', previousQuestions.C[0]],
    ['exam', restoredExamQuestions.find(q => q.language === 'C')],
    ['exam', similarExamQuestions.find(q => q.language === 'C')],
  ];
  setRecords(historyCases.map(([practice_type, q], index) => ({ id: `history-${index}`, practice_type, question_id: q.id, is_correct: false, created_at: '2026-10-31T00:00:00Z' })));
  const historyHtml = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(History)));
  const historyTitles = [...historyHtml.matchAll(/class="wrong-question-title"><strong>([^<]*)<\/strong>/g)].map(match => match[1]);
  assert.equal(historyTitles.length, historyCases.length);
  for (const [index, [type, q]] of historyCases.entries()) {
    const language = q.language ?? type;
    assert.equal(historyTitles[index], language === 'SQL' ? 'SQL 쿼리 문제' : `${language} 코드 문제`, `${q.id}: 풀이 기록 제목 중립 표시`);
  }
  console.log('PASS: 현재·보관·복원·유사 코드의 풀이 기록 목록에서도 개념 제목 미노출');
  const { useReviewRecords } = await server.ssrLoadModule('/src/hooks/useReviewRecords.js');
  const mixed = [practiceQuestions[0], restoredExamQuestions[0], similarExamQuestions[0], previousSimilarExamQuestions[0]]
    .map(q => attempt('exam', q.id, false));
  const review = key => {
    let result;
    function Probe() { result = useReviewRecords(key); return null; }
    renderToStaticMarkup(createElement(Probe));
    return result.reviewKey;
  };
  const render = component => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component)));
  assert.deepEqual(summarizeWrongAnswers(mixed, all).pending.map(row => row.category), ['exam', 'restored', 'similar', 'similar']);
  for (const role of ['user', 'pro', 'admin']) {
    setRecords(mixed, role);
    for (const component of [Page, History]) {
      const markup = render(component);
      assert.equal(markup.match(/class="wrong-question-title"/g)?.length, role === 'user' ? 1 : 4);
      for (const type of ['restored', 'similar']) assert.equal(markup.includes('value="' + type + '"'), role !== 'user');
    }
    for (const [index, record] of mixed.entries()) {
      const key = 'exam:' + record.question_id;
      assert.equal(review(key), role === 'user' && index > 0 ? null : key);
    }
  }
  const solved = { ...mixed[1], is_correct: true };
  const retried = [solved, ...mixed];
  setRecords(retried);
  assert.equal(review('exam:' + solved.question_id), 'exam:' + solved.question_id);
  const reviewed = summarizeWrongAnswers(retried, all);
  assert.equal(reviewed.resolvedCount, 1);
  assert.equal(reviewed.pending.length, 3);
  const latest = summarizePracticeHistory(retried)[0];
  assert.equal(latest.count, 2);
  assert.equal(latest.attempt.is_correct, true);
  const stats = summarizePracticeStatistics(retried);
  assert.equal(stats.total.wrongSubmissions, reviewed.totalWrongAttempts);
  assert.deepEqual(stats.byType.get('restored'), { solved: 1, submissions: 2, firstCorrect: 0, wrongSubmissions: 1 });
  setRecords([]);
  assert.equal(review('exam:' + solved.question_id), null);
  setRecords(mixed, 'pro', '조회 실패');
  for (const component of [Page, History]) {
    const markup = render(component);
    assert.match(markup, /조회 실패/);
    assert.doesNotMatch(markup, /wrong-question-title|다시 풀 수 있는 오답이 없습니다|아직 풀었던 문제가 없습니다/);
  }
  console.log('PASS: 기출·복원·유사 분리, 일반·Pro·관리자 열람, 재풀이 후 해설 유지, 기록 초기화와 조회 실패');
} finally { await server.close(); }
