import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'rolldown';
import { chromium } from 'playwright-core';

// 실제 문의 화면에서 요청 유실·동시 편집·계정 전환을 재현한다. 외부 DB에는 연결하지 않는다.
const entry = resolve('scripts/inquiry-flow-test.jsx');
const { output } = await build({
  input: entry, write: false, output: { format: 'esm', codeSplitting: false },
  onLog(level, log, handler) {
    if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
  },
  transform: { jsx: { runtime: 'automatic' }, define: { 'process.env.NODE_ENV': '"production"' } },
  plugins: [{
    name: 'mock-inquiry-api',
    resolveId(id) {
      if (id === entry) return entry;
      if (['../lib/supabase', '../contexts/AuthContext'].includes(id)) return '\0inquiry-mocks';
    },
    load(id) {
      if (id === '\0inquiry-mocks') return `
        export const useAuth = () => ({user:{id:window.account}});
        export const supabase = {rpc: (name, args) => window.rpc(name, args)};
      `;
      if (id === entry) return `
        import {createRoot} from 'react-dom/client';
        import {MemoryRouter} from 'react-router-dom';
        import InquiriesPage from '../src/pages/InquiriesPage.jsx';
        const root = createRoot(document.body.appendChild(document.createElement('div')));
        window.visit = (account, admin) => {
          window.account = account;
          root.render(<MemoryRouter><InquiriesPage admin={admin}/></MemoryRouter>);
        };
        window.visit('member', false);
      `;
    },
  }],
});

const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const requests = [];
  const time = n => '2026-10-15T00:00:00.' + String(n).padStart(6,'0') + 'Z';
  const items = Array.from({length:10}, (_, i) => ({
    id:'q'+i, category:'general', title:'테스트 문의 '+i, body:'처리 상태를 확인해 주세요.',
    status:'pending', reply:'', created_at:time(10-i), updated_at:time(10-i),
  }));
  let writes = 0;
  await page.exposeFunction('rpc', (name, args) => {
    if (name === 'list_support_inquiries') {
      const list = items.filter(q => (args.p_status === 'all' || args.p_status === q.status)
        && (!args.p_before_created_at || q.created_at < args.p_before_created_at));
      return {data:{items:list.slice(0,10), has_more:list.length>10}};
    }
    if (name === 'create_support_inquiry') {
      requests.push(args.p_request_id);
      if (requests.length === 1) {
        items.unshift({...items[0], id:'new', title:args.p_title, body:args.p_body, created_at:time(11), updated_at:time(11)});
        return {error:{message:'lost response'}};
      }
      return {data:'new'};
    }
    assert.equal(name,'reply_support_inquiry');
    const item = items.find(q => q.id === args.p_id);
    if (args.p_expected_updated_at !== item.updated_at) return {error:{message:'INQUIRY_CONFLICT'}};
    Object.assign(item,{reply:args.p_reply, status:args.p_status, updated_at:time(20 + ++writes)});
    return {};
  });
  await page.route('**/*', route => route.fulfill({contentType:'text/html', body:'<body></body>'}));
  await page.goto('http://localhost/');
  await page.addScriptTag({type:'module', content:output[0].code});
  const button = name => page.getByRole('button',{name,exact:true});
  const open = title => page.locator('summary').filter({hasText:title}).click();
  const submit = page.locator('details[open] button[type=submit]');
  await page.fill('#inquiry-title','회원 문의');
  await page.fill('#inquiry-body','요약 자료가 어디에 있는지 궁금합니다.');
  await button('문의 접수하기').click();
  await page.locator('.inquiry-form [role=alert]').waitFor();
  await button('문의 접수하기').click();
  await page.locator('.inquiry-form [role=status]').waitFor();
  assert.equal(requests.length, 2);
  assert.ok(requests[0] && requests[0] === requests[1]);
  await page.fill('#inquiry-title','새 문의');
  assert.equal(await page.locator('.inquiry-form [role=status]').count(), 0);
  await page.evaluate(() => visit('admin',true));
  await page.locator('[aria-label="전체 문의 목록"]').waitFor();
  await open('회원 문의');
  assert.ok(await submit.isDisabled());
  await page.fill('#reply-new','작성 중인 답변');
  await page.selectOption('#reply-status-new','pending');
  assert.ok(await submit.isDisabled());
  await page.selectOption('#reply-status-new','answered');
  await button('문의 다음 페이지').click();
  await page.getByText('2페이지',{exact:true}).waitFor();
  await button('문의 이전 페이지').click();
  await open('테스트 문의 0');
  await page.selectOption('#reply-status-q0','in_progress');
  await submit.click();
  await page.getByText('문의의 답변과 처리 상태를 저장했습니다.').waitFor();
  await page.selectOption('#inquiry-filter','pending');
  await open('회원 문의');
  assert.equal(await page.inputValue('#reply-new'),'작성 중인 답변');
  Object.assign(items[0],{reply:'다른 관리자 답변',status:'answered',updated_at:time(30)});
  await submit.click();
  await page.getByText(/다른 화면에서 변경된 문의/).waitFor();
  await page.selectOption('#inquiry-filter','all');
  await open('회원 문의');
  assert.ok(await submit.isDisabled());
  assert.equal(await page.inputValue('#reply-new'),'작성 중인 답변');
  await button('내 초안 계속 편집').click();
  await page.fill('#reply-new','실기 요약 메뉴에서 확인하실 수 있습니다.');
  await submit.click();
  await page.getByText('문의의 답변과 처리 상태를 저장했습니다.').waitFor();
  assert.equal(writes,2);
  await open('회원 문의');
  await page.fill('#reply-new','검토 대기 중인 답변');
  await button('새로고침').click();
  await open('회원 문의');
  assert.equal(await page.inputValue('#reply-new'),'검토 대기 중인 답변');
  items[0].updated_at = time(40);
  await button('새로고침').click();
  await open('회원 문의');
  await button('초안 버리고 최신 내용 사용').click();
  assert.equal(await page.inputValue('#reply-new'),items[0].reply);
  assert.ok(await submit.isDisabled());
  assert.equal(writes,2);
  await page.fill('#reply-new','아직 저장하지 않은 초안');
  await page.evaluate(() => visit('other-admin',true));
  await page.waitForFunction(() => document.querySelector('#reply-new')?.value === '실기 요약 메뉴에서 확인하실 수 있습니다.');
  await page.evaluate(() => visit('member',false));
  await page.locator('[aria-label="내 문의 목록"]').waitFor();
  await open('회원 문의');
  assert.equal(await page.locator('details[open] .inquiry-answer p').innerText(),items[0].reply);
  assert.equal(await page.locator('.inquiry-reply-form').count(),0);
  console.log('PASS: 회원 재접수 요청 ID 유지, 페이지·필터·다른 답변 저장 후 초안 유지, 동시 편집 충돌, 계정 전환, 회원 답변 확인');
} finally {
  await browser.close();
}
