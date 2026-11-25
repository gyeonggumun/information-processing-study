// 비슷한 정의를 묻던 문항을 사례 판단·계산·절차 추적으로 교체합니다.
const replacements = {
  'practice-design-002': {
    category: '일정 산정',
    prompt: '작업 A(2일)가 끝나면 B(3일)와 C(5일)를 동시에 시작한다. 두 작업이 모두 끝나야 D(2일)를 시작한다. 가장 빨리 마칠 때까지 걸리는 일수를 쓰시오.',
    acceptedAnswers: ["9"],
    explanation: 'B와 C는 병렬이므로 오래 걸리는 C가 D의 시작을 결정합니다. A→C→D 경로의 기간은 2+5+2=9일입니다.',
  },
  'practice-design-020': {
    category: 'UML 관계',
    prompt: '한 주문에 주문 항목이 여러 개 있다. 각 항목은 한 주문에만 속하며 주문이 삭제되면 함께 사라진다. 이 전체와 부분의 관계를 UML 용어로 쓰시오.',
    acceptedAnswers: ["합성","합성 관계","Composition","복합 연관"],
    explanation: '부분의 수명이 전체에 종속되므로 합성입니다. 클래스 다이어그램에서는 전체인 주문 쪽에 채운 마름모를 표시합니다.',
  },
  'practice-design-034': {
    category: '모듈 의존',
    prompt: '호출 관계는 A→C, B→C, C→D, C→E, F→C뿐이다. C의 팬인과 팬아웃을 순서대로 공백으로 구분해 쓰시오.',
    acceptedAnswers: ["3 2"],
    explanation: 'C를 호출하는 모듈은 A·B·F로 세 개입니다. C가 직접 호출하는 모듈은 D·E로 두 개입니다.',
  },
  'practice-design-036': {
    category: '객체지향 원칙',
    prompt: '보고서의 출력 대상을 파일에서 메시지 큐로 바꾸려 한다. 보고서 클래스가 구체적인 저장 클래스 대신 공통 인터페이스에 의존하게 했다. 적용한 SOLID 원칙의 약어를 쓰시오.',
    acceptedAnswers: ["DIP","의존 역전 원칙","의존성 역전 원칙"],
    explanation: '상위 정책인 보고서 생성과 하위 출력 구현이 모두 추상 인터페이스에 의존합니다. 구현을 교체해도 보고서 클래스가 바뀌지 않습니다.',
  },
  'practice-design-042': {
    category: '설계 패턴',
    prompt: '편집기의 실행 취소를 구현한다. 문서가 스스로 상태를 기록하고 복원하며, 이력을 보관하는 객체는 저장된 내용의 내부 구조를 모른다. 어떤 패턴인가?',
    acceptedAnswers: ["Memento","메멘토","메멘토 패턴"],
    explanation: '문서가 만든 상태 기록을 이력 객체가 보관했다가 돌려줍니다. 실행했던 명령을 역으로 수행하는 방식과 달리 저장된 시점의 상태를 복원합니다.',
  },
  'practice-design-046': {
    category: '설계 패턴',
    prompt: '문서 트리를 순회하는 기능은 이미 있다. 노드마다 통계 수집, 맞춤법 검사 같은 연산을 추가할 때마다 노드 클래스를 수정하지 않도록 각 노드가 accept로 연산 객체를 받는다. 패턴 이름을 쓰시오.',
    acceptedAnswers: ["Visitor","방문자","방문자 패턴"],
    explanation: '연산을 방문자 객체로 분리하고 방문 대상의 종류에 맞는 메서드를 호출합니다. 기존 노드 종류가 안정적이고 새 연산이 자주 생길 때 유리합니다.',
  },
  'practice-development-002': {
    category: '자료구조',
    prompt: '빈 원형 큐의 칸 수는 5다. front는 다음 삭제 위치, rear는 다음 삽입 위치이며 둘 다 0에서 시작한다. A,B,C 삽입 → 두 번 삭제 → D,E 삽입 후 rear를 쓰시오.',
    acceptedAnswers: ["0"],
    explanation: '삭제는 front만 이동시킵니다. 총 다섯 번 삽입했으므로 rear는 (0+5) mod 5=0입니다. 남은 원소는 C,D,E입니다.',
  },
  'practice-development-022': {
    category: '통합 테스트',
    prompt: '결제 API 연결 없이 테스트하려 한다. 승인 요청에 고정 응답을 주는 것 외에 승인 메서드가 지정된 금액으로 정확히 한 번 호출되었는지도 검증한다. 이 상호작용 검증에 쓰는 테스트 대역은?',
    acceptedAnswers: ["Mock","목 객체","Mock Object","모의 객체"],
    explanation: '기대한 호출 횟수와 인자를 실제 호출과 대조하는 역할은 목 객체가 맡습니다. 미리 정한 반환값 제공만으로는 호출 규약을 검증할 수 없습니다.',
  },
  'practice-development-024': {
    category: '형상 관리',
    prompt: '팀이 배포 후보의 소스·설정·문서 버전 조합을 공식 승인했다. 이후에는 변경 통제를 거쳐야 이 기준이 바뀐다. 승인된 기준 상태를 무엇이라 하는가?',
    acceptedAnswers: ["베이스라인","Baseline","기준선"],
    explanation: '승인된 산출물 집합을 기준선으로 삼으면 변경 요청 전후를 비교할 수 있습니다. 단일 파일의 최신 버전과 구별합니다.',
  },
  'practice-development-028': {
    category: '테스트 설계',
    prompt: '가입 연령의 유효 범위는 정수 14~65세다. 양쪽 경계의 바로 안쪽과 바로 바깥쪽 값만 테스트한다. 경계값 14와 65 자체는 제외하고 네 값을 오름차순으로 쓰시오.',
    acceptedAnswers: ["13 15 64 66"],
    explanation: '하한 14의 양옆은 13과 15, 상한 65의 양옆은 64와 66입니다. 경계 포함 여부를 뒤집는 오류가 주변 입력에서 드러나는지 확인합니다.',
  },
  'practice-development-030': {
    category: '그래프 탐색',
    prompt: '간선 A→B, A→C, B→D, C→E, D→F가 있다. A에서 시작하여 너비 우선으로 방문한다. 같은 노드의 이웃은 알파벳 순서로 큐에 넣을 때 네 번째 방문 노드는?',
    acceptedAnswers: ["D"],
    explanation: 'A를 방문하면 B,C가 큐에 들어갑니다. B를 방문하면서 넣은 D는 C 뒤에서 대기하므로 방문 순서는 A,B,C,D입니다.',
  },
  'practice-development-048': {
    category: '정렬 추적',
    prompt: '배열 [7, 2, 5, 1]에서 왼쪽부터 정렬 구간을 하나씩 늘리는 오름차순 삽입 정렬을 수행한다. 값 5를 삽입한 직후 배열을 공백으로 구분해 쓰시오.',
    acceptedAnswers: ["2 5 7 1"],
    explanation: '2를 먼저 삽입하면 [2,7,5,1]입니다. 다음 값 5보다 큰 7만 오른쪽으로 밀고 빈 칸에 5를 넣습니다. 1은 아직 처리하지 않았습니다.',
  },
  'practice-database-044': {
    category: '트랜잭션',
    prompt: '잔액 100에서 트랜잭션을 시작해 20을 더하고 SAVEPOINT s를 설정한다. 이어 50을 빼고 ROLLBACK TO s 후 COMMIT한다. 최종 잔액은?',
    acceptedAnswers: ["120"],
    explanation: '저장점을 설정할 때 잔액은 120입니다. 저장점 이후의 차감만 취소하므로 첫 증가분은 커밋됩니다.',
  },
  'practice-database-046': {
    category: '관계 연산',
    prompt: '수강(학생, 과목)에는 (가,A),(가,B),(나,A),(다,B)가 있다. 필수과목 릴레이션에는 A와 B가 있다. 수강을 필수과목으로 디비전한 결과에 남는 학생은?',
    acceptedAnswers: ["가"],
    explanation: '디비전 결과에는 필수과목의 모든 값과 짝을 이루는 학생만 남습니다. 나는 B가 없고 다는 A가 없습니다.',
  },
  'practice-database-048': {
    category: '동시성 제어',
    prompt: '두 트랜잭션이 각각 잔액 100을 읽었다. 첫 번째가 계산한 110을 쓴 후 두 번째가 처음 읽은 값에서 20을 뺀 80을 그대로 썼다. 첫 번째 변경이 사라진 현상을 쓰시오.',
    acceptedAnswers: ["갱신 분실","분실 갱신","Lost Update","갱신 손실"],
    explanation: '두 쓰기가 같은 옛 값을 기준으로 계산되어 나중 쓰기가 앞선 증가분을 덮어썼습니다. 행 잠금이나 버전 검사로 충돌을 제어할 수 있습니다.',
  },
  'practice-database-050': {
    category: '함수 종속',
    prompt: '릴레이션 R(A,B,C,D)에서 주어진 함수 종속은 A→B, B→C뿐이다. A로부터 결정할 수 있는 속성의 폐포를 알파벳 순서대로 붙여 쓰시오.',
    acceptedAnswers: ["ABC"],
    explanation: 'A 자신에서 출발해 A→B로 B를, B→C로 C를 추가합니다. D를 얻을 종속성이 없어 여기서 멈춥니다.',
  },
  'practice-database-052': {
    category: '인덱스',
    prompt: 'B+ 트리에서 첫 검색 키를 찾은 뒤 키 값 20부터 50까지 순서대로 읽는다. 매번 루트로 돌아가지 않고 다음 키를 찾도록 서로 연결되어 있는 노드는?',
    acceptedAnswers: ["리프 노드","단말 노드","Leaf Node","잎 노드"],
    explanation: '내부 노드를 따라 범위 시작점의 리프를 찾습니다. 이후 정렬된 리프 사이의 연결을 따라가며 범위 끝까지 읽습니다.',
  },
  'practice-database-060': {
    category: '회복',
    prompt: '시스템 장애 당시 로그에는 T1의 COMMIT이 있지만 T2의 COMMIT은 없다. 즉시 갱신과 UNDO/REDO 로그를 사용할 때, 디스크에 남은 T2의 변경을 복구하는 연산을 쓰시오.',
    acceptedAnswers: ["UNDO","언두","취소"],
    explanation: 'T2는 커밋되지 않았으므로 변경 전 값을 복원합니다. 반면 커밋된 T1의 변경이 디스크에 반영되지 않았다면 REDO로 다시 적용합니다.',
  },
  'practice-systems-032': {
    category: '주소 할당',
    prompt: '새 PC가 주소 임대를 요청했다. 서버가 OFFER를 보낸 뒤 PC가 선택한 임대 제안을 알리고, 서버가 마지막으로 ACK를 보낸다. PC가 OFFER와 ACK 사이에 보내는 DHCP 메시지 이름은?',
    acceptedAnswers: ["DHCPREQUEST","REQUEST"],
    explanation: '초기 임대 순서는 DISCOVER, OFFER, REQUEST, ACK입니다. 여러 제안을 받은 경우 클라이언트가 REQUEST로 선택한 서버와 요청 주소를 알립니다.',
  },
  'practice-systems-036': {
    category: '메모리 관리',
    prompt: '빈 페이지 프레임 3개에서 FIFO를 사용한다. 참조열 1,2,3,1,4,2,5를 처리할 때 발생한 페이지 부재 횟수는?',
    acceptedAnswers: ["5"],
    explanation: '처음 세 참조에서 세 번 부재가 발생합니다. 1의 재참조는 적재 순서를 바꾸지 않습니다. 4가 1을, 5가 2를 교체해 총 다섯 번입니다.',
  },
  'practice-systems-038': {
    category: '경로 선택',
    prompt: '라우팅 표에 10.0.0.0/8→A, 10.8.0.0/16→B, 10.8.4.0/24→C가 있다. 목적지 10.8.5.9에 대해 최장 접두사 일치를 적용할 때 선택할 다음 홉은?',
    acceptedAnswers: ["B"],
    explanation: '목적지는 /8과 /16에 속하지만 세 번째 옥텟이 5이므로 /24에는 속하지 않습니다. 일치하는 경로 중 더 구체적인 /16의 다음 홉 B를 택합니다.',
  },
  'practice-systems-046': {
    category: '오류 제어',
    prompt: '7비트 해밍 코드에서 검사 비트의 위치는 1,2,4다. 단일 비트 오류라고 가정할 때 1번·4번 검사는 실패하고 2번 검사는 통과했다. 수정할 비트 위치를 쓰시오.',
    acceptedAnswers: ["5"],
    explanation: '실패한 검사 비트의 위치를 더하면 1+4=5입니다. 신드롬을 4·2·1의 순서로 적으면 이진수 101입니다.',
  },
  'practice-systems-054': {
    category: '접근 제어',
    prompt: '병원에서는 간호사와 의사 역할에 각각 권한을 지정한다. 직원이 부서를 옮기면 직원에게 부여한 역할을 바꿔 접근 범위를 변경한다. 접근 제어 모델의 약어를 쓰시오.',
    acceptedAnswers: ["RBAC","역할 기반 접근 제어"],
    explanation: '개별 사용자마다 권한을 직접 나열하지 않고 역할에 권한을 묶습니다. 사용자에게 할당된 역할이 바뀌면 허용 작업도 달라집니다.',
  },
  'practice-systems-056': {
    category: '저장 장치',
    prompt: '용량이 각각 2 TB인 디스크 네 개로 RAID 5를 구성한다. 예비 디스크와 파일 시스템 오버헤드는 없다고 할 때 사용 가능한 용량을 TB 단위 숫자로 쓰시오.',
    acceptedAnswers: ["6"],
    explanation: 'RAID 5에서는 패리티가 여러 디스크에 분산되지만 총량은 디스크 하나에 해당합니다. 따라서 (4−1)×2=6 TB를 사용할 수 있습니다.',
  },
};

export function reviseRepeatedWritten(question) {
  const replacement = replacements[question.id];
  if (!replacement) return question;
  return { ...question, ...replacement, id: `${question.id}-v6`, title: `${replacement.category} 연습`, answerText: replacement.acceptedAnswers[0] };
}
