import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'rolldown';
import { chromium } from 'playwright-core';

// 인증과 모든 관리 요청을 모의 구현하고 외부 통신 없이 실제 관리 화면을 렌더링한다.
const entry = resolve('scripts/admin-test.jsx');
const { output } = await build({
  input: entry, write: false, output: { format: 'esm', codeSplitting: false },
  onLog(level, log, handler) {
    if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
  },
  transform: { jsx: { runtime: 'automatic' }, define: { 'process.env.NODE_ENV': '"production"' } },
  plugins: [{
    name: 'mock-admin',
    resolveId(id) {
      if (id === entry) return entry;
      if (['../lib/supabase', '../contexts/AuthContext'].includes(id)) return '\0admin-mocks';
    },
    load(id) {
      if (id === '\0admin-mocks') return `
        export const useAuth = () => ({user:{id:window.account}});
        export const supabase = {rpc: window.request, functions: {invoke: window.request}};
      `;
      if (id === entry) return `
        import {createRoot} from 'react-dom/client';
        import {MemoryRouter} from 'react-router-dom';
        import AdminPage from '../src/pages/AdminPage.jsx';
        const root = createRoot(document.body.appendChild(document.createElement('div')));
        window.visit = id => {
          window.account = id;
          root.render(<MemoryRouter><AdminPage /></MemoryRouter>);
        };
        visit('admin');
      `;
    },
  }],
});

const accounts = Array.from({length:11}, (_, i) => ({
  user_id: i ? 'member-' + i : 'admin', email: 'account' + i + '@example.invalid',
  app_role: i ? 'user' : 'admin', created_at: '2026-10-15T00:00:00.123456Z',
}));
const counts = { total:11, user:10, pro:0, admin:1 };
const result = (rows, has_more = false) => ({data:{accounts:rows, has_more, counts}});
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(5000);
  const calls = [];
  await page.exposeFunction('request', (name,args) => new Promise((resolve,reject) => calls.push({name,args,resolve,reject})));
  const take = async (name = 'get_managed_users_page') => {
    for (let i=0; !calls.length && i<100; i++) await new Promise(done => setTimeout(done,20));
    const call = calls.shift();
    assert.equal(call?.name, name);
    return call;
  };
  await page.route('**/*', route => route.fulfill({contentType:'text/html', body:'<body></body>'}));
  await page.goto('http://localhost/');
  for (const path of ['src/styles/global.css','src/styles/responsive.css']) await page.addStyleTag({path});
  await page.addScriptTag({type:'module', content:output[0].code});
  const button = name => page.getByRole('button',{name,exact:true});
  const search = async value => {
    await page.fill('#admin-user-search', value);
    await button('검색').click();
    return take();
  };
  const rows = page.locator('.admin-user-row');
  (await take()).reject(new Error('offline'));
  await page.getByText('조회 실패').waitFor();
  assert.doesNotMatch(await page.locator('.admin-users').innerText(), /0명 표시|조건에 맞는 사용자가 없습니다/);
  await button('다시 불러오기').click();
  (await take()).resolve(result(accounts.slice(0,10), true));
  await rows.nth(9).waitFor();
  assert.ok(await button(accounts[0].email+' 계정 삭제').isDisabled());
  const stale = await search('account8');
  const latest = await search('account10');
  latest.resolve(result([accounts[10]]));
  await page.getByText(accounts[10].email,{exact:true}).waitFor();
  stale.resolve(result([accounts[8]]));
  const target = accounts[10];
  const roleButton = button(target.email+' Pro 권한으로 변경');
  await roleButton.click();
  const failedRole = await take('set_managed_user_role');
  assert.deepEqual(failedRole.args,{p_user_id:target.user_id,p_role:'pro'});
  failedRole.resolve({error:{code:'failed'}});
  await page.getByRole('alert').waitFor();
  assert.equal(await rows.count(),1);
  await roleButton.click();
  (await take('set_managed_user_role')).resolve({data:'pro'});
  target.app_role = 'pro';
  counts.user--; counts.pro++;
  const refreshed = await take();
  assert.equal(refreshed.args.p_search,'account10');
  refreshed.resolve(result([target]));
  await button(target.email+' User 권한으로 변경').waitFor();
  assert.deepEqual(await page.locator('.admin-role-stat strong').allTextContents(),['11명','9명','1명','1명']);
  await button(target.email+' 풀이 상태 초기화').click();
  await page.fill('#admin-reset-confirm-email',accounts[2].email);
  assert.ok(await button('풀이 상태 초기화').isDisabled());
  await page.fill('#admin-reset-confirm-email',target.email);
  await button('풀이 상태 초기화').click();
  const reset = await take('reset_managed_user_practice');
  assert.deepEqual(reset.args,{p_user_id:target.user_id,p_confirm_email:target.email});
  reset.resolve({data:{user_id:target.user_id,deleted_count:3}});
  await page.getByText(/풀이 3건이 삭제/).waitFor();
  (await search('')).resolve(result(accounts.slice(0,10), true));
  await button('다음 페이지').click();
  const second = await take();
  assert.equal(second.args.p_before_user_id,accounts[9].user_id);
  assert.equal(second.args.p_before_created_at,accounts[9].created_at);
  second.resolve(result([target]));
  await button(target.email+' 계정 삭제').click();
  const email = page.locator('#admin-confirm-email');
  await email.fill(accounts[1].email);
  assert.ok(await button('영구 삭제').isDisabled());
  await email.fill(target.email);
  await button('영구 삭제').click();
  const deletion = await take('admin-users');
  assert.deepEqual(deletion.args.body,{action:'delete',userId:target.user_id,confirmEmail:target.email});
  await page.keyboard.press('Escape');
  assert.ok(await email.isDisabled());
  deletion.reject(new Error('offline'));
  await page.getByText(/삭제 결과를 확인하지 못했습니다/).waitFor();
  assert.equal(await email.inputValue(),'');
  await page.keyboard.press('Escape');
  await email.waitFor({state:'hidden'});
  await button(target.email+' 계정 삭제').click();
  await email.fill(target.email);
  await button('영구 삭제').click();
  (await take('admin-users')).resolve({data:{success:true}});
  counts.total--; counts.pro--;
  (await take()).resolve(result([]));
  const first = await take();
  assert.equal(first.args.p_before_user_id,null);
  first.resolve(result(accounts.slice(0,10)));
  await rows.nth(9).waitFor();
  assert.equal(await page.locator('.admin-pagination span').innerText(),'1페이지');
  await button(accounts[1].email+' 계정 삭제').click();
  await email.fill(accounts[1].email);
  await page.evaluate(() => visit('another-admin'));
  const switched = await take();
  assert.equal(switched.args.p_search,'');
  assert.equal(await page.locator('dialog').count(),0);
  assert.equal(await page.evaluate(() => document.body.style.overflow),'');
  switched.resolve(result(accounts.slice(0,10)));
  await rows.nth(9).waitFor();
  assert.equal(calls.length,0);
  console.log('PASS: 계정 조회 실패·재시도, 검색 응답 역전, 권한별 인원, 초기화 대상, 삭제 오류·마지막 페이지 복귀');
} finally {
  await browser.close();
}
