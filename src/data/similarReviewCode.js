import { cProgram, javaProgram } from './additionalQuestionFactory.js';

// 빈칸형도 정답을 채운 전체 코드를 보관해 실제 컴파일 결과와 해설을 대조한다.
const blanks = {
  '2025-3-q8': ['implements', 'PrintJob이 Job의 규약을 구현하도록 빈칸에 들어갈 예약어를 쓰시오.'],
  '2024-1-q10': ['super', '출력이 7 4가 되도록 부모 생성자를 호출하는 예약어를 쓰시오.'],
  '2023-3-q14': ['split', '출력이 73 10이 되도록 빈칸에 들어갈 문자열 메서드 이름을 쓰시오.'],
  '2023-2-q18': ['a[j] < a[m]', '오름차순 선택 정렬의 두 회전을 수행하도록 빈칸에 a[j]와 a[m]을 비교하는 조건식을 쓰시오.'],
};

export const reviewCode = [
  ['2026-2-q9', '중', 'C', '9 4',
    cProgram(`    int a = 3, b = 4;
    edit(b, &a);
    printf("%d %d", a, b);`, `void edit(int x, int *p) {
    x += 2;
    *p += x;
}`),
    ["x는 4를 복사했으므로 6이 되지만 main의 b는 그대로입니다.","p는 a의 주소이므로 원래 값 3에 6을 더해 9가 됩니다.","주소를 넘긴 a만 바뀌어 9와 4를 차례로 출력합니다."],
    ["x += 2;","*p += x;","printf(\"%d %d\", a, b);"]],
  ['2026-1-q1', '중', 'C', '5.5',
    cProgram(`    int a[] = {9, 2, 8, 5, 7};
    printf("%.1f", mean(a + 1, 4));`, `double mean(int *p, int n) {
    int s = 0;
    for (int i = 0; i < n; i++) s += p[i];
    return (double)s / n;
}`),
    ["p[0]부터 p[3]까지 합산해 2+8+5+7=22가 됩니다.","나누기 전에 실수형으로 바뀌므로 22/4의 소수부가 유지됩니다.","첫 원소 9를 건너뛰고 네 수의 평균 5.5를 소수 한 자리로 표시합니다."],
    ["for (int i = 0; i < n; i++) s += p[i];","return (double)s / n;","printf(\"%.1f\", mean(a + 1, 4));"]],
  ['2025-3-q5', '중', 'C', 'B 11',
    cProgram(`    Item a[] = {{2,"CAB"}, {5,"BUG"}, {6,"KEY"}};
    Item *p = a + 1;
    p->n += p[1].n;
    printf("%c %d", *p->s, p->n);`, `typedef struct { int n; const char *s; } Item;`),
    ["p는 인덱스 1의 구조체를 가리킵니다. n은 5이고 문자열은 BUG입니다.","p[1]은 a[2]이므로 현재 구조체의 n은 5+6=11입니다.","화살표 연산을 먼저 적용하여 문자열의 첫 글자 B와 갱신된 11을 출력합니다."],
    ["Item *p = a + 1;","p->n += p[1].n;","printf(\"%c %d\", *p->s, p->n);"]],
  ['2025-3-q6', '하', 'C', 'NTE',
    cProgram(`    char s[] = "INTERNET";
    s[6] = 0;
    for (int i = 1; s[i]; i++)
        if (i <= 3) printf("%c", s[i]);`),
    ["인덱스 6에 널 문자를 놓아 유효한 문자열은 INTERN입니다.","조건에 맞는 위치는 1, 2, 3이므로 N, T, E가 차례대로 이어집니다."],
    ["s[6] = 0;","if (i <= 3) printf(\"%c\", s[i]);"]],
  ['2025-3-q7', '상', 'C', '13',
    cProgram(`    Node c = {8, NULL}, b = {3, &c}, a = {5, &b};
    Node *p = &a;
    p->next = p->next->next;
    int s = 0;
    while (p) { s += p->n; p = p->next; }
    printf("%d", s);`, `typedef struct Node { int n; struct Node *next; } Node;`),
    ["처음에는 a에서 b를 거쳐 c로 이동할 수 있습니다.","a의 다음을 b의 다음인 c로 바꾸어 b가 경로에서 빠집니다.","남은 두 노드의 값 5와 8만 더하면 13입니다."],
    ["Node *p = &a;","p->next = p->next->next;","while (p) { s += p->n; p = p->next; }"]],
  ['2025-3-q15', '중', 'C', '4 3 12',
    cProgram(`    int x = 3, y = 5;
    int t = x++ & y;
    y -= ++t;
    printf("%d %d %d", x, y, y << t);`),
    ["증가 전의 3과 5를 비트 AND하면 1입니다. 이후 x는 4입니다.","먼저 t가 2가 되고 y에서 2를 빼면 3입니다.","3의 이진 표현을 왼쪽으로 두 칸 옮기므로 마지막 값은 12입니다."],
    ["int t = x++ & y;","y -= ++t;","printf(\"%d %d %d\", x, y, y << t);"]],
  ['2025-2-q12', '상', 'C', '4 7 9',
    cProgram(`    int q[3], f = 0, r = 0;
    q[r++] = 2; q[r++] = 4;
    f = (f + 1) % 3;
    q[r] = 7; r = (r + 1) % 3;
    q[r] = 9;
    for (int i = 0; i < 3; i++)
        printf("%d ", q[(f + i) % 3]);`),
    ["인덱스 0과 1에 각각 2와 4를 넣고 r은 2가 됩니다.","맨 앞의 2를 제거한 뒤 다음 삭제 위치는 1입니다.","2번 칸에 7을 넣고 나머지 연산으로 r이 0에 돌아옵니다.","0번 칸을 9로 덮어써 배열은 [9, 4, 7]이 됩니다.","f=1에서 시작합니다. (f+i)%3이 1, 2, 0 순서가 되므로 출력은 4 7 9입니다."],
    ["q[r++] = 2; q[r++] = 4;","f = (f + 1) % 3;","q[r] = 7; r = (r + 1) % 3;","q[r] = 9;","printf(\"%d \", q[(f + i) % 3]);"]],
  ['2025-2-q14', '상', 'C', '3 7 10',
    cProgram(`    int n = 4;
    Box a = {3, &n}, b = a;
    b.k += *a.p;
    *b.p += b.k - 1;
    printf("%d %d %d", a.k, b.k, *a.p);`, `typedef struct { int k; int *p; } Box;`),
    ["구조체를 복사하므로 k는 따로 있지만 두 포인터가 n을 가리킵니다.","b의 k만 3+4=7이 되고 a의 k는 3입니다.","공유하는 n에 7−1을 더해 10이 됩니다. a.p로도 같은 값을 읽습니다."],
    ["Box a = {3, &n}, b = a;","b.k += *a.p;","*b.p += b.k - 1;"]],
  ['2025-2-q18', '상', 'C', '314',
    cProgram(`    N a = {1, NULL}, b = {3, &a}, c = {4, &b};
    N *head = &c, *t = head->next;
    t->next->next = head;
    head->next = NULL;
    for (; t; t = t->next) printf("%d", t->v);`, `typedef struct N { int v; struct N *next; } N;`),
    ["처음 연결은 c→b→a입니다. t는 중간에 있는 b를 가리킵니다.","b의 다음인 a의 뒤에 기존 첫 노드 c를 연결합니다.","c에서 연결을 끊은 후 b부터 시작하여 b, a, c의 값 314를 출력합니다."],
    ["N *head = &c, *t = head->next;","t->next->next = head;","for (; t; t = t->next) printf(\"%d\", t->v);"]],
  ['2025-1-q10', '중', 'C', 'EDCBA',
    cProgram(`    char s[] = "ABCDE";
    for (int i = 0; i < 2; i++) {
        char t = s[i];
        s[i] = s[4-i];
        s[4-i] = t;
    }
    printf("%s", s);`),
    ["양쪽 끝에서 시작해 가운데로 이동하며 i와 4−i를 짝짓습니다. 이번 회전의 왼쪽 값은 t에 보존합니다.","첫 교환은 EBCDA, 다음 교환은 EDCBA입니다. 가운데 C는 유지됩니다."],
    ["s[i] = s[4-i];","s[4-i] = t;"]],
  ['2025-1-q11', '상', 'C', '8 5',
    cProgram(`    int m[][2] = {{1,2},{3,4},{5,6}};
    int (*p)[2] = m + 1;
    p[0][0] += p[1][0];
    p[-1][1] = p[0][0] - 3;
    printf("%d %d", m[1][0], m[0][1]);`),
    ["p는 정수 두 개를 가진 행 단위로 이동하므로 둘째 행을 가리킵니다.","둘째 행의 3에 셋째 행의 5를 더해 8로 바꿉니다.","p의 한 행 앞은 첫 행입니다. 그 행의 둘째 칸이 8−3=5입니다."],
    ["int (*p)[2] = m + 1;","p[0][0] += p[1][0];","p[-1][1] = p[0][0] - 3;"]],
  ['2025-1-q18', '중', 'C', '17',
    cProgram(`    int st[5], top = 0;
    st[top++] = 6; st[top++] = 2;
    int b = st[--top];
    int a = st[--top];
    st[top++] = a * b;
    st[top++] = 5;
    printf("%d", st[0] + st[1]);`),
    ["아래부터 6과 2를 저장합니다. top은 다음 빈 칸 2입니다.","맨 위 2를 b로, 그 아래 6을 a로 꺼내면 top은 0입니다.","6과 2의 곱 12를 넣고 5를 추가했으므로 두 칸의 합은 17입니다."],
    ["st[top++] = 6; st[top++] = 2;","int a = st[--top];","printf(\"%d\", st[0] + st[1]);"]],
  ['2025-1-q19', '중', 'C', '10',
    cProgram(`    Row a[] = {{3,4}, {4,9}, {7,6}};
    int sum = 0;
    for (int i = 0; i < 3; i++)
        if ((a[i].flags & 3u) == 3u) sum += a[i].score;
    printf("%d", sum);`, `typedef struct { unsigned int flags; int score; } Row;`),
    ["하위 두 비트가 모두 1인 값은 3과 7입니다. 4의 하위 두 비트는 00입니다.","첫 행의 점수 4와 마지막 행의 점수 6을 더해 10을 얻습니다."],
    ["if ((a[i].flags & 3u) == 3u) sum += a[i].score;","printf(\"%d\", sum);"]],
  ['2024-3-q7', '중', 'C', '3 8 9',
    cProgram(`    int a = next(1);
    int b = next(2);
    printf("%d %d %d", a, b, next(-7));`, `int next(int x) {
    static int n = 1;
    n = n * 2 + x;
    return n;
}`),
    ["static 지역 변수 n은 1로 한 번만 초기화되고 함수가 끝난 뒤에도 값이 유지됩니다.","호출마다 직전 n을 두 배로 만든 뒤 인자를 더합니다. 1×2+1=3, 3×2+2=8, 8×2−7=9입니다.","a와 b는 앞선 반환값을 복사해 두었으므로 그대로 3과 8입니다."],
    ["static int n = 1;","n = n * 2 + x;","printf(\"%d %d %d\", a, b, next(-7));"]],
  ['2024-3-q12', '상', 'C', '9 2',
    cProgram(`    N c = {7, NULL}, b = {2, &c}, a = {4, &b};
    N *p = a.link;
    p->link->v += p->v;
    a.link = p->link;
    printf("%d %d", a.link->v, p->v);`, `typedef struct N { int v; struct N *link; } N;`),
    ["포인터 p는 a의 다음 노드 b를 가리킵니다.","c의 값에 b의 값 2를 더하므로 c의 값은 9가 됩니다.","a의 다음을 c로 바꿔도 지역 변수 p는 여전히 b를 가리킵니다."],
    ["N *p = a.link;","p->link->v += p->v;","a.link = p->link;"]],
  ['2024-3-q16', '상', 'C', '5 11',
    cProgram(`    int x[] = {3,6}, y[] = {5,7};
    int *r[] = {x,y};
    update(r);
    printf("%d %d", r[0][0], x[1]);`, `void update(int **a) {
    int *t = a[0];
    a[0] = a[1];
    a[1] = t;
    a[1][1] += a[0][0];
}`),
    ["바깥 배열에서 두 행의 시작 주소만 교환합니다. 정수 배열 자체는 옮기지 않습니다.","교환 후 a[1]은 x이고 a[0]은 y입니다. x[1]은 6+5=11입니다.","첫 행은 이제 y이므로 5를 읽고 바뀐 x의 두 번째 값 11을 출력합니다."],
    ["a[1] = t;","a[1][1] += a[0][0];","printf(\"%d %d\", r[0][0], x[1]);"]],
  ['2024-2-q13', '중', 'C', '8 3',
    cProgram(`    int a[3][3] = {{1,2,3},{4,5,6},{7,8,9}};
    int (*p)[3] = a;
    p += 2;
    printf("%d %d", *(*p + 1), p[-2][2]);`),
    ["p는 세 정수가 모인 첫 행의 주소입니다.","두 행을 건너뛰었으므로 현재 행은 7, 8, 9입니다.","현재 행 두 번째 값은 8이고 두 행 앞의 마지막 값은 3입니다."],
    ["int (*p)[3] = a;","p += 2;","printf(\"%d %d\", *(*p + 1), p[-2][2]);"]],
  ['2024-2-q15', '중', 'C', '3 AMP',
    cProgram(`    char s[] = "EXAMPLE";
    char *p = s + 2;
    p[3] = '\\0';
    printf("%d %s", (int)strlen(p), p);`),
    ["p는 원본에서 인덱스 2인 A의 위치를 가리킵니다.","원본의 5번 칸 L이 널 문자로 바뀌어 p에서 보이는 문자열은 AMP입니다.","strlen은 마지막 널 문자를 길이에 넣지 않으므로 3과 AMP를 출력합니다."],
    ["char *p = s + 2;","p[3] = '\\0';","printf(\"%d %s\", (int)strlen(p), p);"]],
  ['2024-2-q18', '중', 'C', '8 6',
    cProgram(`    int x = 2, y = 6;
    change(x, y);
    switch (x) {
        case 2: x += y;
            break;
        default: y++;
    }
    printf("%d %d", x, y);`, `void change(int a, int b) {
    int t = a; a = b; b = t;
}`),
    ["복사된 두 매개변수의 값을 교환하므로 호출자의 x와 y는 유지됩니다.","원래 x가 2이므로 해당 분기에서 2와 6을 더해 8로 변경합니다.","break로 switch를 벗어나 y는 처음 값 6을 유지합니다."],
    ["int t = a; a = b; b = t;","case 2: x += y;","printf(\"%d %d\", x, y);"]],
  ['2024-2-q19', '중', 'C', '7 12',
    cProgram(`    struct Pair p[] = {{2,7},{4,5}};
    struct Pair *q = p;
    q[1].a += q->b - 4;
    q->b += (++q[1].b) - 1;
    printf("%d %d", p[1].a, p[0].b);`, `struct Pair { int a; int b; };`),
    ["둘째 구조체의 a에 첫 구조체의 b에서 4를 뺀 값을 더해 7이 됩니다.","둘째 b는 6이 됩니다. 첫째 b에는 5가 더해져 12가 됩니다."],
    ["q[1].a += q->b - 4;","q->b += (++q[1].b) - 1;"]],
  ['2024-1-q2', '중', 'C', '2 5 1',
    cProgram(`    int x = 2, y = 4;
    int r = (x > 3 && ++x) || y++ == 4;
    printf("%d %d %d", x, y, r);`),
    ["x가 3보다 크지 않아 AND의 오른쪽 ++x는 건너뜁니다. OR의 오른쪽은 평가합니다.","후위 증가 전 y가 4라서 비교는 참입니다. 저장된 y는 5이고 논리 결과 r은 1입니다."],
    ["int r = (x > 3 && ++x) || y++ == 4;","printf(\"%d %d %d\", x, y, r);"]],
  ['2024-1-q11', '중', 'C', '130 90',
    cProgram(`    Account a = {100}, b = {120};
    transfer(&b, &a, 30);
    printf("%d %d", a.balance, b.balance);`, `typedef struct { int balance; } Account;
void transfer(Account *p, Account *q, int n) {
    p->balance -= n;
    q->balance += n;
}`),
    ["첫 인자가 b의 주소이므로 b의 잔액이 120에서 90으로 줄어듭니다.","둘째 인자는 a입니다. a의 잔액은 100에서 130으로 증가합니다."],
    ["p->balance -= n;","q->balance += n;"]],
  ['2024-1-q19', '중', 'C', 'Ba8!',
    cProgram(`    char s[] = "Az7!";
    for (int i = 0; s[i]; i++) {
        char x = s[i];
        if (x >= 'A' && x <= 'Z') s[i] = 'A' + (x-'A'+1)%26;
        else if (x >= 'a' && x <= 'z') s[i] = 'a' + (x-'a'+1)%26;
        else if (x >= '0' && x <= '8') s[i]++;
    }
    printf("%s", s);`),
    ["대문자는 A를 기준으로 한 칸 이동하여 첫 글자가 B가 됩니다.","z의 위치 25에 1을 더하고 26으로 나눈 나머지는 0입니다. 따라서 a가 됩니다.","문자 7은 8로 바뀌며 느낌표는 어느 조건에도 걸리지 않습니다."],
    ["if (x >= 'A' && x <= 'Z') s[i] = 'A' + (x-'A'+1)%26;","else if (x >= 'a' && x <= 'z') s[i] = 'a' + (x-'a'+1)%26;","else if (x >= '0' && x <= '8') s[i]++;"]],
  ['2023-3-q4', '중', 'C', '3',
    cProgram(`    int count = 0;
    for (int i = 8; i <= 17; i++)
        count += test(i);
    printf("%d", count);`, `int test(int n) {
    for (int i = 2; i * i <= n; i++)
        if (n % i == 0) return 0;
    return n > 1;
}`),
    ["2 이상의 약수를 제곱근까지 찾습니다. 발견하면 0을 바로 반환합니다.","범위 안에서 1을 반환하는 수는 11, 13, 17뿐입니다. 9와 15는 3의 배수입니다."],
    ["if (n % i == 0) return 0;","count += test(i);"]],
  ['2023-2-q1', '하', 'C', '10',
    cProgram(`    int a[] = {2, 0, 4, 1, 3};
    int x = 0, s = 0;
    for (int i = 0; i < 4; i++) {
        x = a[x];
        s += x;
    }
    printf("%d", s);`),
    ["직전 값이 다음 인덱스입니다. 0에서 출발해 2, 4, 3, 1을 거칩니다.","매 회전 새로 읽은 값들을 합산하면 2+4+3+1=10입니다."],
    ["x = a[x];","s += x;"]],
  ['2023-2-q5', '중', 'C', '12',
    cProgram(`    int a[] = {1, 2, 0}, sum = 0;
    for (int i = 0; i < 3; i++) {
        switch (a[i]) {
            case 0: sum += 2; break;
            case 1: sum += 4;
            case 2: sum += 3; break;
        }
    }
    printf("%d", sum);`),
    ["첫 원소 1에서는 4를 더합니다. break가 없어 case 2로 이어집니다.","첫 회전에서는 3을 더해 합이 7이 됩니다. 다음 원소 2는 이 분기로 바로 들어와 3만 더하므로 합은 10입니다.","마지막 원소 0에서는 2를 더해 합이 12가 됩니다. break로 switch를 빠져나옵니다."],
    ["case 1: sum += 4;","case 2: sum += 3; break;","case 0: sum += 2; break;"]],
  ['2023-2-q7', '중', 'C', '6',
    cProgram(`    int c = 0;
    for (int i = 1; i <= 4; i++)
        for (int j = 1; j <= i; j++) {
            if ((i + j) % 2) continue;
            c++;
        }
    printf("%d", c);`),
    ["합이 홀수이면 다음 반복으로 넘어가므로 i와 j의 홀짝이 같은 경우만 셉니다.","i가 1, 2, 3, 4일 때 각각 1, 1, 2, 2회 증가하여 합계는 6입니다."],
    ["if ((i + j) % 2) continue;","c++;"]],
  ['2023-2-q9', '중', 'C', '20 40',
    cProgram(`    int q[5] = {10,20,30}, front = 0, rear = 3;
    front++;
    int a = q[front++];
    q[rear++] = a * 2;
    printf("%d %d", a, q[rear-1]);`),
    ["첫 값 10을 제거합니다. 다음에 꺼낼 값은 인덱스 1의 20입니다.","20을 꺼낸 후 3번 칸에 40을 추가합니다. 현재 큐에는 30과 40이 있습니다.","rear는 다음 삽입 위치이므로 마지막 삽입값은 그 한 칸 앞의 40입니다."],
    ["front++;","q[rear++] = a * 2;","printf(\"%d %d\", a, q[rear-1]);"]],
  ['2023-2-q18', '중', 'C', '1 2 7 9 4',
    cProgram(`    int a[] = {9,4,7,1,2};
    for (int i = 0; i < 2; i++) {
        int m = i;
        for (int j = i+1; j < 5; j++)
            if (a[j] < a[m]) m = j;
        int t = a[m]; a[m] = a[i]; a[i] = t;
    }
    for (int i = 0; i < 5; i++) printf("%d ", a[i]);`),
    ["a[j]가 현재 최솟값 a[m]보다 작을 때만 m을 j로 바꾸므로 조건식은 a[j] < a[m]입니다.","첫 회전에서 9와 1을 바꾸면 [1, 4, 7, 9, 2]입니다. 둘째 회전에서 4와 2를 바꾸면 [1, 2, 7, 9, 4]가 되고 반복이 끝납니다."],
    ["if (a[j] < a[m]) m = j;","int t = a[m]; a[m] = a[i]; a[i] = t;"]],
  ['2023-1-q9', '하', 'C', '6 1',
    cProgram(`    unsigned int x = 0x35;
    unsigned int a = x >> 3;
    printf("%u %u", a, x & 3u);`),
    ["16진수 35는 10진수 53입니다. 오른쪽으로 3비트 이동한 몫은 6입니다.","하위 두 비트만 남기면 이진수 01이므로 두 번째 값은 1입니다."],
    ["unsigned int a = x >> 3;","printf(\"%u %u\", a, x & 3u);"]],
  ['2026-2-q2', '중', 'Java', '4 12',
    javaProgram(`        A a = new B();
        System.out.print(a.x + " " + a.read());`, `    static class A {
        int x = 4;
        int read() { return x; }
    }
    static class B extends A {
        int x = 8;
        int read() { return x + super.x; }
    }`),
    ["B의 x는 8이고 super.x는 4입니다. 두 값을 더해 12를 돌려줍니다.","필드는 선언 타입 A를 따라 4를 읽고 메서드는 실제 타입 B의 구현을 호출합니다."],
    ["int read() { return x + super.x; }","System.out.print(a.x + \" \" + a.read());"]],
  ['2026-2-q15', '상', 'Java', '2 9',
    javaProgram(`        B obj = new B();
        System.out.print(obj.get() + " " + obj.sum());`, `    static class A {
        private int n = 2;
        int get() { return n; }
    }
    static class B extends A {
        int n = 7;
        int sum() { return get() + n; }
    }`),
    ["부모의 메서드에서 직접 읽는 private 필드는 A의 n인 2입니다.","상속받은 get의 반환값 2에 자식이 선언한 값 7을 더해 9를 반환합니다."],
    ["int get() { return n; }","int sum() { return get() + n; }"]],
  ['2026-1-q17', '하', 'Java', '37A10',
    javaProgram(`        String s = 1 + 2 + "7";
        System.out.print(s + 'A' + (4 + 6));`),
    ["왼쪽 두 정수는 먼저 더해져 3이 되고 문자열 7이 연결되어 37이 됩니다.","이미 문자열이므로 A는 글자로 붙습니다. 괄호 안은 숫자 10이 되어 마지막에 연결됩니다."],
    ["String s = 1 + 2 + \"7\";","System.out.print(s + 'A' + (4 + 6));"]],
  ['2025-3-q8', '중', 'Java', 'S5',
    javaProgram(`        Job j = new PrintJob();
        j.run(3);`, `    interface Job { void run(int n); }
    static class PrintJob implements Job {
        public void run(int n) { System.out.print("S" + (n+2)); }
    }`),
    ["Job은 인터페이스이고 PrintJob은 클래스이므로 implements로 구현을 선언합니다. 메서드는 전달받은 값에 2를 더한 뒤 S와 연결합니다.","선언은 인터페이스형이지만 실제 객체는 PrintJob이므로 3을 넘겨 S5를 출력합니다."],
    ["public void run(int n) { System.out.print(\"S\" + (n+2)); }","j.run(3);"]],
  ['2025-3-q12', '중', 'Java', '20 7',
    javaProgram(`        Tile a = new Tile(4);
        Tile b = new Tile(2, 5);
        System.out.print(a.w*a.h + " " + (b.w+b.h));`, `    static class Tile {
        int w, h;
        Tile(int w) { this(w, w+1); }
        Tile(int w, int h) { this.w = w; this.h = h; }
    }`),
    ["new Tile(4)는 this(4, 5)로 두 인수 생성자를 호출하므로 a.w=4, a.h=5입니다.","b는 new Tile(2, 5)로 만듭니다. 출력식은 a의 두 필드를 곱하고 b의 두 필드를 더하므로 4×5=20과 2+5=7을 출력합니다."],
    ["Tile(int w) { this(w, w+1); }","System.out.print(a.w*a.h + \" \" + (b.w+b.h));"]],
  ['2025-2-q5', '상', 'Java', '9 3',
    javaProgram(`        Box a = new Box(), b = new Box();
        change(a, b);
        System.out.print(a.v + " " + b.v);`, `    static class Box { int v = 3; }
    static void change(Box x, Box y) {
        x.v *= 3;
        x = y;
        y = new Box();
        y.v++;
    }`),
    ["x는 첫 객체를 가리키므로 첫 객체의 v가 9로 바뀝니다.","지역 변수 x가 두 번째 객체를 가리키도록 바뀝니다. 호출자의 a는 그대로입니다.","마지막 증가는 새로 만든 세 번째 객체에만 적용됩니다. b의 값은 3입니다."],
    ["x.v *= 3;","x = y;","y.v++;"]],
  ['2025-2-q9', '중', 'Java', '11 14',
    javaProgram(`        F a = n -> n * 2 + 1;
        F b = n -> n + 6;
        System.out.print(twice(a, 2) + " " + twice(b, 2));`, `    interface F { int eval(int n); }
    static int twice(F f, int n) {
        return f.eval(f.eval(n));
    }`),
    ["안쪽 호출의 반환값을 다시 같은 함수에 전달합니다. n을 두 번 더하는 연산은 아닙니다.","첫 함수는 2→5→11로, 둘째는 2→8→14로 바뀝니다."],
    ["return f.eval(f.eval(n));","System.out.print(twice(a, 2) + \" \" + twice(b, 2));"]],
  ['2025-2-q10', '중', 'Java', 'AC',
    javaProgram(`        Base x = new Child();
        System.out.print(x.tag() + x.name());`, `    static class Base {
        static String tag() { return "A"; }
        String name() { return "B"; }
    }
    static class Child extends Base {
        static String tag() { return "D"; }
        String name() { return "C"; }
    }`),
    ["x의 선언 타입은 Base이고 실제 객체는 Child입니다. 두 형식의 메서드 선택 기준이 다릅니다.","왼쪽 x.tag()는 정적 메서드라 선언 타입 Base에서 A를 얻습니다. 오른쪽 x.name()은 실제 객체 Child에서 C를 얻어 AC를 출력합니다."],
    ["Base x = new Child();","System.out.print(x.tag() + x.name());"]],
  ['2025-2-q15', '상', 'Java', '7 2 9',
    javaProgram(`        Box[] a = {new Box(3), new Box(2)};
        Box[] b = a.clone();
        b[0].v += 4;
        b[1] = new Box(9);
        System.out.print(a[0].v + " " + a[1].v + " " + b[1].v);`, `    static class Box { int v; Box(int v) { this.v = v; } }`),
    ["배열은 따로 생성되지만 각 칸에는 동일한 객체를 가리키는 참조가 복사됩니다.","첫 칸의 객체를 고쳐서 a에서도 3+4=7로 보입니다.","둘째 칸에는 새 참조를 넣었으므로 a의 값은 2이고 b의 값은 9입니다."],
    ["Box[] b = a.clone();","b[0].v += 4;","b[1] = new Box(9);"]],
  ['2025-1-q5', '중', 'Java', 'AFD',
    javaProgram(`        try {
            System.out.print("A");
            int[] a = {2};
            System.out.print(a[1]);
        } catch (IndexOutOfBoundsException e) {
            System.out.print("F");
        } finally {
            System.out.print("D");
        }`),
    ["먼저 A를 출력합니다. 배열의 유효 인덱스는 0뿐입니다. 인수를 계산하다 예외가 발생해 숫자는 출력되지 않습니다.","ArrayIndexOutOfBoundsException은 IndexOutOfBoundsException의 하위 타입이므로 catch에서 F를 출력합니다.","예외가 처리된 뒤에도 finally를 실행해 D를 덧붙입니다."],
    ["System.out.print(a[1]);","System.out.print(\"F\");","System.out.print(\"D\");"]],
  ['2025-1-q13', '상', 'Java', '0:7',
    javaProgram(`        new Q();`, `    static class P {
        P() { show(); }
        void show() { System.out.print(1); }
    }
    static class Q extends P {
        int n = 7;
        Q() { System.out.print(":"); show(); }
        void show() { System.out.print(n); }
    }`),
    ["부모 생성자에서 재정의된 자식 메서드를 부릅니다. 아직 자식 필드 초기화 전이라 0입니다.","부모 생성자가 끝난 뒤 n은 7로 초기화됩니다. 구분 문자 다음에 7이 출력됩니다."],
    ["P() { show(); }","Q() { System.out.print(\":\"); show(); }"]],
  ['2025-1-q16', '상', 'Java', '13 5',
    javaProgram(`        int result = f(3);
        System.out.print(result + " " + calls);`, `    static int calls;
    static int f(int n) {
        calls++;
        if (n < 2) return n + 2;
        return f(n-1) + 2*f(n-2);
    }`),
    ["f(3), f(2), f(1), f(0), f(1)이 호출됩니다. 종료 조건에 걸리는 호출도 셉니다.","f(0)=2, f(1)=3에서 f(2)=7이고 f(3)=7+2×3=13입니다."],
    ["calls++;","return f(n-1) + 2*f(n-2);"]],
  ['2025-1-q20', '상', 'Java', 'BA',
    javaProgram(`        A p = new B();
        Object s = "go";
        System.out.print(p.f("go") + p.f(s));`, `    static class A {
        String f(Object v) { return "A"; }
        String f(String v) { return "S"; }
    }
    static class B extends A {
        String f(String v) { return "B"; }
    }`),
    ["자식은 String 매개변수의 메서드만 재정의했습니다. Object 버전은 부모 구현을 씁니다.","문자열 리터럴은 String 버전 B, 선언형이 Object인 변수는 Object 버전 A를 선택합니다."],
    ["String f(String v) { return \"B\"; }","System.out.print(p.f(\"go\") + p.f(s));"]],
  ['2024-3-q1', '중', 'Java', 'false true true',
    javaProgram(`        String a = "test";
        String b = new String("test");
        String c = "te" + "st";
        System.out.print((a == b) + " " + a.equals(b) + " " + (a == c));`),
    ["new로 별개 객체를 만들었으므로 a와 b의 내용은 같아도 참조는 다릅니다.","문자열 상수끼리의 연결은 컴파일 시 하나의 리터럴이 되어 a와 같은 참조를 사용합니다.","참조 비교, 내용 비교, 상수 참조 비교 순서로 false true true가 됩니다."],
    ["String b = new String(\"test\");","String c = \"te\" + \"st\";","System.out.print((a == b) + \" \" + a.equals(b) + \" \" + (a == c));"]],
  ['2023-3-q13', '중', 'Java', '17',
    javaProgram(`        Bill b = new Bill();
        b.amount += 2;
        System.out.print(Bill.total(b));`, `    static class Bill {
        int amount = 12;
        static int fee = 3;
        static int total(Bill item) {
            return item.amount + fee;
        }
    }`),
    ['total은 정적 메서드이므로 현재 객체를 뜻하는 this가 없습니다. 인스턴스 필드 amount를 단독으로 참조하면 컴파일 오류입니다.',
      '호출 시 b.amount는 12에서 14로 증가합니다. 매개변수 item이 이 객체를 가리킵니다.',
      '수정한 식에서 item.amount는 14이고 클래스 변수 fee는 3이므로 17을 출력합니다.'],
    ['static int total', 'b.amount +=', 'return item.amount']],
  ['2024-3-q18', '상', 'Java', 'CF8',
    javaProgram(`        System.out.print(run(0));`, `    static int run(int n) {
        try { return 12 / n; }
        catch (ArithmeticException e) {
            System.out.print("C");
            return n + 8;
        } finally {
            n++;
            System.out.print("F");
        }
    }`),
    ["0으로 나눠 예외가 발생합니다. C를 출력하고 반환할 값 8을 먼저 계산합니다.","호출자로 돌아가기 전에 F가 출력됩니다. n을 증가시켜도 이미 계산한 8은 바뀌지 않습니다."],
    ["return n + 8;","System.out.print(\"F\");"]],
  ['2024-2-q14', '중', 'Java', '12',
    javaProgram(`        Shape s = new Square();
        System.out.print(s.length());`, `    static abstract class Shape {
        abstract int side();
        int length() { return 4 * side(); }
    }
    static class Square extends Shape {
        int side() { return 3; }
    }`),
    ["부모가 구현한 length 안에서도 실제 객체가 정의한 side를 호출합니다.","자식이 제공하는 값은 3입니다. 상위 메서드의 계산은 4×3=12입니다."],
    ["int length() { return 4 * side(); }","int side() { return 3; }"]],
  ['2024-2-q17', '중', 'Java', '123321',
    javaProgram(`        show(1);`, `    static void show(int n) {
        if (n == 4) return;
        System.out.print(n);
        show(n+1);
        System.out.print(n);
    }`),
    ["각 호출에서 n을 먼저 출력하고 다음 호출로 들어갑니다. show(1)부터 show(3)까지 123이 찍힙니다.","show(4)는 출력 없이 돌아옵니다. 이 호출문 아래의 두 번째 print가 show(3), show(2), show(1) 순으로 실행되어 321이 붙습니다. 전체 출력은 123321입니다."],
    ["System.out.print(n);","show(n+1);"]],
  ['2024-2-q20', '중', 'Java', 'BADC',
    javaProgram(`        String s = "ABCD";
        String out = "";
        for (int i = 0; i < s.length(); i += 2) {
            out += s.charAt(i+1);
            out += s.charAt(i);
        }
        System.out.print(out);`),
    ["각 두 글자 묶음의 뒤쪽 문자를 먼저 붙입니다. 인덱스 1과 3에 있는 B와 D입니다.","그 다음 앞쪽 글자를 붙여 첫 회전은 BA, 두 번째 회전까지는 BADC가 됩니다."],
    ["out += s.charAt(i+1);","out += s.charAt(i);"]],
  ['2024-1-q1', '상', 'Java', '5 5',
    javaProgram(`        Cache a = Cache.get(), b = Cache.get();
        a.n = 2;
        b.n += 3;
        System.out.print(a.n + " " + b.n);`, `    static class Cache {
        static Cache one;
        int n;
        static Cache get() {
            if (one == null) one = new Cache();
            return one;
        }
    }`),
    ["첫 호출 때만 객체를 만들고 두 번째 호출은 같은 객체의 참조를 돌려줍니다.","두 변수가 동일 객체를 가리켜 n은 2에서 5가 됩니다. 두 번 읽어도 값은 5입니다."],
    ["if (one == null) one = new Cache();","b.n += 3;"]],
  ['2024-1-q10', '중', 'Java', '7 4',
    javaProgram(`        B b = new B(4);
        System.out.print(((A)b).n + " " + b.n);`, `    static class A {
        int n;
        A(int n) { this.n = n + 3; }
    }
    static class B extends A {
        int n;
        B(int x) { super(x); n = x; }
    }`),
    ["상위 생성자의 인자 4에 3을 더하여 부모 필드에 7을 저장합니다.","부모 초기화 후 자식이 따로 선언한 n에는 원래 인수 4를 저장합니다."],
    ["A(int n) { this.n = n + 3; }","B(int x) { super(x); n = x; }"]],
  ['2023-2-q2', '중', 'Java', '6 4 2',
    javaProgram(`        int a = 3, b = 1;
        int n = a++ + ++b;
        n += a >> b;
        System.out.print(n + " " + a + " " + b);`),
    ["a는 3을 사용한 후 4가 되고 b는 먼저 2가 됩니다. 합계 n은 5입니다.","4를 오른쪽으로 2비트 이동하면 1입니다. n에 더하면 6이 됩니다."],
    ["int n = a++ + ++b;","n += a >> b;"]],
  ['2023-1-q14', '중', 'Java', '2 5 3 9',
    javaProgram(`        int[] a = {9, 2, 5, 3};
        for (int i = 0; i < a.length-1; i++) {
            if (a[i] > a[i+1]) {
                int t = a[i]; a[i] = a[i+1]; a[i+1] = t;
            }
        }
        for (int v : a) System.out.print(v + " ");`),
    ["9와 2를 바꾼 뒤 9와 5, 9와 3을 바꾸면서 가장 큰 값 9가 오른쪽으로 이동합니다.","한 회전만 실행하여 9만 제자리에 갑니다. 5와 3의 순서는 그대로 남습니다."],
    ["int t = a[i]; a[i] = a[i+1]; a[i+1] = t;","for (int v : a) System.out.print(v + \" \");"]],
  ['2023-1-q17', '중', 'Java', 'R7',
    javaProgram(`        Ride r = new Train();
        System.out.print(r.info());`, `    static abstract class Ride {
        abstract int fee(int n);
        String info() { return "R" + fee(3); }
    }
    static class Train extends Ride {
        int fee(int n) { return n * 2 + 1; }
    }`),
    ["호출된 info는 실제 객체의 fee에 정수 3을 전달한 뒤 앞에 R을 붙입니다.","Train이 구현한 식에 따라 3×2+1=7을 반환하므로 전체 문자열은 R7입니다."],
    ["String info() { return \"R\" + fee(3); }","int fee(int n) { return n * 2 + 1; }"]],
  ['2026-2-q6', '중', 'Python', 'IDT T_U',
    `s = "BUILD_TEST"
a = s[2:8:2]
b = s[-1:0:-4]
print(a, b)`,
    ["인덱스 2, 4, 6의 I, D, T를 차례로 뽑아 IDT가 됩니다.","시작 위치 −1은 마지막 문자인 인덱스 9입니다. 4칸씩 거슬러 9, 5, 1의 문자 T, 밑줄, U를 읽어 T_U가 됩니다."],
    ["a = s[2:8:2]","b = s[-1:0:-4]"]],
  ['2026-1-q14', '상', 'Python', '5 2 7',
    `a = [[2], [5]]
b = a[:]
b[0][0] += 3
b[1] = [7]
a[1].append(9)
print(a[0][0], len(a[1]), b[1][0])`,
    ["바깥 리스트만 복사하므로 a와 b의 각 안쪽 리스트는 공유합니다.","공유하는 첫째 행의 원소가 2에서 5로 바뀌어 a에도 반영됩니다.","b[1]을 [7]로 교체한 뒤 a[1]에만 9를 추가합니다. a[1]은 [5, 9]라 길이가 2이고 b[1]은 [7]입니다. 두 바깥 리스트의 길이는 처음부터 2입니다."],
    ["b = a[:]","b[0][0] += 3","a[1].append(9)"]],
  ['2025-3-q9', '중', 'Python', '6 9 12',
    `m = [[1, 2, 3], [5, 7, 9]]
out = []
for j in range(len(m[0])):
    out.append(sum(row[j] for row in m))
print(*out)`,
    ["첫 행의 길이가 3이므로 j는 0부터 2까지 열을 가리킵니다.","열마다 두 행의 값을 합쳐 1+5, 2+7, 3+9를 차례로 저장합니다."],
    ["for j in range(len(m[0])):","out.append(sum(row[j] for row in m))"]],
  ['2024-3-q10', '중', 'Python', '5 4 3',
    `def calc(v, n=2):
    if type(v) == int:
        return v + n
    return len(v) * n
print(calc(3), calc("go"), calc([1,2,3], 1))`,
    ["첫 인자가 정수일 때만 기본값 2를 값에 더합니다. 3을 넘기면 5입니다.","정수가 아닌 문자열은 길이 2에 2를 곱하고 리스트는 길이 3에 지정한 1을 곱합니다."],
    ["if type(v) == int:","return len(v) * n"]],
  ['2024-1-q12', '하', 'Python', 'SCB',
    `cities = ["Seoul", "Busan", "Chuncheon", "Daegu"]
order = [0, -2, 1]
print("".join(cities[i][0] for i in order))`,
    ["음수 인덱스 -2는 뒤에서 두 번째인 Chuncheon을 가리킵니다.","Seoul, Chuncheon, Busan의 첫 글자만 순서대로 이어 SCB가 됩니다."],
    ["order = [0, -2, 1]","print(\"\".join(cities[i][0] for i in order))"]],
  ['2023-3-q14', '하', 'Python', '73 10',
    `a, b = "7 3".split()
print(a + b, int(a) + int(b))`,
    ["공백으로 나눠 얻은 두 값의 자료형은 모두 문자열입니다.","문자열 덧셈은 73을 만들고 정수로 변환한 다음의 덧셈은 10이 됩니다."],
    ["a, b = \"7 3\".split()","print(a + b, int(a) + int(b))"]],
  ['2023-2-q19', '중', 'Python', 'nohtyP 6',
    `s = "Learn Python"
part = s[-1:5:-1]
print(part, len(part))`,
    ["마지막 n부터 인덱스 5의 공백 직전까지 거꾸로 읽어 nohtyP를 만듭니다.","끝 인덱스 5는 포함되지 않으므로 Python의 여섯 글자만 남습니다."],
    ["part = s[-1:5:-1]","print(part, len(part))"]],
].map(([ref, difficulty, language, output, code, trace, anchors]) => {
  const [answer, prompt] = blanks[ref] ?? [output];
  const correction = ref === '2023-3-q13' ? {
    prompt: '컴파일 오류가 발생하는 식을 찾으시오. 선언을 바꾸지 않고 매개변수를 사용해 고친 return 문과 수정 후의 출력값을 쓰시오.',
    problemCode: code.replace('item.amount', 'amount'),
    answer: 'amount + fee → return item.amount + fee; / 출력 17',
  } : {};
  return {
    key: `review-${ref}`, ref, difficulty, language, code, output, answer, prompt,
    problemCode: prompt ? code.replace(answer, '____') : code,
    ...correction,
    steps: trace, trace, anchors,
  };
});
