import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'rolldown';
import { chromium } from 'playwright-core';

// 실제 React 컴포넌트를 메모리에서 묶고 DB와 인증만 모의 구현한다.
const entry = resolve('scripts/study-saving-test.jsx');
const { output } = await build({
  input: entry, write: false, output: { format: 'iife', codeSplitting: false },
  transform: { jsx: { runtime: 'automatic' }, define: { 'process.env.NODE_ENV': '"production"' } },
  plugins: [{
    name: 'mock-study-saving',
    resolveId(id) {
      if (id === entry) return entry;
      if (id === '../lib/supabase' || id === './AuthContext') return '\0mock-study-db';
    },
    load(id) {
      if (id === '\0mock-study-db') return `
        export const useAuth = () => ({user: {id: window.account}});
        window.calls = [];
        const request = action => new Promise((resolve, reject) => {
          window.calls.push({action, account: window.account, resolve, reject});
        });
        export const supabase = {
          rpc: () => request('move'),
          from: () => ({
            select() { return this; }, eq() { return this; }, upsert() { return this; },
            order(column) { return column === 'created_at' ? request('favorites') : this; },
            insert: () => request('star'), maybeSingle: () => request('summary'), single: () => request('save')
          })
        };
      `;
      if (id === entry) return `
        import {createRoot} from 'react-dom/client';
        import {FavoritesProvider, useFavorites} from '../src/contexts/FavoritesContext.jsx';
        import {useExamSummaryPreferences} from '../src/hooks/useExamSummaryPreferences.js';
        const defaults = ['a','b'];
        function Probe() {
          window.fav = useFavorites();
          window.summary = useExamSummaryPreferences(window.account, defaults);
          return null;
        }
        const root = createRoot(document.body.appendChild(document.createElement('div')));
        window.visit = (account, page) => {
          window.account = account;
          root.render(<FavoritesProvider><Probe key={page} /></FavoritesProvider>);
        };
        window.visit('A', 'study');
      `;
    },
  }],
});

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', error => console.error(error));
  await page.route('http://localhost/**', route => route.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  await page.goto('http://localhost/');
  await page.addScriptTag({ content: output[0].code });
  const reply = async (action, account, data, fail = false) => {
    const request = { action, account, data, fail };
    await page.waitForFunction(r => calls.some(c => c.action === r.action && c.account === r.account), request);
    await page.evaluate(r => {
      const [c] = calls.splice(calls.findIndex(c => c.action === r.action && c.account === r.account), 1);
      if (r.fail) c.reject(new Error('offline'));
      else c.resolve({data: r.data});
    }, request);
  };
  const rows = ['a', 'b'].map((material_id, sort_order) => ({ material_id, sort_order }));
  await reply('summary', 'A', null);
  assert.equal(await page.evaluate(() => fav.toggleFavorite({materialId: 'a'})), false);
  await reply('favorites', 'A', null, true);
  await page.waitForFunction(() => fav.error && !fav.isLoading && !fav.canEdit);
  await page.evaluate(() => fav.reload());
  await reply('favorites', 'A', rows);
  await page.waitForFunction(() => fav.canEdit && fav.isFavorite('a'));
  await page.evaluate(() => { fav.toggleFavorite({materialId: 'c'}); fav.toggleFavorite({materialId: 'd'}); });
  assert.equal(await page.evaluate(() => calls.filter(c => c.action === 'star').length), 1);
  await reply('star', 'A', null, true);
  await page.waitForFunction(() => fav.canEdit && fav.error && !fav.isFavorite('c'));
  await page.evaluate(() => { fav.reorderFavorites('a','b'); });
  await reply('move', 'A', null, true);
  await reply('favorites', 'A', null, true);
  await page.waitForFunction(() => fav.canEdit && fav.error && fav.favorites[0].material_id === 'a');
  await page.evaluate(() => { fav.reorderFavorites('a','b'); });
  await reply('move', 'A', null);
  await page.waitForFunction(() => fav.canEdit && !fav.error && fav.favorites[0].material_id === 'b');
  await page.evaluate(() => {
    summary.persistPreferences({cardOrder:['b','a'], hiddenCardIds:['a']});
    visit('A','summary');
  });
  await page.waitForFunction(() => summary.isLoading && calls.some(c => c.action === 'save'));
  assert.equal(await page.evaluate(() => calls.some(c => c.action === 'summary')), false);
  await reply('save', 'A', { card_order:['b','a'], hidden_card_ids:['a'] });
  await reply('summary', 'A', { card_order:['b','a'], hidden_card_ids:['a'] });
  await page.waitForFunction(() => summary.canEdit && summary.preferences.hiddenCardIds.includes('a'));
  await page.evaluate(() => {
    summary.persistPreferences({cardOrder:['a','b'], hiddenCardIds:[]});
    visit('A','study');
  });
  await page.waitForFunction(() => summary.isLoading && calls.some(c => c.action === 'save'));
  await reply('save', 'A', null, true);
  await reply('summary', 'A', { card_order:['b','a'], hidden_card_ids:['a'] });
  await page.waitForFunction(() => summary.canEdit && summary.error && summary.preferences.hiddenCardIds.includes('a'));
  await page.evaluate(() => {
    fav.reorderFavorites('b','a');
    summary.persistPreferences({cardOrder:['a','b'], hiddenCardIds:[]});
    visit('B','study');
  });
  await reply('summary', 'B', null);
  await reply('favorites', 'B', [{material_id:'other', sort_order:0}]);
  await reply('move', 'A', null, true);
  await reply('save', 'A', null, true);
  await page.waitForFunction(() => fav.canEdit && summary.canEdit && fav.isFavorite('other'));
  assert.deepEqual(await page.evaluate(() => [fav.isFavorite('a'), fav.error, summary.error, summary.preferences.hiddenCardIds, calls.length]), [false, '', '', [], 0]);
  console.log('PASS: 즐겨찾기 재조회·중복 클릭·순서 복구, 요약 저장 중 화면 이동과 계정 전환');
} finally {
  await browser.close();
}
