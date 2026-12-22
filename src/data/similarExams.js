import sources from './restoredExamsSource.json' with { type: 'json' };
import { similarExamTheory } from './similarExamTheory.js';
import { similarExamCode } from './similarExamCode.js';
import { similarExamSql } from './similarExamSql.js';
import { buildCodeWalkthrough } from '../lib/codeWalkthrough.js';
import { lessonById } from './practicalStudy.js';
import { reviewTheory } from './similarReviewTheory.js';
import { reviewCode } from './similarReviewCode.js';
import { reviewSql } from './similarReviewSql.js';

const references = new Map(sources.flatMap(exam => exam.questions.map(q => [q.id, { sourceUrl: exam.sourceUrl, license: exam.license }])));
const text = value => ({ type: 'text', text: value });
const tableBlock = ({ name, columns, rows }) => ({ type: 'table', caption: name, rows: [columns, ...rows.map(row => row.map(value => value === null ? 'NULL' : String(value)))] });
const theory = similarExamTheory.map(([key, ref, category, prompt, answer, steps]) => ({ key, ref, category, prompt, answer, steps, language: '이론·계산' }));

const lessons = new Map([...lessonById.values()].flatMap(lesson =>
  lesson.references.map(ref => [ref.replace('.', '-q'), lesson])));

// 이전 5개 변형 중 한 개씩만 출제하고 같은 개념을 중복해서 묻는 단답형은 복습용으로 남긴다.
const retiredTheory = new Set(['pattern-category', 'branch-min', 'case-input']);
const correctedRefs = {
  singleton: '2024-1-q20', observer: '2024-3-q6', case: '2025-3-q19',
  equivalence: '2023-3-q16', 'sql-view-1': '2025-3-q10',
};
const easy = new Set([
  'adapter', 'iterator', 'singleton', 'foreign-key', 'domain-check', 'update-keyword', 'ssh', 'oauth',
  'arp', 'proxy', 'observer', 'equivalence', 'keys', 'denormalization', 'routing', 'watering',
  'c-pointer-1', 'c-factorial-1', 'python-set-1', 'sql-like-1',
]);
const hard = new Set([
  'lru', 'mcdc', 'normalization', 'subnet', 'srtf', 'c-tree-1', 'c-links-1', 'c-callback-1',
  'java-dispatch-1', 'java-recursive-override-1', 'java-generic-1', 'python-tree-1',
  'sql-correlated-1', 'sql-view-1', 'sql-join-average-1',
]);

function assemble(item) {
  const sourceQuestionId = `past-${item.ref}`;
  const source = references.get(sourceQuestionId);
  if (!source) throw new Error(`유사 문항의 복원 근거 누락: ${item.key}`);
  const blocks = [text(item.prompt || `다음 ${item.language === 'SQL' ? '표와 SQL의 최종 조회 결과' : `${item.language} 코드의 출력 결과`}를 작성하시오.`)];
  if (item.tables) blocks.push(...item.tables.map(tableBlock));
  if (item.code) blocks.push({ type: 'code', text: item.problemCode ?? item.code });
  const solutionBlocks = item.language === 'SQL'
    ? [...(item.solutionTables || []).map(tableBlock), tableBlock({ name: '최종 조회 결과', columns: item.resultColumns, rows: item.resultRows })]
    : item.code ? [{ type: 'code', text: buildCodeWalkthrough(item).annotatedCode }] : [];
  return { ...item, ...source, id: `similar-${item.key}`, similar: true, sourceQuestionId,
    title: `실기 유사 · ${item.category}`, blocks, answerBlocks: [text(item.answer)],
    explanation: item.steps, solutionBlocks,
    referenceBasis: item.referenceBasis || '복원 문제의 핵심 유형을 유지하고 사례·변수·조건·데이터를 바꾼 창작 변형',
  };
}

export const previousSimilarExamQuestions = [];
const retained = [];
for (const item of [...theory, ...similarExamCode, ...similarExamSql]) {
  if (item.code ? !item.key.endsWith('-1') : retiredTheory.has(item.key)) {
    previousSimilarExamQuestions.push(assemble(item));
  } else {
    retained.push({
      ...item, ref: correctedRefs[item.key] ?? item.ref,
      difficulty: easy.has(item.key) ? '하' : hard.has(item.key) ? '상' : '중',
    });
  }
}

export const similarExamQuestions = [...retained, ...reviewTheory, ...reviewCode, ...reviewSql].map(item => {
  const lesson = lessons.get(item.ref);
  if (!lesson) throw new Error(`실기 학습 카드 누락: ${item.ref}`);
  return assemble({ category: lesson.title, ...item, lessonId: lesson.id, lessonTitle: lesson.title });
});
