export const PRACTICE_CHANGED_EVENT = 'study:practice-attempt-saved';
export const PRACTICE_STORAGE_KEY = 'study:practice-updated:v1';
const ATTEMPT_COLUMNS = 'id, user_id, practice_type, question_id, is_correct, created_at';
const pendingSaves = new Map();

export const practiceKey = (type, questionId) => `${type}:${questionId}`;

export function mergeAttempts(...groups) {
  return [...new Map(groups.flat().map((attempt) => [attempt.id, attempt])).values()]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
}

export function getUnseenQuestions(questions, type, completedKeys, excludeId) {
  return questions.filter((question) => question.id !== excludeId && !completedKeys.has(practiceKey(type, question.id)));
}

// 입력은 최신순이며, 복습을 포함해 같은 문제의 가장 최근 풀이 한 건을 보여줍니다.
export function summarizePracticeHistory(attempts) {
  const latest = new Map();
  for (const attempt of attempts) {
    const key = practiceKey(attempt.practice_type, attempt.question_id);
    if (!latest.has(key)) latest.set(key, { key, attempt, count: 0 });
    latest.get(key).count++;
  }
  return [...latest.values()];
}

function createPracticeCounts() {
  return { solved: 0, submissions: 0, firstCorrect: 0, wrongSubmissions: 0 };
}

// 실기 복원·유사도 DB에는 exam으로 저장하므로 화면 분류와 기록 키를 구분한다.
export function getPracticeType({ practice_type: type, question_id: questionId }) {
  if (type === 'exam' && questionId.startsWith('past-')) return 'restored';
  if (type === 'exam' && questionId.startsWith('similar-')) return 'similar';
  return type;
}

export function summarizePracticeStatistics(attempts) {
  const total = createPracticeCounts();
  const byType = new Map();
  const seen = new Set();

  // 저장 기록은 최신순이므로 역순으로 순회하면 각 문제의 첫 제출부터 만납니다.
  for (let index = attempts.length - 1; index >= 0; index--) {
    const attempt = attempts[index];
    const type = getPracticeType(attempt);
    if (!byType.has(type)) byType.set(type, createPracticeCounts());
    const key = practiceKey(attempt.practice_type, attempt.question_id);
    const isFirst = !seen.has(key);
    seen.add(key);

    for (const counts of [total, byType.get(type)]) {
      counts.submissions++;
      counts.wrongSubmissions += Number(!attempt.is_correct);
      counts.solved += Number(isFirst);
      counts.firstCorrect += Number(isFirst && attempt.is_correct);
    }
  }

  return { total, byType };
}

export async function loadPracticeAttempts(client, userId, signal) {
  // 제출 직후 다른 화면으로 이동해도 같은 계정의 저장보다 조회가 앞서지 않게 한다.
  const pending = pendingSaves.get(userId);
  if (pending) {
    // 응답 유실로 저장이 실패한 경우에도 서버에 반영된 기록을 다시 확인한다.
    await Promise.allSettled(pending);
    signal?.throwIfAborted();
  }
  const all = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from('practice_attempts').select(ATTEMPT_COLUMNS)
      .eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + 499).abortSignal(signal);
    if (error) throw error;
    if (!Array.isArray(data) || data.some(row => !isAttempt(row, userId))) {
      throw new Error('풀이 기록을 확인할 수 없습니다.');
    }
    all.push(...data);
    if (data.length < 500) return mergeAttempts(all);
  }
}

function isAttempt(row, userId) {
  return row && row.user_id === userId && typeof row.id === 'string' && row.id.length > 0
    && typeof row.practice_type === 'string' && typeof row.question_id === 'string'
    && typeof row.is_correct === 'boolean' && typeof row.created_at === 'string' && Number.isFinite(Date.parse(row.created_at));
}

export async function savePracticeAttempt(client, attempt) {
  const pending = pendingSaves.get(attempt.user_id) ?? new Set();
  const write = insertAttempt(client, attempt);
  pending.add(write);
  pendingSaves.set(attempt.user_id, pending);
  try {
    return await write;
  } finally {
    pending.delete(write);
    if (!pending.size) pendingSaves.delete(attempt.user_id);
  }
}

async function insertAttempt(client, attempt) {
  let result = await client.from('practice_attempts').insert(attempt).select(ATTEMPT_COLUMNS).single();
  // 저장 응답만 유실된 재시도는 본인의 동일 UUID 기록을 확인합니다.
  if (result.error?.code === '23505') {
    result = await client.from('practice_attempts').select(ATTEMPT_COLUMNS).eq('user_id', attempt.user_id).eq('id', attempt.id).single();
  }
  if (result.error) throw result.error;
  if (!isAttempt(result.data, attempt.user_id) || result.data.id !== attempt.id
    || result.data.practice_type !== attempt.practice_type || result.data.question_id !== attempt.question_id
    || result.data.is_correct !== attempt.is_correct) {
    throw new Error('제출한 문제와 저장 결과가 일치하지 않습니다.');
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PRACTICE_CHANGED_EVENT, { detail: result.data }));
    try { window.localStorage.setItem(PRACTICE_STORAGE_KEY, crypto.randomUUID()); } catch { /* 탭 간 알림 실패는 저장 결과에 영향을 주지 않습니다. */ }
  }
  return result.data;
}
