const STORAGE_KEY = 'study:practice-draft:v1';

function readDraft() {
  try {
    const draft = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY));
    if (typeof draft?.answer === 'string' && draft.answer.trim() && typeof draft.questionId === 'string') return draft;
  } catch { /* 저장소가 차단되어도 문제를 풀 수 있다. */ }
  return null;
}

function removeDraft() {
  try { window.sessionStorage.removeItem(STORAGE_KEY); } catch { /* 저장소 사용 불가 */ }
}

export function clearOtherSessionDraft(owner) {
  if (!owner || readDraft()?.owner !== owner) removeDraft();
}

// 탭마다 마지막 답안 한 건만 보관한다. 같은 메뉴를 새로 선택하면 이동 기록 키가 달라진다.
export function createPracticeDraft(owner, entry, scope) {
  function current() {
    const draft = readDraft();
    return owner && draft?.owner === owner && draft.entry === entry && draft.scope === scope ? draft : null;
  }

  function discard(questionId) {
    if (questionId && current()?.questionId === questionId) removeDraft();
  }

  return {
    discard,
    read: current,
    restore(unseen) {
      const draft = current();
      if (!draft) return null;
      const question = unseen.find(item => item.id === draft.questionId);
      if (!question) removeDraft();
      return question ?? null;
    },
    answerFor(questionId) {
      const draft = current();
      return draft?.questionId === questionId ? draft.answer : '';
    },
    write(questionId, answer, review) {
      if (!owner) return;
      if (!answer.trim()) return discard(questionId);
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ owner, entry, scope, questionId, answer, review }));
      } catch {
        discard(questionId);
      }
    },
  };
}
