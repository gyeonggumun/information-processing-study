import { cProgram, javaProgram } from './additionalQuestionFactory.js';

const replacements = {
  'practical-extra-c-10': {
    title: '구조체 주소로 두 멤버 갱신',
    code: cProgram(`    Pair p = {2, 7};
    move(&p);
    printf("%d %d", p.a, p.b);`, `typedef struct { int a, b; } Pair;
void move(Pair *p) {
    int saved = p->a;
    p->a = p->b - saved;
    p->b = saved;
}`),
    answerText: '5 2',
    anchors: ["move(&p)","int saved","p->a =","p->b =","printf("],
    trace: [
      '원본 p의 주소를 넘기므로 함수 안의 변경이 호출자에게 남습니다.',
      '왼쪽 값 2를 임시 변수에 저장합니다.',
      '오른쪽 값 7에서 보관한 2를 빼 왼쪽에 5를 씁니다.',
      '오른쪽에 원래 왼쪽 값 2를 씁니다.',
      '호출이 끝난 뒤 두 멤버를 왼쪽부터 출력합니다.',
    ],
  },
  'practical-extra-c-15': {
    title: '재귀 반환 전후 출력',
    code: cProgram(`    visit(5);`, `void visit(int n) {
    if (n == 0) return;
    int bit = n % 2;
    printf("%d", bit);
    visit(n / 2);
    printf("%d", bit + 1);
}`),
    answerText: '101212',
    anchors: ["visit(5)","visit(n / 2)","if (n == 0)","bit + 1"],
    trace: [
      '5에서 시작해 2와 1로 내려가며 호출 전에 나머지 1,0,1을 붙여 출력합니다.',
      '양의 정수 나눗셈으로 다음 인자는 2,1,0이 됩니다.',
      '0에서는 출력하지 않고 즉시 호출자로 돌아갑니다.',
      '돌아올 때는 1,2,5의 순서입니다. 각 호출에 보관된 bit에 1을 더한 2,1,2가 이어집니다.',
    ],
  },
  'practical-extra-c-20': {
    title: '행 포인터와 누적 변경',
    code: cProgram(`    int a[][2] = {{1,4},{2,6},{3,8}};
    int (*row)[2] = a + 1;
    row[0][1] += row[-1][0];
    ++row;
    row[0][0] *= row[-1][1];
    printf("%d %d", a[1][1], a[2][0]);`),
    answerText: '7 21',
    anchors: ["int (*row)","row[0][1] +=","++row","row[0][0] *=","printf("],
    trace: [
      'row는 두 정수로 된 두 번째 행을 가리킵니다.',
      '바로 전 행의 첫 값 1을 더해 6이 7로 바뀝니다.',
      '행 포인터가 세 번째 행으로 한 행 이동합니다.',
      '이제 전 행의 둘째 값은 7이므로 현재 행의 3은 21이 됩니다.',
      '변경된 두 칸을 행 순서대로 읽습니다.',
    ],
  },
  'practical-extra-java-10': {
    title: '생성자와 재정의 메서드',
    code: javaProgram(`        new Child();`, `    static class Base {
        Base() { show(); }
        void show() { System.out.print(9); }
    }
    static class Child extends Base {
        int value = 7;
        void show() { System.out.print(value); }
        Child() { show(); }
    }`),
    answerText: '07',
    anchors: ["new Child","Base()","int value =","Child() {"],
    trace: [
      '객체 공간을 확보한 직후 정수 필드의 기본값은 0입니다.',
      '상위 생성자가 재정의된 show를 호출합니다. 아직 초기화식이 실행되지 않아 0을 출력합니다.',
      '상위 생성자가 끝나면 필드 초기화식으로 value가 7이 됩니다.',
      '하위 생성자 본문에서 show를 다시 호출해 앞선 0 뒤에 7을 붙입니다.',
    ],
  },
  'practical-extra-java-15': {
    title: '예외 전파와 정리 순서',
    code: javaProgram(`        try { work(); }
        catch (IllegalStateException e) { System.out.print("C"); }
        System.out.print("D");`, `    static void work() {
        try { throw new IllegalStateException(); }
        finally { System.out.print("F"); }
    }`),
    answerText: 'FCD',
    anchors: ["try { work","try { throw","finally","catch (","print(\"D\")"],
    trace: [
      'main이 work를 호출합니다.',
      '예외를 던지므로 정상 반환 경로를 벗어납니다.',
      '호출자로 전파하기 전에 finally가 먼저 F를 출력합니다.',
      '호출자의 catch가 예외를 받아 C를 출력합니다.',
      '예외 처리가 끝났으므로 마지막 D까지 실행됩니다.',
    ],
  },
  'practical-extra-java-20': {
    title: '재귀와 배열 공유',
    code: javaProgram(`        int[] a = {1};
        int r = sum(a, 2);
        System.out.print(r + " " + a[0]);`, `    static int sum(int[] a, int n) {
        if (n == 0) return a[0];
        int before = a[0];
        a[0] += n;
        return before + sum(a, n - 1);
    }`),
    answerText: '8 4',
    anchors: ["int[] a =","int before","a[0] +=","if (n == 0)","return before","System.out.print"],
    trace: [
      '배열 한 개를 모든 호출이 공유합니다.',
      'n=2 호출에서 before에는 1이 저장됩니다.',
      '첫 호출에서 1+2=3, 다음 호출에서 before=3을 보관하고 3+1=4로 변경합니다.',
      'n=0은 배열에 남은 4를 반환합니다.',
      'n=1은 3+4=7, n=2는 1+7=8을 반환합니다.',
      '반환값과 공유 배열의 최종값을 차례로 출력합니다.',
    ],
  },
  'practical-extra-python-10': {
    title: '중첩 목록의 재할당',
    code: `a = [[1], [2]]
b = a[:]
b[0] = [9]
b[1].append(3)
print(a[0][0], len(a[1]), b[0][0])`,
    answerText: '1 2 9',
    anchors: ["b =","b[0] =","append","print("],
    trace: [
      '바깥 목록만 복사하므로 처음에는 두 내부 목록을 공유합니다.',
      'b의 첫 칸을 새 목록으로 교체해 a의 첫 칸에는 1이 그대로 남습니다.',
      '둘째 내부 목록은 여전히 공유하므로 a에서도 [2,3]을 봅니다.',
      'a의 첫 값 1, 둘째 목록 길이 2, b의 첫 값 9를 출력합니다.',
    ],
  },
  'practical-extra-python-15': {
    title: '문자열 토큰별 누적',
    code: `score = {}
for item in 'A:2 B:4 A:5'.split():
    key, value = item.split(':')
    score[key] = score.get(key, 0) + int(value)
print(len(score), score['A'] - score['B'])`,
    answerText: '2 3',
    anchors: ["for item","key, value","score[key]","print("],
    trace: [
      '공백으로 나눈 세 항목을 A:2, B:4, A:5 순으로 읽습니다.',
      '콜론 양쪽에서 키와 숫자 문자열을 얻습니다.',
      '처음 본 키는 0부터 누적합니다. A는 2+5=7, B는 4입니다.',
      '서로 다른 키 수 2와 누적값 차이 7−4=3을 출력합니다.',
    ],
  },
  'practical-extra-python-20': {
    title: '인스턴스 속성 삭제',
    code: `class Meter:
    value = 3

m = Meter()
m.value += 2
Meter.value *= 4
print(m.value, end=' ')
del m.value
print(m.value)`,
    answerText: '5 12',
    anchors: ["m.value +=","Meter.value","print(m.value,","del m.value","print(m.value)"],
    trace: [
      '클래스의 3을 읽고 인스턴스 속성으로 5를 저장합니다.',
      '클래스 속성은 3×4=12로 바뀝니다.',
      '인스턴스 속성이 우선이므로 먼저 5를 출력합니다.',
      '인스턴스에 저장된 속성만 제거합니다.',
      '다시 조회하면 클래스의 값 12가 나옵니다.',
    ],
  },
  'practical-extra-sql-5': {
    title: '중복 및 결측 집계',
    tables: [{ name: 'LOG', columns: ['id', 'dept'], rows: [[1,'A'], [2,'A'], [3,null], [4,'B']] }],
    code: 'SELECT COUNT(*) - COUNT(DISTINCT dept) AS result FROM LOG;',
    answerText: '2',
    steps: ['LOG에는 네 행이 있으므로 COUNT(*)는 4입니다.', 'DISTINCT dept의 집계는 중복 A와 NULL을 제외해 A,B 두 값을 셉니다.', '두 집계의 차이 4−2=2가 반환됩니다.'],
  },
  'practical-extra-sql-10': {
    title: '대여 이력이 없는 책',
    tables: [{ name: 'BOOK', columns: ['id'], rows: [[1],[2],[3],[4]] }, { name: 'LOAN', columns: ['book_id'], rows: [[1],[1],[3]] }],
    code: 'SELECT COUNT(*) AS result FROM BOOK B\nWHERE NOT EXISTS (SELECT 1 FROM LOAN L WHERE L.book_id = B.id);',
    answerText: '2',
    steps: ['BOOK의 각 id에 대응하는 대여 행을 찾아봅니다.', '1과 3에는 대여 내역이 하나 이상 있습니다. 같은 책이 여러 번 대여되어도 존재 여부는 같습니다.', 'NOT EXISTS가 참인 책은 2와 4이므로 두 행을 셉니다.'],
  },
  'practical-extra-sql-15': {
    title: '집계 뷰에 남은 팀의 총점',
    tables: [{ name: 'PLAY', columns: ['team','score'], rows: [['A',3],['A',4],['B',8],['C',5],['C',null]] }],
    code: 'CREATE VIEW FINAL AS\nSELECT team, SUM(score) AS pts FROM PLAY GROUP BY team HAVING COUNT(score) = 1;\nSELECT SUM(pts) AS result FROM FINAL;',
    answerText: '13',
    steps: ['팀 A는 점수가 두 개이므로 HAVING 조건에서 제외됩니다.', 'B의 점수는 8 하나이고 C는 NULL을 제외하면 5 하나이므로 두 팀이 뷰에 남습니다.', '뷰의 pts를 합한 8+5=13이 최종 조회 결과입니다.'],
  },
};

export function reviseRepeatedCode(question) {
  const replacement = replacements[question.id];
  if (!replacement) return question;
  return {
    ...question, ...replacement,
    id: `${question.id}-v6`, family: `${question.family}-alternative`,
    explanation: (replacement.trace ?? replacement.steps).join(' '),
  };
}
