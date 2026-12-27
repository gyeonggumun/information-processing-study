import assert from 'node:assert/strict';
import { getUnseenQuestions, loadPracticeAttempts, mergeAttempts, practiceKey, savePracticeAttempt, summarizePracticeHistory, summarizePracticeStatistics } from '../src/lib/practiceHistory.js';

const types = ['exam', 'C', 'Java', 'Python', 'SQL'];
const record = (id, type = 'exam', correct = true, time = '2026-10-16T00:00:00Z') => ({ id, user_id: 'owner', practice_type: type, question_id: id, is_correct: correct, created_at: time });

// 정답·오답·언어에 관계없이 한 번 제출한 문제는 일반 출제에서 제외합니다.
for (const type of types) {
  for (const difficulty of ['하', '중', '상']) {
    const questions = Array.from({ length: 50 }, (_, index) => ({ id: String(index), difficulty }));
    const completed = new Set();
    while (completed.size < questions.length) {
      const candidates = getUnseenQuestions(questions, type, completed);
      assert.equal(candidates.length, questions.length - completed.size);
      const question = candidates[Math.floor(Math.random() * candidates.length)];
      const key = practiceKey(type, question.id);
      assert.ok(!completed.has(key));
      completed.add(key);
    }
    assert.deepEqual(getUnseenQuestions(questions, type, completed), []);
    assert.equal(getUnseenQuestions(questions, 'different-type', completed).length, 50);
  }
}
assert.deepEqual(getUnseenQuestions([{ id: 'last' }], 'exam', new Set(), 'last'), []);
const wrongAndRight = [record('wrong', 'exam', false), record('right')];
assert.equal(getUnseenQuestions([{ id: 'wrong' }, { id: 'right' }], 'exam', new Set(wrongAndRight.map(attempt => practiceKey(attempt.practice_type, attempt.question_id)))).length, 0);

const oldWrong = record('old', 'SQL', false);
oldWrong.question_id = 'same';
const retry = record('retry', 'SQL', true, '2026-10-16T01:00:00Z');
retry.question_id = 'same';
const rows = mergeAttempts([oldWrong, record('C', 'C')], [retry, retry]);
const summary = summarizePracticeHistory(rows);
assert.equal(rows.length, 3);
assert.equal(summary.length, 2);
assert.equal(summary[0].attempt.id, 'retry');
assert.equal(summary[0].attempt.is_correct, true);
assert.equal(summary[0].count, 2);
assert.equal(rows.length, 3, '해설 요약은 원본 통계를 변경하지 않음');

const firstWrong = record('first-wrong', 'exam', false);
firstWrong.question_id = 'same';
const reviewed = record('reviewed', 'exam', true, '2026-10-16T02:00:00Z');
reviewed.question_id = 'same';
const statistics = summarizePracticeStatistics(mergeAttempts(rows, [
  reviewed, firstWrong, record('past-2023-1-q1'), record('similar-example', 'exam', false),
]));
const oneWrongThenRight = { solved: 1, submissions: 2, firstCorrect: 0, wrongSubmissions: 1 };
assert.deepEqual(statistics.total, { solved: 5, submissions: 7, firstCorrect: 2, wrongSubmissions: 3 });
assert.deepEqual(statistics.byType.get('exam'), oneWrongThenRight);
assert.deepEqual(statistics.byType.get('SQL'), oneWrongThenRight);
assert.deepEqual(statistics.byType.get('restored'), { solved: 1, submissions: 1, firstCorrect: 1, wrongSubmissions: 0 });
assert.deepEqual(statistics.byType.get('similar'), { solved: 1, submissions: 1, firstCorrect: 0, wrongSubmissions: 1 });
assert.deepEqual(summarizePracticeStatistics([]).total, { solved: 0, submissions: 0, firstCorrect: 0, wrongSubmissions: 0 });

// 1,000건 이상도 계정 필터·안정적 정렬·500건 페이지 조회를 유지합니다.
const source = Array.from({ length: 1203 }, (_, index) => record(String(index).padStart(5, '0')));
const ranges = [];
const client = { from(table) {
  assert.equal(table, 'practice_attempts');
  return { select() { return this; }, eq(column, value) { assert.equal(column, 'user_id'); assert.equal(value, 'owner'); return this; }, order() { return this; }, range(start, end) { ranges.push([start, end]); this.result = { data: source.slice(start, end + 1) }; return this; }, abortSignal(signal) { assert.ok(signal instanceof AbortSignal); return Promise.resolve(this.result); } };
} };
assert.equal((await loadPracticeAttempts(client, 'owner', new AbortController().signal)).length, 1203);
assert.deepEqual(ranges, [[0, 499], [500, 999], [1000, 1499]]);
const failingClient = { from: () => ({ select() { return this; }, eq() { return this; }, order() { return this; }, range() { return this; }, abortSignal: async () => ({ error: Error('offline') }) }) };
await assert.rejects(loadPracticeAttempts(failingClient, 'owner', new AbortController().signal), /offline/);

// 응답 유실에 따른 재전송은 본인의 같은 UUID만 확인하고 중복 등록하지 않습니다.
for (const duplicate of [false, true]) {
  let lookup = false;
  const filters = [];
  const saved = record('stable-uuid');
  let response = saved;
  const mock = { from: () => ({ insert() { return this; }, select() { return this; }, eq(column, value) { lookup = true; filters.push([column, value]); return this; }, single: async () => duplicate && !lookup ? { error: { code: '23505' } } : { data: response } }) };
  assert.equal((await savePracticeAttempt(mock, saved)).id, saved.id);
  if (duplicate) assert.deepEqual(filters, [['user_id', 'owner'], ['id', 'stable-uuid']]);
  for (const patch of [{ id: 'other' }, { question_id: 'other' }, { practice_type: 'SQL' }, { user_id: 'other' }, { is_correct: false }, { created_at: null }]) {
    lookup = false;
    response = { ...saved, ...patch };
    await assert.rejects(savePracticeAttempt(mock, saved), /일치하지/);
  }
}
await assert.rejects(savePracticeAttempt({ from: () => ({ insert() { return this; }, select() { return this; }, single: async () => ({ error: Error('save failed') }) }) }, record('failure')), /save failed/);

// 같은 계정만 저장을 기다리고, 응답이 유실되어도 서버 기록을 확인한다.
for (const lost of [false, true]) {
  const { promise, resolve } = Promise.withResolvers();
  const saved = record('delayed');
  const reads = [];
  let rows = [];
  const mock = { from: () => ({
    insert() { return this; }, select() { return this; }, single: () => promise,
    eq(column, value) { this.owner = value; return this; }, order() { return this; }, range() { return this; },
    async abortSignal() { reads.push(this.owner); return { data: rows }; },
  }) };
  const saving = savePracticeAttempt(mock, saved);
  const loading = loadPracticeAttempts(mock, 'owner');
  const controller = new AbortController();
  const cancelled = loadPracticeAttempts(mock, 'owner', controller.signal);
  controller.abort();
  assert.deepEqual(await loadPracticeAttempts(mock, 'other'), []);
  assert.deepEqual(reads, ['other']);
  rows = [saved];
  resolve(lost ? { error: Error('offline') } : { data: saved });
  if (lost) await assert.rejects(saving, /offline/);
  else assert.deepEqual(await saving, saved);
  await assert.rejects(cancelled, { name: 'AbortError' });
  assert.deepEqual(await loading, [saved]);
  assert.deepEqual(reads, ['other', 'owner']);
  for (rows of [null, [null], [{ ...saved, user_id: 'other' }]]) {
    await assert.rejects(loadPracticeAttempts(mock, 'owner'), /확인할 수 없습니다/);
  }
}

console.log('PASS: 비중복 출제, 최신 풀이 요약, 첫 제출 통계와 유형별 집계, 계정별 저장 대기, 응답 검증·동일 UUID 재시도');
