// 이동 안내를 위한 탭 저장소가 차단돼도 인증 요청과 세션 종료는 계속 진행한다.
export function setAuthHint(key, value) {
  try { window.sessionStorage.setItem(key, value); } catch { /* 선택적 안내 */ }
}

export function consumeAuthHint(key) {
  try {
    const value = window.sessionStorage.getItem(key);
    if (value !== null) window.sessionStorage.removeItem(key);
    return value;
  } catch {
    return null;
  }
}

export function getOAuthFailure({ pathname, search, hash }) {
  if (pathname !== '/' && pathname !== '/login') return null;
  for (const part of [hash.slice(1), search]) {
    const params = new URLSearchParams(part);
    const error = params.get('error') || params.get('error_code');
    if (error) return error === 'access_denied' ? 'denied' : 'failed';
  }
  return null;
}
