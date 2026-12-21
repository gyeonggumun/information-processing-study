import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { supportEmail } from '../src/lib/supportContact.js';

const local = process.argv.includes('--local');
const expected = process.env.EXPECTED_REVISION;
if (expected) assert.match(expected, /^[a-f0-9]{40}$/);
const origin = local ? 'http://127.0.0.1:4187' : 'https://information-processing-study.vercel.app';

// main 푸시 직후에는 Vercel이 이전 정상 배포를 제공할 수 있다.
async function waitForRelease() {
  const deadline = Date.now() + 240_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(origin, {
        redirect: 'error', signal: AbortSignal.timeout(8000), headers: { 'Cache-Control': 'no-cache' },
      });
      if (response.ok && (await response.text()).includes(`name="app-revision" content="${expected}"`)) return;
    } catch { /* 배포 중의 일시적인 연결 실패는 제한 시간 내에 재시도한다. */ }
    await delay(8000);
  }
  throw new Error('4분 내에 새 커밋을 확인하지 못했습니다. Vercel 빌드 상태와 운영 도메인 연결을 확인하세요.');
}

async function checkScreens(browser) {
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(12_000);
  const errors = new Set();
  page.on('pageerror', () => errors.add('JavaScript 실행 오류'));
  page.on('response', response => {
    const type = response.request().resourceType();
    if (['script', 'stylesheet'].includes(type) && response.status() >= 400) errors.add(`${type} HTTP ${response.status()}`);
  });
  const loginButton = page.getByRole('button', { name: 'Google로 로그인 또는 회원가입' });
  const screens = [
    ['/', page.getByRole('heading', { name: /문제 풀이로 확인하세요/ })],
    ['/login', loginButton],
    ['/login-help', page.locator(`a[href^="mailto:${supportEmail}"]`)],
    ['/privacy', page.getByRole('heading', { name: '개인정보처리방침', exact: true })],
    ['/terms', page.getByRole('heading', { name: '이용약관', exact: true })],
    ...['/study', '/exams', '/code/C', '/restored-exams', '/admin'].map(path => [path, loginButton, '/login']),
  ];
  for (const [path, target, destination = path] of screens) {
    console.log(`확인 중  ${path}`);
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, `${path} 문서 응답 오류`);
    await target.waitFor({ state: 'visible' });
    assert.equal(page.url(), origin + destination);
    if (expected) assert.equal(await page.locator('meta[name="app-revision"]').getAttribute('content'), expected);
    if (path === '/login') {
      assert(await loginButton.isEnabled(), 'Google 로그인 버튼 비활성화');
      for (const href of ['/login-help', '/privacy', '/terms']) {
        assert(await page.locator(`main a[href="${href}"]`).first().isVisible(), `로그인 화면 ${href} 링크 누락`);
      }
    }
    assert.equal(errors.size, 0, [...errors].join(', '));
  }
  console.log(`PASS: ${screens.length}개 경로 · 비로그인 화면 및 접근 제한 확인`);
  if (local) {
    // 배포 전 검사에서만 첫 JS 파일을 차단해 React 시작 전의 장애를 재현한다.
    await page.route('**/*.js', route => route.abort());
    await page.goto('/');
    await page.getByRole('link', { name: '홈 다시 열기' }).waitFor({ state: 'visible' });
    assert(await page.locator(`a[href="mailto:${supportEmail}"]`).isVisible(), '초기 화면 문의 주소 불일치');
    await page.unroute('**/*.js');
    await page.getByRole('link', { name: '홈 다시 열기' }).click();
    await page.getByRole('heading', { name: /문제 풀이로 확인하세요/ }).waitFor();
    console.log('PASS: 초기 스크립트 수신 실패 안내와 홈 복귀');
  }
}

let server;
let browser;
try {
  if (local) {
    const { preview } = await import('vite');
    server = await preview({ preview: { host: '127.0.0.1', port: 4187, strictPort: true } });
  } else if (expected) {
    await waitForRelease();
  }
  browser = await chromium.launch({ channel: 'chrome' });
  await checkScreens(browser);
} finally {
  await browser?.close();
  await server?.close();
}
