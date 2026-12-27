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
        export const useAuth = () => ({ user: { id: 'fixture' }, appRole: 'pro', isLoading: false });
        window.records = [];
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
        import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom';
        import ExamsPage from '../src/pages/ExamsPage.jsx';
        import CodePage from '../src/pages/CodePage.jsx';
        import RestoredExamsPage from '../src/pages/RestoredExamsPage.jsx';
        function App() {
          window.visit = useNavigate();
          return <Routes>
            <Route path="/exams" element={<ExamsPage />} />
            <Route path="/code/:language" element={<CodePage />} />
            <Route path="/restored" element={<RestoredExamsPage key="restored" />} />
            <Route path="/similar" element={<RestoredExamsPage key="similar" similar />} />
          </Routes>;
        }
        createRoot(document.body).render(<MemoryRouter initialEntries={['/exams']}><App /></MemoryRouter>);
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
  await page.goto('http://localhost/');
  await page.addScriptTag({ type: 'module', content: output[0].code });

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
    const { records, writes } = await page.evaluate(() => ({ records: window.records, writes: window.writes }));
    assert.equal(records.length, i + 1);
    assert.equal(writes.length, 2 * (i + 1));
    assert.deepEqual(writes.at(-1), writes.at(-2));
    console.log('PASS', path, '답안 유지 및 응답 유실 후 같은 제출 번호로 한 번만 기록');
  }
} finally {
  await browser.close();
}
