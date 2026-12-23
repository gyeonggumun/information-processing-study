// 문제에 제시한 값에서 중간 과정과 답을 함께 계산한다. 각 단계의 첫 문자열은 주석을 붙일 코드 위치다.
function output(code, answer, explanation, ...steps) {
  return {
    code, answerText: String(answer), explanation,
    anchors: steps.map(([anchor]) => anchor), trace: steps.map(([, text]) => text),
  };
}

function c(body, definitions = '') {
  return `#include <stdio.h>

${definitions}int main(void) {
${body}
    return 0;
}`;
}

function java(body, definitions = '') {
  return `class Main {
${definitions}    public static void main(String[] args) {
${body}
    }
}`;
}

const generators = {
  'hex-mask'(i) {
    const x = [171, 79, 195, 254, 93][i], shift = i % 3 + 1;
    const high = x >> shift, low = x & 15;
    return output(c(`    unsigned int x = 0x${x.toString(16).toUpperCase()}u;
    printf("%X %u", x >> ${shift}, x & 0xFu);`),
      `${high.toString(16).toUpperCase()} ${low}`,
      '부호 없는 정수의 오른쪽 시프트는 2의 거듭제곱으로 나눈 몫이다. %X는 대문자 16진수로, %u는 부호 없는 10진수로 표시한다.',
      ['unsigned int x', `입력은 10진수로 ${x}, 2진수로 ${x.toString(2)}이다.`],
      ['printf', `오른쪽으로 ${shift}비트 이동한 값은 ${high}이므로 첫 출력은 ${high.toString(16).toUpperCase()}이다.`],
      ['printf', `0xF와 AND하면 하위 네 비트만 남아 두 번째 출력은 ${low}이다.`]);
  },
  'recursive-static'(i) {
    const n = [3, 4, 2, 3, 4][i], start = [1, 0, 4, 3, 2][i];
    let state = start;
    const steps = [];
    function visit(k) {
      const saved = state++;
      steps.push(['int save', `n=${k}에서 s++의 증가 전 값(${saved})을 save에 보관한다. 공유 변수 s의 새 값은 ${state}이다.`]);
      if (!k) return saved;
      const prev = visit(k - 1);
      state += k;
      steps.push(['return sub', `n=${k} 복귀 후 s=${state}, 반환값은 ${prev}+${saved}+${state}=${prev + saved + state}이다.`]);
      return prev + saved + state;
    }
    const first = visit(n), second = visit(1);
    return output(c(`    int a = f(${n});
    int b = f(1);
    printf("%d %d", a, b);`, `int f(int n) {
    static int s = ${start};
    int save = s++;
    if (!n) return save;
    int sub = f(n - 1);
    s += n;
    return sub + save + s;
}

`), `${first} ${second}`, 'save는 호출마다 생성하지만 s는 모든 호출과 두 번째 실행까지 공유한다. 후위 증가이므로 save에는 증가 전 값이 들어간다.',
      ['int a = f', `처음 s=${start}로 f(${n})을 시작한다.`], ...steps.slice(0, 2 * n + 1),
      ['int b = f', '이전 호출에서 남긴 s로 f(1)을 다시 실행한다.'], ...steps.slice(2 * n + 1),
      ['printf', `두 반환값을 순서대로 출력하면 ${first} ${second}이다.`]);
  },
  'pointer-swap'(i) {
    const [a, b, d] = [[2, 7, 1], [9, 3, 4], [4, 8, 2], [6, 5, 7], [1, 9, 3]][i];
    return output(c(`    int a[] = {${a}, ${b}, ${d}};
    int *p = a, *q = a + 1;
    shift(&p, q);
    *q += *p;
    printf("%d %d %d", a[0], a[1], *p);`, `void shift(int **pp, int *other) {
    **pp += *other;
    *pp = other + 1;
    **pp -= *other;
}

`), `${a+b} ${d} ${d-b}`, 'pp는 main의 포인터 p 자체를 가리킨다. **pp 대입은 배열 원소를 변경하고 *pp 대입은 이후 변경할 원소의 위치를 바꾼다.',
      ['shift(&p', `p는 a[0]=${a}, q는 a[1]=${b}를 가리킨다.`],
      ['**pp +=', `a[0]에 ${b}를 더해 ${a+b}이 된다.`],
      ['*pp = other', 'other가 가리키는 위치의 한 칸 뒤인 a[2]로 p를 옮긴다.'],
      ['**pp -=', `a[2]는 ${d}−${b}=${d-b}로 바뀐다.`],
      ['*q +=', `a[1]은 ${b}+(${d-b})=${d}이고 *p는 여전히 ${d-b}이다.`]);
  },
  'linked-insert'(i) {
    const data = [[1, 4, 6, 9], [5, 2, 8, 1], [3, 7, 2, 4], [6, 1, 9, 2], [2, 5, 7, 8]][i];
    const [a, b, x, d] = data;
    return output(c(`    Node d = {${d}, NULL}, c = {${x}, &d}, b = {${b}, &c}, a = {${a}, &b};
    Node *p = &a;
    Node *t = p->next;
    p->next = t->next;
    t->next = p->next->next;
    p->next->next = t;
    int total = 0;
    for (; p; p = p->next)
        total = total * 10 + p->v;
    printf("%d %d", total, b.next->v);`, `typedef struct Node {
    int v;
    struct Node *next;
} Node;

`), `${a}${x}${b}${d} ${d}`, '연결 변경은 노드의 값이 아니라 다음에 갈 주소를 바꾼다. t에 보관한 b를 목록에서 빼고 c 뒤에 다시 끼워 넣는 과정이다.',
      ['Node *t', '처음 a→b→c→d 순서이며 p는 a, t는 b를 가리킨다.'],
      ['p->next =', 'a의 다음을 c로 변경한다. t를 통해 b에 여전히 접근할 수 있다.'],
      ['t->next =', 'a에서 두 칸 뒤인 d를 b의 다음으로 지정한다.'],
      ['p->next->next =', 'c의 다음을 b로 바꿔 a→c→b→d가 된다.'],
      ['total = total', `누적값은 ${a} → ${a}${x} → ${a}${x}${b} → ${a}${x}${b}${d}이다. b의 다음 값은 ${d}이다.`]);
  },
  'char-shift'(i) {
    const word = ['aZ4p', 'cA9q', 'bE6r', 'fC2s'][i], k = i + 1;
    const result = [...word].map((ch, j) => j === 2 ? String((Number(ch) + k) % 10) : j === 1 ? ch : ch.toUpperCase()).join('');
    return output(c(`    char s[] = "${word}";
    for (char *p = s; *p; ++p) {
        if (*p >= 'a' && *p <= 'z') *p += 'A' - 'a';
        else if (*p >= '0' && *p <= '9')
            *p = '0' + (*p - '0' + ${k}) % 10;
    }
    printf("%s %s", s, s + 2);`), `${result} ${result.slice(2)}`, 'ASCII 환경에서 대소문자 간의 코드 차이를 더한다. 숫자는 문자 0의 코드를 빼고 계산한 다음 다시 더해 문자로 저장한다.',
      ['char s', `문자열 ${word}의 첫 칸에서 시작해 널 문자를 만날 때까지 이동한다.`],
      ['if (*p', `소문자인 첫 글자와 끝 글자가 각각 ${result[0]}, ${result[3]}로 바뀐다. 대문자는 유지한다.`],
      ["*p = '0'", `숫자 부분은 (${word[2]}+${k}) % 10 = ${result[2]}이다.`],
      ['printf', `전체는 ${result}, 인덱스 2부터 읽은 문자열은 ${result.slice(2)}이다.`]);
  },
  'static-field'(i) {
    const init = i + 1, add = [5, 2, 6, 7, 3][i];
    return output(java(`        Main x = new Main();
        Main y = new Main();
        x.value += ${add};
        count += x.value;
        System.out.print(y.value + " " + Main.count);`, `    static int count = ${init};
    int value = count++;
`), `${init+1} ${2*init+2+add}`, 'static 필드는 클래스에 한 개이고 value는 객체마다 따로 있다. static인 main에서는 인스턴스 필드를 읽을 때 어느 객체인지 지정해야 한다.',
      ['Main x', `x.value에 ${init}을 저장하고 count가 ${init+1}이 된다.`],
      ['Main y', `y.value는 ${init+1}, count는 ${init+2}가 된다.`],
      ['x.value +=', `x.value만 ${init+add}로 증가하고 y.value는 그대로다.`],
      ['count +=', `공유 count에 ${init+add}를 더하면 ${2*init+2+add}이다.`]);
  },
  'lambda-capture'(i) {
    const a = i + 2, b = [3, 5, 1, 4, 2][i], x = i % 3 + 1;
    const first = a*x + b, last = a + b;
    return output(java(`        int[] rate = {${a}};
        Op calc = v -> rate[0] * v + ${b};
        int first = calc.run(${x});
        rate[0] += ${b};
        System.out.print(first + " " + calc.run(2));`, `    interface Op { int run(int v); }
`), `${first} ${last*2+b}`, '람다는 rate 배열의 참조를 사용한다. 참조 변수 자체는 재대입하지 않지만 같은 배열 안의 원소 값은 바뀌므로 호출할 때마다 다시 읽는다.',
      ['Op calc', '람다를 변수에 담는 시점에는 곱셈을 수행하지 않는다.'],
      ['int first', `첫 호출은 ${a}×${x}+${b}=${first}이다.`],
      ['rate[0] +=', `배열의 첫 값만 ${last}로 바뀐다. 이미 저장한 first는 유지된다.`],
      ['System.out', `두 번째는 ${last}×2+${b}=${last*2+b}이다.`]);
  },
  'lambda-compose'(i) {
    const x = [5, 1, 4, 3][i], a = i + 2, b = [2, 3, 4, 2][i];
    return output(java(`        Op f = n -> n + ${a};
        Op g = n -> n * ${b};
        int p = apply(f, g, ${x});
        int q = apply(g, f, ${x});
        System.out.print(p + " " + q);`, `    interface Op { int run(int n); }
    static int apply(Op a, Op b, int x) {
        return b.run(a.run(x));
    }
`), `${(x+a)*b} ${x*b+a}`, '함수형 인터페이스도 매개변수로 전달할 수 있다. 바깥쪽 호출의 인수부터 계산하므로 a에 전달한 연산이 먼저, b가 나중에 실행된다.',
      ['Op f', `f는 ${a}를 더하고 g는 ${b}를 곱한다.`],
      ['int p', `f(${x})=${x+a}를 g로 보내면 ${(x+a)*b}이다.`],
      ['int q', `이번에는 g(${x})=${x*b}가 먼저다. 여기에 ${a}를 더해 ${x*b+a}가 된다.`]);
  },
  'mapped-pairs'(i) {
    const row = [[2, 7, 5, 4], [3, 1, 6, 8], [9, 4, 2, 1], [8, 5, 3, 7], [4, 6, 9, 2]][i];
    const delta = i + 1, values = row.map(x => x * 2 - delta);
    const chosen = values.filter((_, j) => row[j] % 2).reverse();
    return output(`data = [${row.join(', ')}]
items = list(map(lambda x: x * 2 - ${delta}, data))
out = [items[i] for i in range(len(data)) if data[i] % 2]
print(*out[::-1])`, chosen.join(' '), 'map은 각 원소에 함수를 적용한다. 컴프리헨션에서 조건을 검사하는 원본과 실제 선택하는 변환 결과를 구별한 뒤 슬라이스를 적용한다.',
      ['items =', `각 원소를 두 배 한 뒤 ${delta}를 빼면 [${values.join(', ')}]이다.`],
      ['out =', `원본이 홀수인 위치의 변환값만 남아 [${[...chosen].reverse().join(', ')}]이 된다.`],
      ['print', `역순으로 바꾼 후 *로 풀어 ${chosen.join(' ')} 순서로 출력한다.`]);
  },
  'tuple-unpack'(i) {
    const [a, b, d] = [[2, 8, 3], [5, 4, 9], [7, 2, 6], [4, 9, 1], [3, 8, 7]][i];
    return output(`a, b, c = ${a}, ${b}, ${d}
pair = (a, b)
a, b, c = b + c, a, b
index = {pair: a, (b, c): c}
print(len(index), index[pair], a)`, `1 ${b} ${b+d}`, '동시 대입은 오른쪽을 원래 값으로 먼저 평가한다. 딕셔너리에 같은 튜플 키를 두 번 쓰면 뒤의 값이 앞의 값을 덮어쓴다.',
      ['pair =', `pair는 (${a}, ${b})이며 변수 재대입의 영향을 받지 않는다.`],
      ['a, b, c = b', `동시 대입 결과는 a=${b+d}, b=${a}, c=${b}이다.`],
      ['index =', `두 키가 모두 (${a}, ${b})이므로 마지막 값 ${b} 하나만 남는다.`],
      ['print', `키 수 1, 저장값 ${b}, 현재 a 값 ${b+d}를 출력한다.`]);
  },
  'default-argument'(i) {
    const [a, b, d] = [[2, 9, 4], [4, 2, 3], [6, 1, 7], [3, 8, 5], [5, 7, 2]][i];
    return output(`def push(x, box=[]):
    box.append(x + len(box))
    return box

a = push(${a})
b = push(${b}, a[:])
c = push(${d})
a[0] += len(b)
print(*b, *c, a is c)`, `${a} ${b+1} ${a+2} ${d+1} True`, '기본 인자인 리스트는 함수 정의 시 한 번 만들어진다. 생략한 두 호출은 같은 리스트를 돌려주고 명시적으로 전달한 슬라이스는 별개다.',
      ['a = push', `기본 리스트에 ${a}+0을 넣어 a=[${a}]가 된다.`],
      ['b = push', `복사본에 ${b}+1을 넣어 b=[${a}, ${b+1}]이 된다. 원본 길이는 1이다.`],
      ['c = push', `기본 리스트에 ${d}+1을 넣는다. a와 c 모두 [${a}, ${d+1}]을 본다.`],
      ['a[0] +=', `길이 2를 더해 c의 첫 값도 ${a+2}가 된다. b는 독립적이며 a is c는 True다.`]);
  },
  'nested-slice'(i) {
    const a = i + 2, b = [5, 3, 7, 1][i], d = i + 3;
    return output(`x = [[${a}], [${b}]]
y = x[::-1]
y[0].append(${d})
y[1] = [sum(y[0])]
print(x[0][0], len(x[1]), y[1][0])`, `${a} 2 ${b+d}`, '슬라이싱은 바깥 리스트만 새로 만든다. 내부 행을 변경할 때는 양쪽에서 결과가 보이지만 한쪽의 행을 새 리스트로 교체하면 연결이 끊긴다.',
      ['y =', `역순으로 복사해 y[0]은 x[1], y[1]은 x[0]과 같은 행이다.`],
      ['y[0].append', `x[1]도 [${b}, ${d}]가 되어 길이는 2다.`],
      ['y[1] =', `합계 ${b+d}를 새 행에 넣는다. 원래 x[0]은 [${a}] 그대로다.`]);
  },
  'matrix-share'(i) {
    const x = [4, 1, 5, 2][i], y = i + 2;
    return output(`m = [[${x}, 1]] * 3
m[1] = m[0][:]
for i in range(3):
    m[i][0] += i
    m[i][1] += m[0][0] * ${y}
print(*m[1], *m[2])`, `${x+1} ${1+x*y} ${x+2} ${1+(2*x+2)*y}`, '리스트를 곱하면 같은 행의 참조가 반복된다. 복사한 가운데 행만 독립적이며 마지막 반복에서 첫 행의 값도 바뀐다.',
      ['m[1] =', '0행과 2행은 하나의 행을 공유하고 1행만 복사본이다.'],
      ['m[i][1]', `i=0에서 공유 행은 [${x}, ${1+x*y}]이다.`],
      ['m[i][1]', `i=1에서 독립 행은 [${x+1}, ${1+x*y}]이다. 곱셈 기준은 0행이다.`],
      ['m[i][1]', `i=2에서 공유 행의 첫 값은 ${x+2}이다. 0행도 함께 바뀌므로 두 번째 값은 ${1+x*y}+${x+2}×${y}=${1+(2*x+2)*y}이다.`]);
  },
  'left-count'(i) {
    const [first, second, last] = [[12, 20, 10], [30, 4, 4], [8, 7, 14], [11, 5, 15], [4, 13, 8]][i];
    const lower = [10, 5, 8, 4, 6][i];
    const a = [first, second].filter(x => x >= lower).length;
    const b = Number(last >= lower);
    const rows = Math.max(a, 1) + Math.max(b, 1) + 2;
    return {
      tables: [
        { name: 'Dept', columns: ['id'], rows: [[1], [2], [3], [4]] },
        { name: 'Sale', columns: ['dept', 'amount'], rows: [[1, first], [2, last], [1, second], [3, null], [5, 99]] },
      ],
      code: `SELECT COUNT(*) AS n, COUNT(S.amount) AS paid
FROM Dept D LEFT JOIN Sale S
  ON D.id = S.dept AND S.amount >= ${lower};`,
      answerText: `${rows} ${a+b}`,
      explanation: 'ON에서 금액을 제한하면 매칭이 없는 왼쪽 부서도 한 행씩 남는다. COUNT(*)에는 이 행을 포함하지만 COUNT(S.amount)에서는 NULL을 제외한다.',
      steps: [
        `금액 ${lower} 이상인 일치 행은 1번 부서 ${a}개, 2번 부서 ${b}개다. 5번은 왼쪽에 없다.`,
        '3번은 금액이 NULL이고 4번은 매출이 없다. 일치 건수가 0인 부서는 오른쪽이 NULL인 행 하나로 남는다.',
        `전체 행은 ${Math.max(a, 1)}+${Math.max(b, 1)}+1+1=${rows}개이고 금액이 있는 행은 ${a+b}개다.`,
      ],
    };
  },
  'view-filter'(i) {
    const [x, y, z] = [[4, 8, 6], [10, 7, 3], [6, 9, 8], [3, 5, 7], [7, 6, 8]][i];
    const limit = [5, 8, 7, 4, 6][i];
    const totals = [x+y, 2*z];
    const kept = totals.filter(sum => sum >= 2*limit);
    const sum = kept.reduce((a,b) => a+b, 0);
    return {
      tables: [{ name: 'Mark', columns: ['team', 'pts'], rows: [['A',x], ['B',z], ['C',20], ['A',y], ['B',z], ['C',null]] }],
      code: `CREATE VIEW Result AS
SELECT team, SUM(pts) AS total
FROM Mark
GROUP BY team
HAVING COUNT(pts) >= 2;

SELECT SUM(total) AS answer
FROM Result
WHERE total >= ${2*limit};`,
      answerText: String(sum),
      explanation: '먼저 뷰의 HAVING으로 유효한 점수가 두 개 이상인 팀을 확정한다. 바깥 WHERE는 원래 점수가 아닌 뷰의 팀별 합계에 적용한다.',
      steps: [
        'C는 두 행 중 한 행이 NULL이라 COUNT(pts)=1이다. 따라서 뷰에 들어가지 않는다.',
        `남은 뷰는 A의 합계 ${x+y}, B의 합계 ${2*z} 두 행이다.`,
        `${2*limit} 이상인 합계만 더하면 ${kept.join(' + ')} = ${sum}이다.`,
      ],
    };
  },
  'null-rank'(i) {
    const [a,b,c] = [[10, 3, 6], [4, 2, 1], [7, 8, 3], [9, 5, 2]][i];
    const values = [a,b,null,a,null,c];
    const distinct = new Set([a,b,c,0]);
    return {
      tables: [{ name: 'Score', columns: ['v'], rows: values.map(v => [v]) }],
      code: `SELECT COUNT(DISTINCT COALESCE(v, 0)) AS kinds,
       SUM(CASE WHEN v IS NULL THEN ${i+1} ELSE v END) AS total
FROM Score;`,
      answerText: `${distinct.size} ${2*a+b+c+2*(i+1)}`,
      explanation: '두 집계식은 같은 원본 열을 따로 읽는다. 첫 식이 NULL을 0으로 바꿔도 두 번째 식에서 참조할 원본의 NULL은 그대로다.',
      steps: [
        `첫 식의 서로 다른 값은 ${[...distinct].join(', ')}이며 총 ${distinct.size}개다.`,
        `둘째 식에서 NULL을 대신하는 값은 ${i+1}이다. 두 곳에 이 값을 넣고 중복 점수도 모두 더한다.`,
        `${values.map(x => x ?? i+1).join(' + ')} = ${2*a+b+c+2*(i+1)}이다.`,
      ],
    };
  },
};

export function createPracticeCode(family, index) {
  return generators[family](index);
}
