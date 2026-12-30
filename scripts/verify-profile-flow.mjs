import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'rolldown';
import { chromium } from 'playwright-core';

// 인증·회원 API만 모의 구현해 실제 가입, 프로필, 로그아웃 후 안내 화면을 검증한다.
const entry = resolve('scripts/profile-flow-test.jsx');
const { output } = await build({
  input: entry, write: false, output: { format: 'esm', codeSplitting: false },
  onLog(level, log, handler) {
    if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
  },
  transform: { jsx: { runtime: 'automatic' }, define: { 'process.env.NODE_ENV': '"production"' } },
  plugins: [{
    name: 'mock-profile',
    resolveId(id) {
      if (id === entry) return entry;
      if (id === '../lib/supabase') return '\0mock-profile';
    },
    load(id) {
      if (id === '\0mock-profile') return `
        const session = id => ({user:{id, email:id+'@example.invalid'}});
        window.logouts = 0;
        export const supabase = {
          auth: {
            async getSession() {
              if (window.failSession) throw new Error('offline');
              return {data:{session:session('first')}};
            },
            async signInWithOAuth(options) {
              window.oauthOptions = options;
              if (window.failLogin) throw new Error('private provider detail');
              if (window.missingUrl) return {data:{url:null}};
              return {data:{url:'https://example.invalid/oauth'}};
            },
            onAuthStateChange(callback) {
              window.login = id => callback('SIGNED_IN', session(id));
              window.signedOut = () => callback('SIGNED_OUT', null);
              return {data:{subscription:{unsubscribe(){}}}};
            },
            async signOut() {
              window.logouts++;
              if (window.failLogout === 'response') return {error:{message:'private provider detail'}};
              if (window.failLogout) throw new Error('offline');
              window.signedOut();
              return {error:null};
            }
          },
          rpc(name,args) {
              if (name === 'restore_account_deletion' && window.failRestore) return Promise.reject(new Error('offline'));
            const values = {check_single_session:true, get_my_app_role:'user',
              get_my_nickname:window.savedName ?? '', restore_account_deletion:window.restored ? 'restored' : 'none'};
            const result = name in values ? Promise.resolve({data:values[name]}) : window.request(name,args);
            result.abortSignal = () => result;
            return result;
          },
          functions: {invoke:window.request}
        };
      `;
      if (id === entry) return `
        import {createRoot} from 'react-dom/client';
        import {MemoryRouter, Routes, Route, useLocation, useNavigate} from 'react-router-dom';
        import {AuthProvider} from '../src/contexts/AuthContext.jsx';
        import Layout from '../src/components/Layout.jsx';
        import ProfileSetupPage from '../src/pages/ProfileSetupPage.jsx';
        import LoginPage from '../src/pages/LoginPage.jsx';
        import ProtectedRoute from '../src/components/ProtectedRoute.jsx';
        function Navigation() {
          window.visit = useNavigate();
          window.route = useLocation();
          return null;
        }
        createRoot(document.body.appendChild(document.createElement('div'))).render(
          <MemoryRouter initialEntries={[window.startPath ?? '/']}><Navigation /><AuthProvider><Routes><Route path="/" element={<Layout />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="study" element={<ProtectedRoute><p>모의 학습 화면</p></ProtectedRoute>} />
            <Route path="profile/setup" element={<ProfileSetupPage />} />
          </Route></Routes></AuthProvider></MemoryRouter>
        );
      `;
    },
  }],
});
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => console.error(error));
  const calls = [];
  await page.exposeFunction('request', (name,args) => new Promise(resolve => calls.push({name,args,resolve})));
  const take = async name => {
    for (let i=0; !calls.length && i<100; i++) await new Promise(done => setTimeout(done,20));
    const call = calls.shift();
    assert.equal(call?.name,name);
    return call;
  };
  await page.route('**/*', route => route.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto('http://localhost/');
  for (const path of ['src/styles/global.css','src/styles/responsive.css']) await page.addStyleTag({path});
  await page.addScriptTag({type:'module',content:output[0].code});
  const button = name => page.getByRole('button',{name,exact:true});
  const openProfile = async () => {
    await page.locator('.profile-trigger').click();
    await page.getByRole('menuitem',{name:'프로필 편집'}).click();
  };
  const check = async name => {
    await page.fill('#profile-nickname',name);
    await button('중복 확인').click();
    const call = await take('check_nickname_availability');
    assert.equal(call.args.p_nickname,name);
    return call;
  };
  const stale = await check('첫번째');
  (await check('두번째')).resolve({data:true});
  await page.locator('.nickname-check-status.available').waitFor();
  stale.resolve({data:false});
  const submit = button('닉네임 저장하고 시작하기');
  await submit.click();
  (await take('save_nickname')).resolve({error:{code:'23505'}});
  await page.locator('.nickname-check-status.taken').waitFor();
  assert.ok(await submit.isDisabled());
  (await check('새회원')).resolve({data:true});
  await submit.click();
  (await take('save_nickname')).resolve({data:'새회원'});
  await openProfile();
  assert.ok(await page.locator('#profile-email').evaluate(el => el.readOnly));
  await page.setViewportSize({width:360,height:740});
  assert.ok(await page.locator('.profile-modal').evaluate(el =>
    el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth));
  await page.setViewportSize({width:1280,height:720});
  (await check('수정회원')).resolve({data:true});
  await button('회원 탈퇴').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.inputValue('#profile-nickname'),'수정회원');
  await button('저장').click();
  const save = await take('save_nickname');
  await page.keyboard.press('Escape');
  assert.ok(await button('회원 탈퇴').isDisabled());
  save.resolve({data:null});
  await page.locator('.nickname-form [role=alert]').waitFor();
  await button('저장').click();
  (await take('save_nickname')).resolve({data:'수정회원'});
  await page.locator('.profile-modal').waitFor({state:'hidden'});
  assert.equal(await page.locator('.profile-trigger-name').innerText(),'수정회원');
  const schedule = async () => {
    await page.fill('#delete-confirm-phrase','탈퇴');
    await button('7일 후 영구 삭제 예약').click();
    return take('delete-account');
  };
  await openProfile();
  await button('회원 탈퇴').click();
  (await schedule()).resolve({data:{success:true}});
  await page.locator('.profile-delete-error').waitFor();
  assert.equal(await page.evaluate(() => logouts),0);
  const delayed = await schedule();
  const seedDraft = id => page.evaluate(id => sessionStorage.setItem('study:practice-draft:v1', JSON.stringify({
    owner: id + ':legacy', entry: 'default', scope: 'exam', questionId: 'mock', answer: '작성 중',
  })), id);
  const hasDraft = () => page.evaluate(() => sessionStorage.getItem('study:practice-draft:v1') !== null);
  const seedHistory = id => page.evaluate(id => sessionStorage.setItem('study:practice-history-view:v1', JSON.stringify({
    owner: id + ':legacy', entry: 'default', search: '복습',
  })), id);
  const hasHistory = () => page.evaluate(() => sessionStorage.getItem('study:practice-history-view:v1') !== null);
  await seedDraft('first');
  await seedHistory('first');
  await page.evaluate(() => { window.savedName='다른회원'; login('second'); });
  await page.getByText('다른회원',{exact:true}).waitFor();
  const data = {success:true, scheduledFor:'2030-01-15T12:00:00Z'};
  delayed.resolve({data});
  await openProfile();
  assert.equal(await page.inputValue('#profile-email'),'second@example.invalid');
  assert.equal(await hasDraft(), false);
  assert.equal(await hasHistory(), false);
  await button('회원 탈퇴').click();
  (await schedule()).resolve({data});
  await page.getByText(/회원 탈퇴가 예약됐습니다.*2030/).waitFor();
  assert.equal(await page.evaluate(() => logouts),1);
  await page.evaluate(() => { window.restored=true; login('second'); });
  await page.getByText(/탈퇴 예약이 취소되어/).waitFor();
  assert.equal(await page.getByText(/회원 탈퇴가 예약됐습니다/).count(),0);
  await page.evaluate(() => { window.failLogout=true; });
  await openProfile();
  await button('회원 탈퇴').click();
  (await schedule()).resolve({data});
  await page.getByText(/회원 탈퇴가 예약됐습니다.*로그아웃 완료 여부/).waitFor();
  await button('탈퇴 예약 안내 닫기').click();
  assert.equal(await page.getByText(/회원 탈퇴가 예약됐습니다/).count(),0);
  assert.equal(calls.length,0);
  await page.reload();
  await page.evaluate(() => {
    window.failSession = true;
    window.startPath = '/#error=access_denied&error_description=private';
  });
  await page.addScriptTag({type:'module',content:output[0].code});
  await page.getByText(/Google 로그인이 취소/).waitFor();
  assert.deepEqual(await page.evaluate(() => [route.pathname,route.hash,route.search]),['/login','','']);
  const google = page.locator('.google-login-button');
  await page.evaluate(() => { window.failLogin = true; });
  await google.click();
  await page.getByText(/Google 로그인을 시작하지 못했습니다/).waitFor();
  assert.doesNotMatch(await page.locator('body').innerText(),/private/);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('study:auth-return-to')),null);
  await page.evaluate(() => { window.failLogin = false; window.missingUrl = true; });
  await google.click();
  await page.waitForFunction(() => !document.querySelector('.google-login-button').disabled);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('study:auth-return-to')),null);
  await page.evaluate(() => { window.missingUrl = false; });
  await google.click();
  await page.getByText(/Google로 이동 중/).waitFor();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await google.click();
  assert.deepEqual(await page.evaluate(() => oauthOptions),{provider:'google',options:{redirectTo:'http://localhost'}});
  await page.evaluate(() => { window.savedName='테스트회원'; login('third'); });
  await page.waitForFunction(() => route.pathname === '/' && document.querySelector('.profile-trigger'));
  await seedDraft('third');
  await seedHistory('third');
  await page.evaluate(() => { window.failLogout='response'; visit('/study'); });
  await page.locator('.profile-trigger').click();
  await page.getByRole('menuitem',{name:'로그아웃'}).click();
  const retry = button('로그아웃 다시 시도');
  await retry.waitFor();
  assert.equal(await hasDraft(), true);
  assert.equal(await hasHistory(), true);
  assert.equal(await page.evaluate(() => route.pathname),'/study');
  await page.evaluate(() => { window.failLogout=true; });
  await retry.click();
  await page.waitForFunction(() => logouts === 2);
  await page.evaluate(() => { window.failLogout=false; });
  await retry.click();
  await page.waitForFunction(() => !document.querySelector('.profile-trigger'));
  await page.waitForFunction(() => route.pathname === '/' && !document.querySelector('.login-page'));
  assert.equal(await page.evaluate(() => logouts),3);
  assert.equal(await hasDraft(), false);
  assert.equal(await hasHistory(), false);
  await page.evaluate(() => {
    window.failRestore=true;
    window.failLogout=true;
    visit('/study');
    login('unverified');
  });
  await page.waitForFunction(() => logouts === 4 && route.pathname === '/login' && !document.querySelector('.profile-trigger'));
  await page.getByText(/계정 상태를 확인하지 못해/).waitFor();
  assert.equal(await page.getByText('모의 학습 화면').count(),0);
  await page.evaluate(() => {
    window.failRestore=false;
    window.failLogout=false;
    Object.defineProperty(window,'sessionStorage',{get(){throw new Error('storage unavailable');}});
    visit('/login');
  });
  await google.click();
  await page.getByText(/Google로 이동 중/).waitFor();
  await page.evaluate(() => login('fourth'));
  await page.waitForFunction(() => route.pathname === '/' && document.querySelector('.profile-trigger'));
  console.log('PASS: 세션 조회 실패, OAuth 취소·재시도·뒤로가기, 로그아웃 실패·재시도, 탭 저장소 제한');
  console.log('PASS: 닉네임 응답 역전·저장 충돌, 수정 중 보호, 잘못된 탈퇴 응답·계정 전환·예약 및 복구 안내');
} finally {
  await browser.close();
}
