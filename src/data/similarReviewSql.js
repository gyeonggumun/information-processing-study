const table = (name, columns, rows) => ({ name, columns, rows });
export const reviewSql = [];

function add(ref, difficulty, tables, code, columns, resultRows, steps, solutionTables = [], blank) {
  reviewSql.push({
    key: `review-${ref}`, ref, language: 'SQL', difficulty, tables, code,
    resultColumns: columns, resultRows, steps, solutionTables,
    answer: blank?.answer ?? resultRows.map(row => row.join(' | ')).join('\n'),
    prompt: blank?.prompt, verificationSql: blank?.sql,
  });
}

add('2026-2-q14', '상', [
  table('A', ['id', 'n'], [[1, 8], [2, 12], [3, 9], [4, 7]]),
  table('B', ['id', 'v'], [[1, 8], [1, 9], [3, 5], [4, 6], [5, 3]]),
], `SELECT COUNT(*) AS result
FROM A LEFT JOIN B ON A.id = B.id
WHERE A.n > B.v OR B.id IS NULL;`, ['result'], [[3]], [
  '1번은 두 행이 연결되지만 8은 8과 같거나 9보다 작으므로 두 행 모두 제외합니다.',
  '2번은 상대가 없어 B.id IS NULL을 만족합니다. 3번과 4번은 각각 9>5와 7>6이므로 남겨 총 세 행입니다.',
], [table('LEFT JOIN 결과', ['A.id', 'n', 'B.id', 'v'], [[1,8,1,8],[1,8,1,9],[2,12,null,null],[3,9,3,5],[4,7,4,6]])]);

add('2025-3-q20', '중', [
  table('LogData', ['k','v'], [[1,8],[2,null],[3,9],[2,8],[4,1],[4,null]]),
], `SELECT COUNT(*) AS n, COUNT(v) AS m
FROM LogData
WHERE k IN (2,3) OR v IN (8,9);`, ['n','m'], [[4,3]], [
  'k가 2나 3이거나 v가 8이나 9인 행을 고릅니다. 두 조건에 동시에 맞아도 한 번만 셉니다. (2, NULL)은 첫 조건이 참이어서 남지만 (4, NULL)은 거짓 OR UNKNOWN이므로 제외합니다.',
  '남은 값은 8, NULL, 9, 8입니다. COUNT(*)는 네 행 모두, COUNT(v)는 NULL을 빼고 세 행만 셉니다.',
]);

add('2025-1-q7', '중', [
  table('Worker', ['id','name'], [[1,'Min'],[2,'Han'],[3,'Yun']]),
  table('Bonus', ['id','pay'], [[1,450],[1,600],[2,500],[4,800]]),
], `SELECT W.name, B.pay
FROM Worker W, Bonus B
WHERE W.id=B.id AND B.pay >= 500
ORDER BY B.pay DESC;`, ['name','pay'], [['Min',600],['Han',500]], [
  '두 표에서 id가 같은 행을 연결하면 1번 두 행과 2번 한 행이 나옵니다. 상대가 없는 3번과 4번은 빠집니다.',
  '500 이상이므로 경계값 500도 포함합니다. 지급액이 큰 600부터 출력합니다.',
], [table('동등 조인 결과', ['id','name','pay'], [[1,'Min',450],[1,'Min',600],[2,'Han',500]])]);

add('2024-3-q3', '상', [
  table('Emp', ['id','dept'], [[1,10],[2,10],[3,20],[4,30]]),
  table('Task', ['dept','hours'], [[10,2],[10,8],[20,5],[20,9]]),
], `SELECT COUNT(*) AS n
FROM Emp E JOIN Task T ON E.dept=T.dept
WHERE T.hours > (SELECT AVG(hours) FROM Task);`, ['n'], [[3]], [
  '안쪽 평균은 원본 Task 네 행의 합 24를 4로 나눈 6입니다. 조인 후 늘어난 행으로 평균을 구하지 않습니다.',
  '10부서의 8시간 업무가 사원 두 명과 각각 연결됩니다. 20부서의 9시간 업무 한 건을 더하면 세 행입니다.',
], [table('조인 직후', ['id','dept','hours'], [[1,10,2],[1,10,8],[2,10,2],[2,10,8],[3,20,5],[3,20,9]])]);

add('2024-1-q13', '중', [
  table('Product', ['id','group_id'], [[1,3],[2,5],[3,3],[4,7]]),
  table('Tag', ['group_id','level_no'], [[3,2],[3,4],[5,1],[7,3]]),
], `SELECT id FROM Product
WHERE group_id IN (SELECT group_id FROM Tag WHERE level_no >= 2)
ORDER BY id;`, ['id'], [[1],[3],[4]], [
  '안쪽 질의가 반환하는 group_id는 3, 3, 7입니다. IN은 값이 목록에 있는지만 확인합니다.',
  '그룹 3의 상품 1과 3은 각각 한 번만 남습니다. 상품 2는 그룹 5의 level_no가 1이라 빠집니다. 그룹 7의 상품 4를 포함해 id 오름차순으로 1, 3, 4를 출력합니다.',
]);

add('2024-1-q18', '하', [
  table('Member', ['no','point'], [[10,5],[11,9],[12,6],[13,7],[14,9]]),
], `SELECT COUNT(*) AS n FROM Member
WHERE no > 10 AND point BETWEEN 6 AND 8;`, ['n'], [[2]], [
  '번호가 10보다 커야 하므로 첫 행을 제외하고 네 행을 살핍니다.',
  'BETWEEN은 양 끝을 포함합니다. 점수 9인 11번과 14번은 제외하고, 점수가 각각 6과 7인 12번과 13번을 셉니다.',
]);

add('2023-3-q6', '중', [
  table('X', ['v'], [[1],[2],[2],[4]]), table('Y', ['v'], [[2],[3],[4]]),
], `SELECT COUNT(*) AS n FROM (
  SELECT v FROM X
  UNION
  SELECT v FROM Y
) T;`, ['n'], [[4]], [
  '두 결과를 붙이면 1, 2, 2, 4, 2, 3, 4입니다. UNION은 같은 표 안의 중복도 제거합니다.',
  '서로 다른 값 1, 2, 3, 4만 남아 네 행입니다. UNION ALL이라면 일곱 행입니다.',
], [table('합집합 결과', ['v'], [[1],[2],[3],[4]])]);

add('2023-2-q4', '하', [table('Book', ['id','title'], [[1,'OS']])],
  `INSERT ① Book (id, title) ② (2, 'DB');
SELECT id, title FROM Book ORDER BY id;`,
  ['id','title'], [[1,'OS'],[2,'DB']], [
    '행을 추가할 대상 테이블 이름 앞에는 INTO를 씁니다. 괄호 안의 열 순서도 확인합니다.',
    '새 행의 값을 나열할 때 VALUES를 씁니다. 입력 후 조회하면 기존 행과 새 행이 함께 나옵니다.',
  ], [], { prompt: '도서 번호 2, 제목 DB인 행을 삽입한다. ①과 ②에 들어갈 예약어를 순서대로 쓰시오.',
    answer: '① INTO ② VALUES', sql: "INSERT INTO Book (id, title) VALUES (2, 'DB'); SELECT id, title FROM Book ORDER BY id;" });

add('2023-1-q13', '중', [table('Seat', ['id','state'], [[1,'Y'],[2,'N'],[3,null],[4,'N']])],
  `DELETE FROM Seat WHERE state <> 'Y';
SELECT id FROM Seat ORDER BY id;`, ['id'], [[1],[3]], [
    '상태가 N인 2번과 4번만 조건이 참입니다. Y인 1번은 조건이 거짓이므로 삭제하지 않습니다.',
    'NULL과 Y의 비교는 UNKNOWN입니다. DELETE는 참인 행만 삭제하므로 3번도 남습니다.',
  ]);
