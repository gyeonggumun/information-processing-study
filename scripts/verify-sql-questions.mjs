import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { sqlCodeQuestions } from '../src/data/practicalRefreshCode.js';

const normalize = value => String(value).trimEnd().replaceAll('\r\n', '\n');
const ids = new Set();

for (const level of ['하', '중', '상']) {
  assert.equal(sqlCodeQuestions.filter((question) => question.difficulty === level).length, { 하: 65, 중: 75, 상: 70 }[level], `${level} 문항 수`);
  assert(new Set(sqlCodeQuestions.filter((question) => question.difficulty === level).map((question) => question.family)).size >= 10, `${level} 유형 다양성`);
}

for (const question of sqlCodeQuestions) {
  assert.ok(!ids.has(question.id), `중복 ID: ${question.id}`);
  ids.add(question.id);
  assert.ok(question.title && question.prompt && question.code && question.answerText && question.explanation);
  assert.ok(question.steps.length >= 2, `${question.id}: 풀이 단계 누락`);
  const db = new DatabaseSync(':memory:');
  try {
    for (const table of question.tables) {
      const definitions = table.columns.map((column, index) => {
        const values = table.rows.map((row) => row[index]).filter((value) => value !== null);
        return `${column} ${values.every((value) => typeof value === 'number') ? 'INTEGER' : 'TEXT'}`;
      });
      db.exec(`CREATE TABLE ${table.name} (${definitions.join(', ')});`);
      const insert = db.prepare(`INSERT INTO ${table.name} VALUES (${table.columns.map(() => '?').join(', ')});`);
      for (const row of table.rows) insert.run(...row);
    }
    if (question.answerMode === 'blanks') {
      if (question.family === 'create-domain-check') {
        // SQLite는 DOMAIN을 지원하지 않으므로 같은 조건을 열 제약으로 검증합니다.
        const completed = question.code.replace('①', question.answerText);
        const match = completed.match(/(CHECK \(VALUE BETWEEN (\d+) AND (\d+)\));$/u);
        assert(match, question.id);
        const [, check, min, max] = match;
        db.exec(`CREATE TABLE scores (VALUE INTEGER ${check})`);
        const insert = db.prepare('INSERT INTO scores VALUES (?)');
        for (const value of [Number(min), Number(max), null]) insert.run(value);
        for (const value of [Number(min) - 1, Number(max) + 1]) {
          assert.throws(() => insert.run(value), /CHECK constraint failed/, question.id);
        }
      } else {
        const parts = question.answerText.split(',').map((part) => part.trim());
        const completed = question.code.replace('①', parts[0]).replace('②', parts[1] ?? '');
        if (completed.startsWith('SELECT')) {
          const rows = db.prepare(completed).all();
          assert(rows.length > 0, question.id);
          const pattern = completed.match(/LIKE '([^']+)'/u)[1];
          const target = new RegExp('^' + pattern.replaceAll('%', '.*').replaceAll('_', '.') + '$', 'u');
          const table = question.tables[0];
          const index = table.columns.findIndex(c => ['label', 'display_name', 'name'].includes(c));
          assert(index >= 0, question.id);
          assert.deepEqual(rows.map(row => Object.values(row).at(-1)).sort(),
            table.rows.map(row => row[index]).filter(name => target.test(name)).sort(), question.id);
        } else db.exec(completed);
      }
      continue;
    }
    const statements = question.code.split(';').map((part) => part.trim()).filter(Boolean);
    for (const statement of statements.slice(0, -1)) db.exec(`${statement};`);
    const rows = db.prepare(statements.at(-1)).all();
    const actual = rows.map((row) => Object.values(row).map((value) => value === null ? 'NULL' : value).join(' ')).join('\n');
    assert.equal(normalize(actual), normalize(question.answerText), `${question.id}: SQL 실행 결과 불일치`);
  } finally {
    db.close();
  }
}

assert.equal(sqlCodeQuestions.length, 210);
console.log(`SQL ${sqlCodeQuestions.length}문항: 하 65·중 75·상 70문항, 고유 ID, 실행 결과 검증 완료`);
