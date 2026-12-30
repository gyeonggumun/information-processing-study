const STORAGE_KEY = 'study:practice-history-view:v1';

function readStoredView() {
  try {
    return JSON.parse(window.sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function clearOtherHistoryView(owner) {
  if (owner && readStoredView()?.owner === owner) return;
  try { window.sessionStorage.removeItem(STORAGE_KEY); } catch { /* 저장소 사용 불가 */ }
}

export function readHistoryView(owner, entry) {
  const saved = readStoredView();
  if (!owner || saved?.owner !== owner || saved.entry !== entry) return {};
  return {
    type: typeof saved.type === 'string' ? saved.type : 'all',
    result: ['correct', 'wrong'].includes(saved.result) ? saved.result : 'all',
    search: typeof saved.search === 'string' ? saved.search : '',
    page: Number.isSafeInteger(saved.page) && saved.page >= 0 ? saved.page : 0,
    active: typeof saved.active?.key === 'string' && typeof saved.active.id === 'string'
      ? { key: saved.active.key, id: saved.active.id } : null,
  };
}

// 해설과 실제 풀이 데이터는 저장하지 않고, 목록을 다시 조회한 뒤 선택을 검증한다.
export function saveHistoryView(owner, entry, view) {
  if (!owner) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ owner, entry, ...view }));
  } catch {
    clearOtherHistoryView(null);
  }
}
