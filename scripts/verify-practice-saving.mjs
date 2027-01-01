import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'rolldown';
import { chromium } from 'playwright-core';

const entry = resolve('scripts/practice-saving-fixture.jsx');
const mock = '\0practice-mock';
const { output } = await build({
  input: entry, write: false, output: { format: 'esm', codeSplitting: false },
  onLog(level, log, handler) { if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log); },
  transform: { jsx: { runtime: 'automatic' }, define: { 'process.env.NODE_ENV': '"production"' } },
  plugins: [{
    name: 'mock-practice',
    resolveId(id) {
      if (id === entry) return entry;
      if (id.endsWith('.css')) return '\0styles';
      if (['../lib/supabase', '../contexts/AuthContext'].includes(id)) return mock;
    },
    load(id) {
      if (id === '\0styles') return '';
      if (id === mock) return `
        export const useAuth = () => ({ user: { id: 'fixture' }, practiceSessionKey: window.owner ?? 'fixture:session', appRole: window.role ?? 'pro', isLoading: false });
        window.records ??= [];
        window.writes = [];
        export const supabase = { from: () => ({
          select() { return this; }, order() { return this; }, range() { return this; },
          eq(col, value) { if (col === 'id') this.id = value; return this; },
          async abortSignal() { return window.failRead ? { error: Error('offline') } : { data: window.records.slice() }; },
          insert(value) { this.value = value; return this; },
          async single() {
            if (!this.value) return { data: window.records.find(r => r.id === this.id) };
            window.writes.push(this.value);
            if (window.records.some(r => r.id === this.value.id)) return { error: { code: '23505' } };
            window.records.unshift({ ...this.value, created_at: new Date().toISOString() });
            return { error: Error('response lost') };
          }
        }) };
      `;
      if (id === entry) return `
        import { createRoot } from 'react-dom/client';
        import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
        import ExamsPage from '../src/pages/ExamsPage.jsx';
        import CodePage from '../src/pages/CodePage.jsx';
        import RestoredExamsPage from '../src/pages/RestoredExamsPage.jsx';
        import WrongAnswersPage from '../src/pages/WrongAnswersPage.jsx';
        import PracticeHistoryPage from '../src/pages/PracticeHistoryPage.jsx';
        import { codeQuestions } from '../src/data/studyData';
        window.cIds = codeQuestions.C.slice(0, 42).map(q => q.id);
        function App() {
          window.visit = useNavigate();
          return <Routes>
            <Route path="/exams" element={<ExamsPage />} />
            <Route path="/code/:language" element={<CodePage />} />
            <Route path="/restored" element={<RestoredExamsPage key="restored" />} />
            <Route path="/similar" element={<RestoredExamsPage key="similar" similar />} />
            <Route path="/wrong-answers" element={<WrongAnswersPage />} />
            <Route path="/practice-history" element={<PracticeHistoryPage />} />
          </Routes>;
        }
        createRoot(document.body).render(<BrowserRouter><App /></BrowserRouter>);
      `;
    },
  }],
});

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror', error => console.error(error.message));
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  const mount = () => page.addScriptTag({ type: 'module', content: output[0].code });
  await page.goto('http://localhost/exams');
  await mount();

  const input = page.locator('.practice-session .written-answer-box :is(input, textarea)');
  const reload = page.getByRole('button', { name: '다시 불러오기' });
  const retry = page.getByRole('button', { name: /저장 다시 시도|같은 결과 저장 재시도/ });
  async function interruptRead() {
    await page.evaluate(() => { window.failRead = true; window.dispatchEvent(new Event('focus')); });
    await reload.waitFor();
    assert.equal(await input.inputValue(), '임시 답안');
    assert.ok(await input.isDisabled());
    await page.evaluate(() => { window.failRead = false; });
    await reload.click();
    await reload.waitFor({ state: 'hidden' });
    assert.equal(await input.inputValue(), '임시 답안');
  }

  const paths = ['/exams', '/code/C', '/code/Java', '/code/Python', '/code/SQL', '/restored', '/similar'];
  const draft = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('study:practice-draft:v1')));
  const question = page.locator('.practice-session > section');
  for (const [i, path] of paths.entries()) {
    if (i) await page.evaluate(path => { window.visit(path); }, path);
    if (path.startsWith('/code/')) await page.locator('.code-level-card.easy').click();
    const value = path === '/exams' ? '작성 중인 답안' : '첫 줄\n  둘째 줄';
    await input.fill(value);
    const before = await question.innerText();
    await page.reload();
    await mount();
    await page.getByText('작성 중이던 답안을 불러왔습니다.').waitFor();
    assert.equal(await input.inputValue(), value);
    assert.equal((await question.innerText()).replace('작성 중이던 답안을 불러왔습니다.', ''), before);
    assert.equal(await page.evaluate(() => window.writes.length), 0);
    await input.fill('');
    assert.equal(await draft(), null);
    await input.fill('건너뛸 답안');
    await page.locator('.practice-session .code-practice-top button').click();
    assert.equal(await draft(), null);
    console.log('PASS', path, '새로고침 시 문제·답안 복원, 입력 삭제와 문제 전환 시 폐기');
  }

  await page.evaluate(() => { window.visit('/code/C'); });
  await page.locator('.code-level-card.easy').click();
  await input.fill('비공개 답안');
  const pending = await draft();
  await page.evaluate(() => { window.visit('/code/C'); });
  await page.locator('.code-level-card.easy').waitFor();
  await page.goBack();
  await page.getByText('작성 중이던 답안을 불러왔습니다.').waitFor();
  for (const owner of ['other:session', 'fixture:new-session']) {
    await page.reload();
    await page.evaluate(value => { window.owner = value; }, owner);
    await mount();
    await page.locator('.code-level-card.easy').waitFor();
    assert.equal(await input.count(), 0);
  }
  await page.reload();
  await page.evaluate(questionId => {
    window.records = [{ id: 'done', user_id: 'fixture', question_id: questionId, practice_type: 'C', is_correct: true, created_at: new Date().toISOString() }];
  }, pending.questionId);
  await mount();
  await page.locator('.code-level-card.easy').waitFor();
  assert.equal(await draft(), null);
  console.log('PASS 계정·세션 변경과 다른 탭에서 제출된 문제의 복원 방지');

  await page.goto('http://localhost/exams');
  await mount();
  for (const [i, path] of paths.entries()) {
    if (i) await page.evaluate(path => { window.visit(path); }, path);
    if (path.startsWith('/code/')) await page.locator('.code-level-card.easy').click();
    await input.fill('임시 답안');
    await interruptRead();
    await page.locator('.practice-session button[type=submit]').click();
    if (['/restored', '/similar'].includes(path)) await page.getByRole('button', { name: '오답으로 기록' }).click();
    await retry.waitFor();
    await interruptRead();
    await retry.click();
    await retry.waitFor({ state: 'hidden' });
    assert.equal(await draft(), null);
    const { records, writes } = await page.evaluate(() => ({ records: window.records, writes: window.writes }));
    assert.equal(records.length, i + 1);
    assert.equal(writes.length, 2 * (i + 1));
    assert.deepEqual(writes.at(-1), writes.at(-2));
    console.log('PASS', path, '답안 유지 및 응답 유실 후 같은 제출 번호로 한 번만 기록');
  }

  const wrong = await page.evaluate(() => window.records);
  const filter = page.locator('.wrong-list select');
  const row = page.locator('.wrong-question-row');
  const reviewInput = page.locator('.written-answer-box :is(input, textarea)');
  async function reloadReview(records = wrong, role = 'pro', failRead = false) {
    await page.reload();
    await page.evaluate(values => Object.assign(window, values), { records, role, failRead });
    await mount();
    if (!failRead) await filter.waitFor();
  }
  await page.evaluate(() => { window.visit('/wrong-answers'); });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const type of ['exam', 'C', 'Java', 'Python', 'SQL', 'restored', 'similar']) {
    await filter.selectOption(type);
    await row.click();
    const answer = type === 'exam' ? '복습' : '복습\n  두 번째 줄';
    await reviewInput.fill(answer);
    const saved = await draft();
    await reloadReview(wrong, 'pro', type === 'C');
    if (type === 'C') {
      await reload.waitFor();
      assert.deepEqual(await draft(), saved);
      await page.evaluate(() => { window.failRead = false; });
      await reload.click();
    }
    await page.getByText('작성 중이던 답안을 불러왔습니다.').waitFor();
    assert.equal(await filter.inputValue(), type);
    assert.equal(await reviewInput.inputValue(), answer);
    assert.equal(await page.locator('.wrong-question-row.active').count(), 1);
    assert.equal(await page.evaluate(() => window.writes.length), 0);
    await page.goBack();
    await page.locator('.wrong-question-row:focus').waitFor();
    await reviewInput.waitFor({ state: 'hidden' });
    assert.equal(await filter.inputValue(), type);
    assert.deepEqual(await draft(), saved);
    if (type === 'SQL') {
      await reloadReview();
      await page.waitForFunction(() => document.querySelector('.wrong-list select')?.value === 'SQL');
      assert.ok(await reviewInput.isHidden());
    }
    await page.goForward();
    await reviewInput.waitFor();
    assert.equal(await reviewInput.inputValue(), answer);
    await page.locator('.code-practice-top button').click();
    await page.locator('.wrong-question-row:focus').waitFor();
    assert.equal(await draft(), null);
  }
  console.log('PASS 오답 7개 유형의 뒤로가기·앞으로가기, 답안·필터 복원과 목록 버튼으로 닫을 때 폐기');

  for (const reason of ['correct', 'new-wrong', 'removed', 'role']) {
    await reloadReview();
    await filter.selectOption('restored');
    await row.click();
    await reviewInput.fill('이전 오답');
    const { review } = await draft();
    const previous = wrong.find(r => r.id === review.attemptId);
    const newer = { ...previous, id: 'new', created_at: '2099-01-01T00:00:00Z', is_correct: reason === 'correct' };
    if (reason === 'role') await reloadReview(wrong, 'user');
    else if (reason === 'removed') await reloadReview(wrong.filter(r => r !== previous));
    else await reloadReview([newer, ...wrong]);
    await page.waitForFunction(() => !sessionStorage.getItem('study:practice-draft:v1'));
    assert.equal(await reviewInput.count(), 0);
  }
  console.log('PASS 다른 탭의 정답·새 오답, 기록 삭제, 등급 변경 시 이전 답안 복원 차단');

  await filter.selectOption('Java');
  await row.click();
  await reviewInput.fill('교체할 답안');
  await filter.selectOption('SQL');
  await row.click();
  assert.equal(await draft(), null);
  await reviewInput.fill('저장할 답안');
  await page.goBack();
  await page.locator('.wrong-question-row:focus').waitFor();
  assert.equal(await filter.inputValue(), 'SQL');
  await reviewInput.waitFor({ state: 'hidden' });
  await page.goForward();
  await reviewInput.waitFor();
  assert.equal(await reviewInput.inputValue(), '저장할 답안');
  await filter.selectOption('all');
  await reloadReview();
  await page.getByText('작성 중이던 답안을 불러왔습니다.').waitFor();
  assert.equal(await filter.inputValue(), 'all');
  await page.locator('button[type=submit]').click();
  await retry.waitFor();
  assert.ok(await draft());
  await page.goBack();
  await retry.waitFor({ state: 'hidden' });
  await page.goForward();
  await retry.waitFor();
  await retry.click();
  await retry.waitFor({ state: 'hidden' });
  assert.equal(await draft(), null);
  assert.ok(await page.evaluate(() => writes.length === 2 && writes[0].id === writes[1].id));
  await page.goBack();
  await page.locator('.wrong-question-row:focus').waitFor();
  await page.goForward();
  await page.waitForFunction(() => history.state.usr?.wrongReview);
  assert.ok(await reviewInput.isHidden());
  assert.equal(await page.evaluate(() => writes.length), 2);
  console.log('PASS 오답 교체 시 이전 답안 폐기, 저장 실패 시 유지 및 재시도 성공 시 삭제');

  await page.goBack();
  await page.locator('.wrong-summary:focus').waitFor();
  await filter.selectOption('restored');
  await row.click();
  await reviewInput.fill('자기채점 답안');
  await page.locator('button[type=submit]').click();
  await page.getByRole('button', { name: '정답으로 기록' }).click();
  await retry.click();
  await page.getByText(/정답으로 기록했습니다/).waitFor();
  assert.equal(await row.count(), 0);
  await page.goBack();
  await page.locator('.wrong-summary:focus').waitFor();
  assert.equal(await filter.inputValue(), 'restored');
  await page.goForward();
  await page.waitForFunction(() => history.state.usr?.wrongReview);
  assert.equal(await reviewInput.count(), 0);
  assert.equal(await page.evaluate(() => records.length), wrong.length + 2);
  await page.goBack();
  await page.locator('.wrong-summary:focus').waitFor();
  await page.goBack();
  await page.waitForFunction(() => !location.pathname.includes('wrong-answers'));
  assert.equal(new URL(page.url()).pathname, '/similar');
  console.log('PASS 복습 정답 처리 후 요약으로 초점 복귀, 완료 문제 중복 제출 방지와 이전 화면 이동');

  await page.evaluate(() => { window.visit('/practice-history'); });
  const types = page.locator('.practice-history-filters select').first();
  const results = page.locator('.practice-history-filters select').last();
  const search = page.getByRole('searchbox');
  const close = page.getByRole('button', { name: '풀이 기록 목록으로' });
  const historyRows = page.locator('.practice-history-row');
  async function reloadHistory(records, options = {}) {
    await page.reload();
    await page.evaluate(values => Object.assign(window, values), { records, ...options });
    await mount();
    if (!options.failRead) await types.waitFor();
  }
  await types.waitFor();
  await reloadHistory(wrong);
  for (const type of ['exam', 'C', 'Java', 'Python', 'SQL', 'restored', 'similar']) {
    await types.selectOption(type);
    await historyRows.click();
    await close.waitFor();
    const before = await page.locator('.code-practice-top').innerText();
    await reloadHistory(wrong, { failRead: type === 'SQL' });
    if (type === 'SQL') {
      await reload.waitFor();
      await page.evaluate(() => { window.failRead = false; });
      await reload.click();
    }
    await close.waitFor();
    assert.equal(await types.inputValue(), type);
    assert.equal(await page.locator('.code-practice-top').innerText(), before);
    assert.equal(await page.evaluate(() => window.writes.length), 0);
    await close.click();
    await page.locator('.practice-history-row:focus').waitFor();
  }
  console.log('PASS 풀이 기록 7개 유형의 해설 복원, 조회 재시도와 목록 초점 복귀, 추가 제출 없음');

  const many = (await page.evaluate(() => window.cIds)).map((question_id, i) => ({
    id: 'history-' + i, user_id: 'fixture', practice_type: 'C', question_id, is_correct: true,
    created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, 59 - i)).toISOString(),
  }));
  await reloadHistory(many.slice(1));
  await types.selectOption('C');
  await results.selectOption('correct');
  await search.fill('코드');
  const pagination = page.locator('.admin-pagination');
  await pagination.getByText('다음').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await historyRows.first().click();
  await close.waitFor();
  await historyRows.last().click();
  await close.waitFor();
  await page.goBack();
  await close.waitFor({ state: 'hidden' });
  await page.locator('.practice-history-row:focus').waitFor();
  assert.equal(await historyRows.last().evaluate(row => row === document.activeElement), true);
  assert.equal(await types.inputValue(), 'C');
  assert.equal(await results.inputValue(), 'correct');
  assert.equal(await search.inputValue(), '코드');
  assert.equal(await pagination.locator('span').innerText(), '2 / 3');
  await page.goForward();
  await close.waitFor();
  assert.ok(await historyRows.last().evaluate(row => row.classList.contains('active')));
  assert.equal(await page.evaluate(() => window.writes.length), 0);
  console.log('PASS 모바일 해설 전환 후 한 번에 목록 복귀, 필터·페이지·초점 유지와 앞으로가기');
  await reloadHistory(many);
  await close.waitFor();
  assert.equal(await search.inputValue(), '코드');
  assert.equal(await results.inputValue(), 'correct');
  assert.equal(await pagination.locator('span').innerText(), '3 / 3');
  assert.ok(await historyRows.first().evaluate(el => el.classList.contains('active')));
  await page.goBack();
  await page.locator('.practice-history-row:focus').waitFor();
  assert.equal(await historyRows.first().evaluate(row => row === document.activeElement), true);
  await reloadHistory(many);
  assert.equal(await close.count(), 0);
  await page.goForward();
  await close.waitFor();
  await close.click();
  await page.locator('.practice-history-row:focus').waitFor();
  await reloadHistory(many);
  assert.equal(await close.count(), 0);
  assert.equal(await pagination.locator('span').innerText(), '3 / 3');
  await historyRows.first().click();
  await close.waitFor();
  await reloadHistory(many.slice(0, 10));
  assert.equal(await close.count(), 0);
  assert.equal(await historyRows.count(), 10);
  console.log('PASS 필터·검색어·페이지 복원, 새 기록으로 밀린 문제 추적과 삭제 후 페이지 보정');

  await page.evaluate(() => { window.visit('/practice-history'); });
  await reloadHistory(wrong);
  for (const reason of ['new-attempt', 'role', 'owner']) {
    await types.selectOption('restored');
    await historyRows.click();
    await close.waitFor();
    if (reason === 'new-attempt') await reloadHistory(wrong.map(r => ({ ...r, id: r.id + '-new' })));
    if (reason === 'role') await reloadHistory(wrong, { role: 'user' });
    if (reason === 'owner') await reloadHistory(wrong, { owner: 'fixture:other-session' });
    assert.equal(await close.count(), 0);
    if (reason !== 'new-attempt') assert.equal(await types.inputValue(), 'all');
    await reloadHistory(wrong);
  }
  console.log('PASS 최신 풀이 변경, 권한 회수, 로그인 세션 전환 시 이전 해설 열람 차단');

  await page.evaluate(() => { window.visit('/wrong-answers'); });
  await filter.waitFor();
  await page.evaluate(() => { window.visit('/practice-history'); });
  await historyRows.first().click();
  await close.waitFor();
  await page.goBack();
  await page.locator('.practice-history-row:focus').waitFor();
  await page.goBack();
  await filter.waitFor();
  assert.equal(new URL(page.url()).pathname, '/wrong-answers');
  console.log('PASS 풀이 기록 목록에서 뒤로가기를 한 번 더 누르면 원래 화면으로 복귀');
  await page.goForward();
  await types.waitFor();
  await page.goForward();
  await close.waitFor();
  await types.selectOption('C');
  await close.waitFor({ state: 'hidden' });
  assert.equal(await types.inputValue(), 'C');
  await historyRows.click();
  await close.waitFor();
  await search.fill('코드');
  await close.waitFor({ state: 'hidden' });
  await reloadHistory(wrong);
  assert.equal(await search.inputValue(), '코드');
  assert.equal(await close.count(), 0);
  await page.goBack();
  await filter.waitFor();
  assert.equal(new URL(page.url()).pathname, '/wrong-answers');
  console.log('PASS 해설 열람 중 필터·검색어 변경 후 중복 이동 없이 이전 화면 복귀');

  await page.evaluate(() => {
    Object.defineProperty(window, 'sessionStorage', { get() { throw Error('storage unavailable'); } });
    window.visit('/exams');
  });
  await input.fill('저장소 제한');
  assert.equal(await input.inputValue(), '저장소 제한');
  await page.locator('.practice-session button[type=submit]').click();
  await retry.click();
  await retry.waitFor({ state: 'hidden' });
  console.log('PASS 탭 저장소가 제한된 환경에서 답안 입력과 제출');
} finally {
  await browser.close();
}
