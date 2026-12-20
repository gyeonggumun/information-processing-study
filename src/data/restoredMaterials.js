// 원문 이미지의 수치, 보기, 빈칸과 연결 관계를 문항 순서에 맞춰 표시한다.
const table = (caption, ...rows) => ({ type: 'table', caption, rows: rows.map(row => row.map(String)) });
const code = text => ({ type: 'code', text });
const text = value => ({ type: 'text', text: value });
const diagram = (kind, description) => ({ type: 'diagram', kind, description });

const branch = diagram('branch', '① POINTER = FALSE에서 ② X > K로 이동합니다. 참이면 ③ POINTER = TRUE를 거쳐 ④로, 거짓이면 바로 ④로 갑니다. ④ X = X + 2, ⑤ CALL SUB(X, POINTER, RESULT) 다음 ⑥ RESULT > 1이 참이면 ①로 돌아가고 거짓이면 ⑦ PRINT RESULT로 끝납니다.');

export const restoredMaterials = {
  'past-2026-2-q1': [
    table('점수별 등급 기준', ['점수', '등급'], ['90~100', 'A'], ['80~89', 'B'], ['70~79', 'C'], ['60~69', 'D']),
  ],
  'past-2026-2-q8': [
    table('프로세스별 실행 조건', ['프로세스', '도착 시간', '버스트 시간'], ['P1', 0, 8], ['P2', 1, 4], ['P3', 2, 9], ['P4', 3, 5]),
  ],
  'past-2026-2-q10': [
    table('네트워크별 호스트', ['네트워크', '번호', 'IP 주소 / 서브넷'],
      ['A', 1, '192.168.35.3/24'], ['A', 2, ''], ['B', 3, '129.200.10.72/22'], ['B', 4, ''], ['C', 5, ''], ['C', 6, '192.168.36.16/24']),
  ],
  'past-2026-2-q12': [
    table('학생', ['학번', '성명', '학과'], [202001, '이몽룡', '컴퓨터공학과'], [202002, '김철수', '전자공학과'],
      [202003, '이순신', '정보통신공학과'], [202004, '박영희', '컴퓨터공학과']),
    code("SELECT * FROM 학생\nWHERE 성명 LIKE '( ① )'\nORDER BY 학번 ( ② );"),
  ],
  'past-2026-2-q13': [
    table('A', ['id', 'x'], [1, 10], [2, 20], [3, 30], [4, 40]),
    table('B', ['id', 'y'], [1, 5], [1, 15], [2, 20], [3, 35], [5, 50]),
    code('SELECT COUNT(*) AS RESULT\nFROM A\nWHERE x > (\n    SELECT AVG(y)\n    FROM B\n    WHERE B.id IN (\n        SELECT A2.id\n        FROM A AS A2\n        WHERE A2.x < A.x\n    )\n);'),
  ],
  'past-2026-2-q14': [
    table('A', ['id', 'v'], [1, 10], [1, 20], [2, 30]),
    table('B', ['id', 'w'], [1, 100], [3, 300], [4, 400]),
    code('SELECT COUNT(*)\nFROM A\nRIGHT OUTER JOIN B\n    ON A.id = B.id\nWHERE A.id IS NULL;'),
  ],
  'past-2026-2-q19': [
    code("CREATE DOMAIN SEASON AS VARCHAR(6)\n(     ) (VALUE IN ('spring', 'summer', 'autumn', 'winter'));"),
  ],
  'past-2026-2-q20': [
    table('수강 내역', ['고객아이디', '강좌명', '강사번호'], ['apple', '영어회화', 'P001'], ['banana', '기초토익', 'P002'],
      ['carrot', '영어회화', 'P001'], ['carrot', '기초토익', 'P004'], ['orange', '영어회화', 'P003'], ['orange', '기초토익', 'P004']),
  ],
  'past-2026-1-q3': [
    text('DB 설계 절차\n( ㄱ ) → ( ㄴ ) → ( ㄷ ) → ( ㄹ ) → ( ㅁ )'),
    text('[보기]\n구현 / 개념적 설계 / 논리적 설계 / 요구사항 분석 / 물리적 설계'),
  ],
  'past-2026-1-q18': [
    table('employee', ['dep_id'], [10], [20], [20]),
    table('dept', ['dept_id', 'budget'], [10, 100], [20, 300], [30, 200]),
  ],
  'past-2025-3-q10': [
    table('T1', ['CODE', 'NAME'], [3258, 'smith'], [4324, 'allen'], [5432, 'scott']),
    table('T2', ['NO', 'RULE'], [12, 's%'], [32, '%t%']),
    code('SELECT COUNT(*) CNT FROM T1 A\nCROSS JOIN T2 B\nWHERE A.NAME LIKE B.RULE;'),
  ],
  'past-2025-3-q14': [
    table('R', ['A', 'B'], ['a1', 'b1'], ['a2', 'b2'], ['a1', 'b3']),
    table('S', ['B'], ['b1'], ['b3']),
  ],
  'past-2025-3-q19': [
    table('로그인 테스트 케이스', ['식별자 ID', '테스트 항목', '( ① )', '( ② )', '( ③ )'],
      ['DS-45S-21', '로그인 기능', '사용자 초기 화면', '아이디 Test11\n비밀번호 test@#@!#', '로그인 성공'],
      ['DS-45S-25', '로그인 기능', '사용자 초기 화면', '아이디 Test11\n비밀번호 ""', '로그인 실패']),
  ],
  'past-2025-3-q20': [
    table('A', ['col1', 'col2'], [2, 'NULL'], [3, 6], [2, 3], ['NULL', 3], [4, 5]),
  ],
  'past-2025-2-q11': [branch],
  'past-2025-2-q20': [
    table('employee', ['Index', 'AGE', 'TTL'], [1, 55, '부장'], [2, 35, '대리'], [3, 42, '과장'], [4, 45, '차장']),
    table('연산 결과', ['①'], ['②'], ['③'], ['④'], ['⑤']),
  ],
  'past-2025-1-q7': [
    table('emp', ['id', 'name'], [1001, '김철수'], [1002, '홍길동'], [1004, '강감찬'], [1008, '이순신']),
    table('sal', ['id', 'incentives'], [1002, 300], [1004, 300], [1008, 1000], [1009, 500]),
  ],
  'past-2025-1-q14': [
    table('보기', ['생성', '구조', '행위'], ['Singleton', 'Adapter', 'Strategy'], ['Factory Method', 'Bridge', 'Template Method'],
      ['Abstract Factory', 'Composite', 'Observer'], ['Builder', 'Decorator', 'State'], ['Prototype', 'Façade', 'Command']),
  ],
  'past-2025-1-q15': [
    diagram('loop', '①에서 ②로 이동합니다. ②에서 ③ 또는 ⑥으로, ③에서 ④ 또는 ⑤로 나뉩니다. ④는 ⑤로 이어지고 ⑤는 ②로 돌아갑니다. ⑥이 끝입니다.'),
  ],
  'past-2024-3-q3': [
    table('employee', ['no', 'first_name', 'last_name', 'project_id'], [1, 'John', 'Doe', 10], [2, 'Jim', 'Carry', 20], [3, 'Rachel', 'Redmond', 10]),
    table('project', ['project_id', 'name'], [10, 'Alpha'], [20, 'Beta'], [10, 'Gamma']),
  ],
  'past-2024-3-q8': [
    table('학생 · 기본키 StudentID', ['StudentID', 'Name', 'Age', 'Major'], [101, 'Alice', 20, 'Computer Science'],
      [102, 'Bob', 21, 'Mathematics'], [101, 'David', 23, 'Chemistry'], ['NULL', 'Eve', 22, 'Biology']),
  ],
  'past-2024-3-q9': [
    code('foo://localhost:8080/over/there?name=ferret#nose'),
    table('URL 구간', ['번호', '해당 부분'], [1, 'foo'], [2, 'localhost:8080'], [3, '/over/there'], [4, 'name=ferret'], [5, 'nose']),
  ],
  'past-2024-3-q14': [
    diagram('uml', '① 차와 타이어·바퀴·엔진이 실선으로 연결됩니다. ② 버스·택시·승용차에서 차로 실선과 빈 삼각형이 향합니다. ③ 텔레비전에서 리모컨으로 점선 화살표가 향합니다.'),
  ],
  'past-2024-2-q4': [
    table('릴레이션', ['이름', '나이', 'A', 'B'], ['김○○', 23, 1, 5], ['박○○', 25, 2, 3], ['고○○', 42, 3, 8], ['최○○', 20, 2, 9], ['이○○', 25, 1, 2]),
  ],
  'past-2024-2-q11': [
    diagram('rip', '양방향 링크와 비용은 A–B 2, A–D 1, B–D 2, D–C 2, C–E 1, C–F 5, E–F 2입니다.'),
  ],
  'past-2024-1-q5': [
    table('라우터로 연결된 세 네트워크', ['구간', '같은 네트워크에 속한 번호'], ['왼쪽', '① · ②'], ['가운데', '③ · ④'], ['오른쪽', '⑤ · ⑥']),
    text('② ─ 라우터 ─ ③　　④ ─ 라우터 ─ ⑤'),
  ],
  'past-2024-1-q13': [
    table('R1', ['A', 'B', 'C'], [1, 'a', 'x'], [2, 'b', 'x'], [1, 'c', 'w'], [3, 'd', 'w']),
    table('R2', ['C', 'D', 'E'], ['x', 'k', 3], ['y', 'k', 3], ['z', 's', 2]),
  ],
  'past-2024-1-q18': [
    table('TABLE', ['EMPNO', 'SAL'], [100, 1000], [200, 3000], [300, 1500]),
  ],
  'past-2023-3-q15': [
    diagram('ordering', '상단에 작은 탭이 있는 사각형 세 개가 있습니다. ordering에서 pricing 및 products로 점선 화살표가 향하며 products 쪽에 «import»가 표시됩니다.'),
  ],
  'past-2023-2-q10': [text('( ① ) → ( ② ) → ( ③ ) → ( ④ ) → ( ⑤ )')],
  'past-2023-1-q13': [
    table('학생', ['순번', '학년', '이름'], [1, 1, '종현'], [2, 2, '민수'], [3, 2, '수연'], [4, 3, '수지']),
  ],
  'past-2023-1-q16': [
    table('성적', ['순번', '과목이름', '점수'], [1, '데이터베이스', 89], [2, '데이터베이스', 92], [3, '네트워크', 88],
      [4, '소프트웨어', 91], [5, '네트워크', 89], [6, '소프트웨어', 85]),
    table('결과', ['과목이름', '최소점수', '최대점수'], ['데이터베이스', 89, 92]),
  ],
  'past-2023-1-q19': [branch],
};
