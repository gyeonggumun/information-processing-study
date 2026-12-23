import { reviseExamQuestions } from './examAlignedRevisions.js';
import { diversifyWrittenQuestions } from './writtenQuestionVariety.js';

const getAnswerAliases = (item) => {
  const baseTerm = item.term.replace(/\s*\([^)]*\)/g, '').trim();
  const parentheticalTerms = [...item.term.matchAll(/\(([^)]+)\)/g)].map((match) => match[1].trim());
  return [...new Set([baseTerm, ...parentheticalTerms, item.term, ...(item.aliases ?? [])])];
};

const buildReview = (item, items) => {
  const relatedItems = items.filter((candidate) => candidate.category === item.category && candidate.term !== item.term).slice(0, 2);
  const relatedReview = relatedItems.length
    ? `같은 ${item.category} 범위에서 함께 구분할 개념은 ${relatedItems.map((candidate) => `${candidate.term}: ${candidate.definition}`).join(' / ')}`
    : `${item.category} 문제에서는 용어의 목적과 적용 상황을 함께 기억하면 좋습니다.`;
  return `정답은 ${getAnswerAliases(item)[0]}입니다. ${item.definition} ${relatedReview}`;
};

const makeQuestion = ({ subjectCode, subject, number, category, title, prompt, answerText, acceptedAnswers, explanation }) => ({
  id: `practice-${subjectCode}-${String(number).padStart(3, '0')}`,
  year: 2026,
  round: '연습',
  number,
  category,
  type: '필답형',
  source: '기출 유형 연습',
  subject,
  title,
  prompt,
  answerText,
  acceptedAnswers,
  explanation,
});

// 실제 기출의 상황 판별·계산 유형을 참고한 창작 변형. 정답 용어는 문제 제목에 노출하지 않습니다.
const applicationPrompts = {
  '폭포수 모델': '발주처가 요구사항을 먼저 확정하고 분석→설계→구현→시험 단계를 순서대로 완료하며 이전 단계로 돌아가기 어렵게 관리합니다. 이 개발 생명주기 모델을 작성하세요.',
  '비기능 요구사항': '결제 요청의 95%가 2초 안에 응답해야 한다는 조건은 어떤 종류의 요구사항입니까?',
  '시퀀스 다이어그램': '로그인 요청에서 화면·인증 서비스·DB 사이에 오가는 메시지를 시간 순서와 생명선으로 표현하려 합니다. 적합한 UML 다이어그램을 작성하세요.',
  'Abstract Factory': '테마에 따라 버튼과 입력창을 한 제품군으로 함께 생성해 서로 다른 테마의 부품이 섞이지 않게 합니다. 해당 생성 패턴을 작성하세요.',
  'Observer': '상품 재고가 바뀌면 이를 구독한 알림 서비스와 화면이 자동으로 갱신됩니다. 적용된 행위 패턴을 작성하세요.',
  '스택': '편집기의 실행 취소 기능에서 가장 마지막에 저장한 변경을 먼저 되돌립니다. 이 저장 방식에 적합한 자료구조를 작성하세요.',
  'Stub': '상위 모듈부터 통합 테스트하는데 아직 구현되지 않은 하위 모듈의 반환값을 임시로 흉내 내야 합니다. 필요한 시험용 모듈을 작성하세요.',
  '동치 분할': '회원 나이 입력을 0~17, 18~64, 65 이상으로 나누고 각 구간에서 대표값 하나씩 시험합니다. 적용한 블랙박스 기법을 작성하세요.',
  '경계값 분석': '입력 허용 범위가 1~100일 때 0·1·2와 99·100·101을 집중적으로 시험합니다. 적용한 기법을 작성하세요.',
  '회귀 테스트': '할인 기능을 고친 뒤 수정하지 않은 주문·결제 기능도 다시 실행해 기존 동작이 깨지지 않았는지 확인합니다. 이 테스트 유형을 작성하세요.',
  '후보키': '학생 테이블에서 학번과 이메일은 각각 모든 행을 고유하게 식별하며, 어느 열도 더 줄일 수 없습니다. 이러한 키의 종류를 작성하세요.',
  '제2정규형': '모든 값이 원자값인 주문상세(주문번호, 상품번호, 상품명)의 유일한 후보키는 (주문번호, 상품번호)이고 상품명은 상품번호에만 의존합니다. 이 부분 함수 종속을 제거하는 정규화 단계의 명칭을 작성하세요.',
  '제3정규형': '모든 값이 원자값인 직원(직원번호, 부서번호, 부서명)의 유일한 후보키는 직원번호이고, 직원번호→부서번호와 부서번호→부서명이 성립합니다. 비주요 속성 사이의 이행 함수 종속을 제거하는 정규화 단계의 명칭을 작성하세요.',
  'HAVING': '부서별 직원 수를 구한 뒤 직원 수가 3명 이상인 부서만 남기려 합니다. GROUP BY 뒤의 집계 결과를 거르는 SQL 절을 작성하세요.',
  'JOIN': '직원 테이블의 부서번호와 부서 테이블의 부서번호를 연결해 각 직원의 부서명을 함께 조회합니다. 사용한 관계 연산을 작성하세요.',
  'SRTF': '새 프로세스가 도착했을 때 실행 중인 프로세스보다 남은 실행 시간이 짧아 CPU를 선점합니다. 이 스케줄링 기법을 작성하세요.',
  'Round Robin': '준비 큐의 각 프로세스에 2ms씩 CPU를 주고 미완료 프로세스를 큐의 뒤로 보냅니다. 이 스케줄링 기법을 작성하세요.',
  'LRU': '페이지 프레임이 가득 찼을 때 현재 적재된 페이지 중 마지막 사용 시점이 가장 오래된 페이지를 제거합니다. 이 교체 기법을 작성하세요.',
  'OAuth': '사용자가 외부 서비스에 비밀번호를 직접 알려주지 않고 승인된 접근 권한을 토큰으로 위임합니다. 이 표준 기술을 작성하세요.',
  'OSPF': '라우터들이 링크 상태와 비용을 교환하고 다익스트라 알고리즘으로 내부망의 경로를 계산합니다. 이 라우팅 프로토콜을 작성하세요.',
};

const buildQuestions = (subjectCode, subject, items) => items.flatMap((item, index) => {
  const acceptedAnswers = getAnswerAliases(item);
  const answerText = acceptedAnswers[0];
  const explanation = buildReview(item, items);
  const contrasts = items.filter((candidate) => candidate !== item && !candidate.definition.toLowerCase().includes(answerText.toLowerCase()));
  const contrast = contrasts.find((candidate) => candidate.category === item.category) ?? contrasts[0];
  const safeCategory = acceptedAnswers.some((answer) => answer.length >= 2 && item.category.toLowerCase().includes(answer.toLowerCase())) ? subject : item.category;

  return [
    makeQuestion({
      subjectCode,
      subject,
      number: index * 2 + 1,
      category: item.category,
      title: `${safeCategory} 개념 판별`,
      prompt: `다음 설명에 해당하는 용어를 작성하세요.\n\n${item.definition}`,
      answerText,
      acceptedAnswers,
      explanation,
    }),
    makeQuestion({
      subjectCode,
      subject,
      number: index * 2 + 2,
      category: item.category,
      title: `${safeCategory} 적용·비교`,
      prompt: applicationPrompts[answerText] ?? `다음 두 설명을 비교하고 ②에 해당하는 용어를 작성하세요.\n\n① ${contrast.definition}\n② ${item.definition}`,
      answerText,
      acceptedAnswers,
      explanation,
    }),
  ];
});

const softwareDesignItems = [
  { term: '폭포수 모델 (Waterfall)', category: '생명주기', definition: '요구사항·설계·구현·테스트·운영 단계를 순차적으로 진행하는 선형 생명주기 모델입니다.' },
  { term: '애자일 (Agile)', category: '개발 방법론', definition: '변화하는 요구에 빠르게 대응하기 위해 짧은 반복과 고객 협력을 중시하는 개발 방식입니다.' },
  { term: 'Scrum (스크럼)', category: '개발 방법론', definition: '스프린트·제품 백로그·일일 회의·회고를 활용해 반복적으로 제품을 개발하는 애자일 프레임워크입니다.' },
  { term: 'XP (익스트림 프로그래밍)', category: '개발 방법론', definition: '짝 프로그래밍·테스트 우선 개발·지속적 통합·단순 설계 등을 강조하는 애자일 방법론입니다.' },
  { term: '기능 요구사항', aliases: ['기능적 요구사항', 'Functional Requirement'], category: '요구사항', definition: '시스템이 수행해야 하는 기능과 입력·처리·출력·업무 규칙을 정의하는 요구사항입니다.' },
  { term: '비기능 요구사항', aliases: ['비기능적 요구사항', 'Nonfunctional Requirement'], category: '요구사항', definition: '성능·보안·가용성·운영 환경·자원·유지보수성과 같은 품질과 제약을 정의하는 요구사항입니다.' },
  { term: '이해관계자 (Stakeholder)', category: '요구사항', definition: '시스템의 개발·운영·사용·투자 결과에 영향을 받거나 영향을 주는 사람 또는 조직입니다.' },
  { term: '유스케이스 다이어그램', aliases: ['Use Case Diagram', '유스케이스도'], category: 'UML', definition: '액터와 시스템 기능의 상호작용을 표현해 사용자의 관점에서 요구사항을 보여주는 UML 다이어그램입니다.' },
  { term: '클래스 다이어그램', aliases: ['Class Diagram', '클래스도'], category: 'UML', definition: '클래스의 속성·연산과 클래스 사이의 연관·상속·의존 관계를 표현하는 정적 구조 다이어그램입니다.' },
  { term: '시퀀스 다이어그램', aliases: ['순차 다이어그램', 'Sequence Diagram'], category: 'UML', definition: '시간 순서에 따른 객체 간 메시지와 호출 흐름을 표현하는 상호작용 다이어그램입니다.' },
  { term: '활동 다이어그램', aliases: ['Activity Diagram', '액티비티 다이어그램'], category: 'UML', definition: '업무나 연산의 흐름, 분기·병합·병렬 활동을 표현하는 UML 행위 다이어그램입니다.' },
  { term: '상태 다이어그램', aliases: ['State Diagram', 'State Machine Diagram', '상태 머신 다이어그램', '상태 전이 다이어그램'], category: 'UML', definition: '객체의 상태와 이벤트에 따른 상태 전이를 표현하는 UML 행위 다이어그램입니다.' },
  { term: '패키지 다이어그램', aliases: ['Package Diagram'], category: 'UML', definition: '관련 모델 요소를 패키지로 묶고 패키지 사이의 의존·import·access 관계를 표현합니다.' },
  { term: '배포 다이어그램', aliases: ['Deployment Diagram', '배치 다이어그램'], category: 'UML', definition: '실행 노드와 그 노드에 배치되는 컴포넌트의 물리적 배치 관계를 표현합니다.' },
  { term: 'DFD (자료 흐름도)', category: '구조적 분석', definition: '프로세스·자료 흐름·자료 저장소·외부 엔티티를 사용해 시스템의 데이터 흐름을 표현합니다.' },
  { term: '자료 사전 (Data Dictionary)', category: '구조적 분석', definition: '자료 흐름·자료 저장소·자료 항목의 의미와 구조를 일관되게 정의한 명세서입니다.' },
  { term: '응집도 (Cohesion)', category: '모듈 설계', definition: '하나의 모듈 안에 포함된 기능들이 하나의 목적과 얼마나 밀접하게 관련되는지를 나타내는 정도입니다.' },
  { term: '결합도 (Coupling)', category: '모듈 설계', definition: '모듈 사이의 의존성과 연결 정도를 나타내며 일반적으로 낮을수록 변경에 유리합니다.' },
  { term: 'SOLID 원칙', aliases: ['SOLID', 'SOLID Principles'], category: '객체지향 설계', definition: '단일 책임·개방 폐쇄·리스코프 치환·인터페이스 분리·의존 역전의 객체지향 설계 원칙입니다.' },
  { term: 'Factory Method (팩토리 메서드)', aliases: ['팩토리 메소드'], category: '디자인 패턴', definition: '객체 생성 인터페이스는 상위 클래스에 두고 구체 객체의 생성은 하위 클래스가 결정하게 하는 패턴입니다.' },
  { term: 'Abstract Factory (추상 팩토리)', category: '디자인 패턴', definition: '서로 연관된 객체 제품군을 생성하는 인터페이스를 제공해 호환되는 제품 조합을 만들게 하는 패턴입니다.' },
  { term: 'Adapter (어댑터)', category: '디자인 패턴', definition: '호환되지 않는 기존 객체의 인터페이스를 클라이언트가 기대하는 형태로 변환하는 구조 패턴입니다.' },
  { term: 'Observer (옵저버)', aliases: ['옵서버', '관찰자 패턴'], category: '디자인 패턴', definition: '한 객체의 상태 변화가 그 객체를 구독한 여러 객체에 자동으로 전달되도록 하는 패턴입니다.' },
  { term: 'Strategy (전략)', category: '디자인 패턴', definition: '같은 목적을 수행하는 알고리즘을 별도 객체로 캡슐화하고 실행 시 교체할 수 있게 하는 패턴입니다.' },
  { term: 'MVC 아키텍처', category: '아키텍처', definition: '모델·뷰·컨트롤러로 데이터·화면·입력 제어 책임을 분리하는 아키텍처 패턴입니다.' },
  { term: '계층형 아키텍처', category: '아키텍처', definition: '표현·업무·데이터와 같이 책임별 계층을 나누고 인접 계층을 통해 호출하는 구조입니다.' },
  { term: '파이프-필터 아키텍처', category: '아키텍처', definition: '필터가 데이터를 변환하고 파이프가 필터 사이의 결과를 전달하는 단계적 처리 구조입니다.' },
  { term: 'SAAM', category: '아키텍처 평가', definition: '시나리오를 사용해 변경 용이성 등 품질 속성과 아키텍처의 영향을 분석하는 평가 방법입니다.' },
  { term: 'ATAM', category: '아키텍처 평가', definition: '성능·보안·가용성 등 품질 속성 사이의 절충점과 위험을 분석하는 아키텍처 평가 방법입니다.' },
  { term: 'ADR', category: '아키텍처 평가', definition: '중요한 아키텍처 결정과 선택 이유, 대안과 결과를 기록해 설계 근거를 추적하는 문서입니다.' },
  { term: '운영 요구사항', aliases: ['운영'], category: '비기능 요구사항', definition: '운영 환경·배포·호환성·모니터링·백업·운영 절차와 관련된 조건을 정의합니다.' },
  { term: '자원 요구사항', aliases: ['자원'], category: '비기능 요구사항', definition: 'CPU·메모리·저장 공간·네트워크 대역폭·인력과 같은 필요한 자원과 사용 한계를 정의합니다.' },
  { term: '성능 요구사항', aliases: ['성능'], category: '비기능 요구사항', definition: '응답시간·처리량·동시 사용자·처리 주기와 같이 측정 가능한 성능 목표를 정의합니다.' },
  { term: '프로토타입', category: 'UI 설계', definition: '요구사항과 사용자 경험을 검증하기 위해 실제 제품의 일부 기능이나 화면을 빠르게 만든 모형입니다.' },
  { term: '타당성 조사', category: '요구사항', definition: '기술·경제·법률·운영 관점에서 제안된 시스템을 실제로 개발·운영할 수 있는지 검토하는 활동입니다.' },
];

const softwareDevelopmentItems = [
  { term: '스택 (Stack)', category: '자료구조', definition: '후입선출 방식으로 동작하며 마지막에 삽입된 데이터가 먼저 삭제되는 선형 자료구조입니다.' },
  { term: '큐 (Queue)', category: '자료구조', definition: '선입선출 방식으로 동작하며 먼저 삽입된 데이터가 먼저 삭제되는 선형 자료구조입니다.' },
  { term: '원형 큐', aliases: ['환형 큐', 'Circular Queue'], category: '자료구조', definition: '큐의 마지막 위치 다음을 처음 위치로 연결해 배열 공간을 순환해서 사용하는 자료구조입니다.' },
  { term: '연결 리스트', aliases: ['연결 목록', 'Linked List'], category: '자료구조', definition: '노드가 데이터와 다음 노드의 주소를 가지고 포인터로 연결되는 동적 선형 자료구조입니다.' },
  { term: '이진 트리 순회', aliases: ['트리 순회', 'Binary Tree Traversal'], category: '자료구조', definition: '각 노드가 최대 두 자식을 갖는 트리의 모든 노드를 전위·중위·후위·레벨 순서 등 정해진 규칙으로 방문하는 알고리즘입니다.' },
  { term: '해싱 (Hashing)', category: '자료구조', definition: '키를 해시 함수로 변환해 저장 위치를 계산하고 평균적으로 빠르게 검색하는 기법입니다.' },
  { term: '단위 테스트', aliases: ['Unit Test', '단위 시험'], category: '테스트', definition: '함수·클래스·모듈과 같은 가장 작은 단위의 동작을 독립적으로 검증하는 테스트입니다.' },
  { term: '통합 테스트', aliases: ['Integration Test', '통합 시험'], category: '테스트', definition: '여러 모듈을 결합한 뒤 인터페이스와 상호작용에 문제가 없는지 검증하는 테스트입니다.' },
  { term: '시스템 테스트', aliases: ['System Test', '시스템 시험'], category: '테스트', definition: '완성된 시스템이 전체 요구사항과 기능·비기능 조건을 만족하는지 검증하는 테스트입니다.' },
  { term: '인수 테스트', aliases: ['Acceptance Test', '인수 시험'], category: '테스트', definition: '사용자나 고객이 실제 업무 관점에서 시스템을 받아들일 수 있는지 확인하는 테스트입니다.' },
  { term: 'Stub (스텁)', category: '통합 테스트', definition: '하향식 통합 테스트에서 아직 구현되지 않은 하위 모듈을 대신하는 테스트용 모듈입니다.' },
  { term: 'Driver (드라이버)', category: '통합 테스트', definition: '상향식 통합 테스트에서 하위 모듈을 호출하고 결과를 확인하기 위해 사용하는 테스트용 모듈입니다.' },
  { term: '블랙박스 테스트', aliases: ['Black Box Test', '블랙박스 테스팅'], category: '테스트 기법', definition: '소스 코드 내부 구조를 보지 않고 입력과 기대 출력의 관계를 기준으로 검증하는 테스트입니다.' },
  { term: '동치 분할', aliases: ['동등 분할', '동등 분할 테스트', '동치 분할 테스트', 'Equivalence Partitioning'], category: '블랙박스 테스트', definition: '같은 처리 결과가 예상되는 입력 범위를 동등한 클래스로 나누고 대표값을 테스트하는 기법입니다.' },
  { term: '경계값 분석', aliases: ['경계값 분석 기법', 'Boundary Value Analysis', 'BVA'], category: '블랙박스 테스트', definition: '입력 범위의 경계와 경계 주변 값을 선택해 오류가 발생하기 쉬운 지점을 검증하는 기법입니다.' },
  { term: '의사결정 테이블 테스트', aliases: ['결정 테이블 테스트', '결정 테이블', '의사결정 테이블', 'Decision Table Testing'], category: '블랙박스 테스트', definition: '조건과 그 조합에 따른 행동 결과를 표로 만들어 복합 업무 규칙을 검증하는 기법입니다.' },
  { term: '상태 전이 테스트', category: '블랙박스 테스트', definition: '시스템의 상태와 이벤트에 따른 전이 및 전이 결과를 바탕으로 테스트하는 기법입니다.' },
  { term: '문장 커버리지', aliases: ['구문 커버리지', 'Statement Coverage'], category: '화이트박스 테스트', definition: '프로그램의 모든 실행 문장이 최소 한 번 이상 실행되었는지를 측정하는 기준입니다.' },
  { term: '분기 커버리지', aliases: ['결정 커버리지', 'Branch Coverage', 'Decision Coverage'], category: '화이트박스 테스트', definition: '각 조건문이나 분기의 참·거짓 결과가 모두 실행되었는지를 측정하는 기준입니다.' },
  { term: '조건 커버리지', aliases: ['Condition Coverage'], category: '화이트박스 테스트', definition: '복합 조건식을 구성하는 각각의 기본 조건이 참과 거짓을 모두 갖는지 측정하는 기준입니다.' },
  { term: 'MC/DC', aliases: ['변경 조건 결정 커버리지', '수정 조건 결정 커버리지', 'Modified Condition Decision Coverage'], category: '화이트박스 테스트', definition: '각 기본 조건이 다른 조건과 무관하게 전체 결정 결과에 독립적인 영향을 주는지 검증하는 기준입니다.' },
  { term: '테스트 오라클', aliases: ['Test Oracle'], category: '테스트', definition: '테스트 실행 결과가 올바른지 판단하기 위한 기준이나 판정 방법입니다.' },
  { term: '테스트 케이스', aliases: ['Test Case'], category: '테스트', definition: '테스트 조건·데이터·절차·예상 결과·환경·판정 기준을 묶어 정의한 실행 단위입니다.' },
  { term: '회귀 테스트', aliases: ['Regression Test', '리그레션 테스트'], category: '테스트', definition: '변경이나 결함 수정 이후 기존 기능이 손상되지 않았는지 다시 확인하는 테스트입니다.' },
  { term: '정적 분석', aliases: ['Static Analysis', '정적 코드 분석'], category: '품질', definition: '프로그램을 실행하지 않고 소스 코드와 구조를 분석해 오류·취약점·규칙 위반을 찾는 활동입니다.' },
  { term: '인스펙션', aliases: ['Inspection', '공식 검토', '인스펙션 기법'], category: '품질', definition: '정해진 역할·절차·체크리스트에 따라 산출물의 결함을 체계적으로 찾는 공식 검토 활동입니다.' },
  { term: 'CMMI', category: '프로세스 품질', definition: '조직의 소프트웨어 개발 프로세스 성숙도를 초기·관리·정의·정량적 관리·최적화 단계로 평가하는 모델입니다.' },
  { term: '베이스라인', aliases: ['Baseline', '기준선'], category: '형상관리', definition: '검토와 승인을 거쳐 이후 변경의 기준이 되는 형상 항목의 고정된 상태입니다.' },
  { term: '버전 관리', category: '형상관리', definition: '소스와 문서의 변경 이력을 기록하고 이전 상태 복원과 협업 병합을 지원하는 관리 활동입니다.' },
  { term: '제품 소프트웨어 패키징', category: '패키징', definition: '실행 파일·라이브러리·설정·문서와 설치·배포 절차를 사용자가 이용할 수 있는 형태로 묶는 활동입니다.' },
  { term: '롤백 (Rollback)', category: '배포', definition: '새 버전에 문제가 발생했을 때 안정적으로 검증된 이전 버전으로 되돌리는 배포 대응입니다.' },
  { term: 'DRM', category: '패키징', definition: '디지털 콘텐츠의 사용 권한과 복제·배포를 통제하는 기술과 관리 체계입니다.' },
  { term: '리팩터링', category: '유지보수', definition: '외부 동작은 유지하면서 중복 제거·함수 분리 등 내부 구조와 코드 품질을 개선하는 작업입니다.' },
  { term: '역공학', category: '유지보수', definition: '기존 코드나 실행 파일을 분석해 설계·구조·요구사항 정보를 추출하는 작업입니다.' },
  { term: 'EAI', category: '통합 구현', definition: '서로 다른 애플리케이션과 시스템을 연결해 데이터와 업무 흐름을 통합하는 기술과 구조입니다.' },
];

const databaseItems = [
  { term: '스키마 (Schema)', category: '데이터베이스 개념', definition: '데이터베이스의 구조·제약조건·관계와 같은 논리적 설계 전체를 정의한 명세입니다.' },
  { term: '릴레이션 (Relation)', category: '관계형 모델', definition: '행과 열로 구성된 테이블 형태의 관계형 데이터 구조입니다.' },
  { term: '튜플 (Tuple)', category: '관계형 모델', definition: '릴레이션에서 하나의 행을 의미하며 하나의 데이터 레코드에 해당합니다.' },
  { term: '애트리뷰트 (Attribute)', aliases: ['속성', '어트리뷰트'], category: '관계형 모델', definition: '릴레이션에서 하나의 열을 의미하며 데이터가 가지는 속성이나 항목에 해당합니다.' },
  { term: '도메인 (Domain)', category: '관계형 모델', definition: '하나의 애트리뷰트가 가질 수 있는 원자값의 범위와 형식을 정의한 집합입니다.' },
  { term: '기본키 (Primary Key)', category: '키와 무결성', definition: '후보키 중 대표로 선택하여 각 튜플을 식별하는 키이며, 구성 속성의 NULL과 키값의 중복을 허용하지 않습니다.' },
  { term: '후보키 (Candidate Key)', category: '키와 무결성', definition: '튜플을 유일하게 식별할 수 있는 최소성을 가진 속성 또는 속성 집합입니다.' },
  { term: '외래키 (Foreign Key)', category: '키와 무결성', definition: '같은 테이블 또는 다른 테이블의 기본키나 참조 가능한 유일키를 가리켜 데이터 사이의 관계를 표현하는 키입니다.' },
  { term: '개체 무결성', aliases: ['Entity Integrity', '개체 무결성 제약조건'], category: '무결성', definition: '기본키는 NULL이 될 수 없고 릴레이션 안에서 유일해야 한다는 제약입니다.' },
  { term: '참조 무결성', aliases: ['Referential Integrity', '참조 무결성 제약조건'], category: '무결성', definition: '외래키 값이 참조 대상 키에 존재하도록 하는 제약입니다. NULL 허용 여부는 별도 제약에 따르며 NULL이 허용된 단일 열 외래키는 NULL일 수도 있습니다.' },
  { term: 'ERD', category: '논리 설계', definition: '개체·속성·관계와 카디널리티를 그림으로 표현하는 엔터티 관계 다이어그램입니다.' },
  { term: '카디널리티 (Cardinality)', category: '논리 설계', definition: '관계형 데이터 모델에서 현재 릴레이션에 포함된 튜플, 즉 행의 개수입니다. 속성인 열의 개수를 뜻하는 차수와 구별합니다.' },
  { term: '차수 (Degree)', category: '관계형 모델', definition: '릴레이션을 구성하는 애트리뷰트의 개수입니다.' },
  { term: '정규화', aliases: ['Normalization'], category: '정규화', definition: '데이터 중복과 갱신 이상을 줄이기 위해 함수 종속에 따라 릴레이션을 분해하는 과정입니다.' },
  { term: '제1정규형 (1NF)', aliases: ['1정규형'], category: '정규화', definition: '릴레이션의 모든 속성이 원자값만 갖고 반복 그룹이나 다중값을 갖지 않는 상태입니다.' },
  { term: '제2정규형 (2NF)', aliases: ['2정규형'], category: '정규화', definition: '1NF를 만족하고 어떤 후보키에도 포함되지 않는 비주요 속성이 모든 후보키에 완전 함수 종속되어 부분 함수 종속이 없는 상태입니다.' },
  { term: '제3정규형 (3NF)', aliases: ['3정규형'], category: '정규화', definition: '모든 비자명 함수 종속 X→A에서 X가 슈퍼키이거나 A가 어떤 후보키에 포함되는 주요 속성인 상태입니다. 비주요 속성의 이행적 종속을 제거하는 단계로 설명합니다.' },
  { term: 'BCNF', aliases: ['보이스 코드 정규형', 'Boyce Codd Normal Form'], category: '정규화', definition: '모든 비자명 함수 종속 X→Y에서 결정자 X가 슈퍼키인 정규형입니다. 3NF와 달리 오른쪽이 주요 속성인 예외를 허용하지 않습니다.' },
  { term: '제4정규형 (4NF)', category: '정규화', definition: '모든 비자명 다치 종속 X↠Y에서 결정자 X가 슈퍼키인 정규형입니다. 슈퍼키가 아닌 결정자에 대한 독립적인 다중값 사실을 분리하며, 자명한 다치 종속까지 모두 없앤다는 뜻은 아닙니다.' },
  { term: '제5정규형 (5NF)', category: '정규화', definition: '모든 조인 종속이 후보키로부터 유도되도록 분해된 정규형입니다.' },
  { term: '관계대수', aliases: ['Relational Algebra'], category: '데이터 조작', definition: '릴레이션을 입력으로 받아 새로운 릴레이션을 결과로 만드는 절차적 질의 언어입니다.' },
  { term: 'SELECT', category: 'SQL', definition: '테이블에서 조건에 맞는 행과 열을 조회하는 SQL 명령입니다.' },
  { term: 'GROUP BY', category: 'SQL', definition: '같은 값을 가진 행을 그룹으로 묶어 집계 함수와 함께 결과를 만드는 SQL 절입니다.' },
  { term: 'HAVING', category: 'SQL', definition: 'GROUP BY로 만들어진 그룹에 집계 조건을 적용하는 SQL 절입니다.' },
  { term: 'JOIN', category: 'SQL', definition: '공통 열이나 조인 조건을 이용해 둘 이상의 테이블을 결합하는 SQL 연산입니다.' },
  { term: '서브쿼리', aliases: ['하위 질의', '부질의', '부분 질의', 'Subquery'], category: 'SQL', definition: 'SQL 문 안에 포함된 또 다른 SELECT 문으로 비교값이나 대상 집합을 제공합니다.' },
  { term: '뷰 (View)', category: '데이터베이스 객체', definition: '하나 이상의 테이블에서 필요한 열과 행만 정의한 가상 테이블입니다.' },
  { term: '인덱스 (Index)', category: '물리 설계', definition: '검색 키와 레코드 위치를 구조화해 조회 속도를 높이는 데이터베이스 객체입니다.' },
  { term: '트랜잭션', aliases: ['Transaction'], category: '트랜잭션', definition: '데이터베이스에서 하나의 논리적 작업 단위로 처리되는 연산의 묶음입니다.' },
  { term: 'ACID', category: '트랜잭션', definition: '원자성·일관성·격리성·지속성으로 트랜잭션의 신뢰성을 설명하는 특성입니다.' },
  { term: '격리 수준', category: '동시성 제어', definition: '동시에 실행되는 트랜잭션이 서로의 중간 결과를 어느 정도까지 볼 수 있는지 정하는 기준입니다.' },
  { term: '프로시저 (Procedure)', category: '프로시저 SQL', definition: '미리 작성한 SQL과 제어문을 이름으로 저장하고 호출해 반복 업무를 처리하는 객체입니다.' },
  { term: '트리거 (Trigger)', category: '프로시저 SQL', definition: '특정 테이블에 삽입·수정·삭제 같은 이벤트가 발생할 때 자동으로 실행되는 객체입니다.' },
  { term: '백업 (Backup)', category: '복구', definition: '장애나 데이터 손실에 대비해 데이터를 별도의 저장 매체에 복사해 보관하는 활동입니다.' },
  { term: 'OLAP', category: '분석', definition: '다차원 데이터 분석과 집계, 드릴다운을 지원하는 온라인 분석 처리 방식입니다.' },
];

const systemsItems = [
  { term: '운영체제', category: '운영체제', definition: 'CPU·메모리·파일·입출력 같은 컴퓨터 자원을 관리하고 응용 프로그램 실행 환경을 제공하는 시스템 소프트웨어입니다.' },
  { term: '커널 (Kernel)', category: '운영체제', definition: '운영체제의 핵심 부분으로 프로세스·메모리·장치 등 하드웨어 자원을 직접 관리합니다.' },
  { term: '쉘 (Shell)', category: '운영체제', definition: '사용자의 명령을 해석하고 운영체제의 기능을 실행하게 하는 명령 인터페이스입니다.' },
  { term: '프로세스', category: '운영체제', definition: '실행 중인 프로그램으로 운영체제가 자원을 할당하고 상태를 관리하는 기본 단위입니다.' },
  { term: 'PCB', category: '운영체제', definition: '프로세스 상태·프로그램 카운터·레지스터·스케줄링 정보 등을 저장하는 프로세스 제어 블록입니다.' },
  { term: '문맥 교환', category: '운영체제', definition: '현재 프로세스의 상태를 저장하고 다른 프로세스의 상태를 복원해 CPU 실행 대상을 바꾸는 과정입니다.' },
  { term: 'FCFS', aliases: ['선입선출 스케줄링', 'FIFO', 'First Come First Served'], category: '스케줄링', definition: '먼저 도착한 프로세스부터 CPU를 할당하는 비선점형 스케줄링 알고리즘입니다.' },
  { term: 'SJF', aliases: ['Shortest Job First', '최단 작업 우선'], category: '스케줄링', definition: '실행 시간이 가장 짧은 프로세스를 선택하는 비선점형 스케줄링 알고리즘입니다.' },
  { term: 'SRTF', aliases: ['SRT', 'Shortest Remaining Time', 'Shortest Remaining Time First', '최단 잔여 시간 우선', '최소 잔여 시간 우선'], category: '스케줄링', definition: '남은 CPU 실행 시간이 가장 짧은 프로세스를 고릅니다. 새 작업의 실행 시간이 현재 작업의 남은 시간보다 짧으면 새 작업이 CPU를 선점합니다.' },
  { term: 'Round Robin', aliases: ['RR', '라운드 로빈'], category: '스케줄링', definition: '각 프로세스에 동일한 시간 할당량을 순환적으로 제공하는 선점형 스케줄링 알고리즘입니다.' },
  { term: '교착 상태', category: '운영체제', definition: '프로세스들이 자원을 가진 채 서로의 자원을 기다려 영원히 진행하지 못하는 상태입니다.' },
  { term: '페이징', category: '메모리 관리', definition: '논리 주소 공간을 고정 크기의 페이지로, 물리 메모리를 프레임으로 나누어 관리하는 기법입니다.' },
  { term: 'LRU', aliases: ['Least Recently Used'], category: '메모리 관리', definition: '페이지 교체 시 가장 오랫동안 사용되지 않은 페이지를 선택하는 알고리즘입니다.' },
  { term: 'IPC', category: '프로세스 통신', definition: '프로세스 사이에서 데이터를 교환하고 실행을 동기화하기 위한 통신 방식의 총칭입니다.' },
  { term: 'ARP', category: '네트워크', definition: '같은 네트워크에서 IP 주소에 대응하는 MAC 주소를 알아내는 프로토콜입니다.' },
  { term: 'RARP', category: '네트워크', definition: 'MAC 주소를 이용해 자신의 IP 주소를 알아내는 프로토콜입니다.' },
  { term: 'ICMP', category: '네트워크', definition: 'IP 통신의 오류와 진단 정보를 전달하는 네트워크 계층 제어용 프로토콜입니다.' },
  { term: 'IGMP', category: '네트워크', definition: '호스트와 라우터 사이에서 멀티캐스트 그룹의 가입·탈퇴를 관리하는 프로토콜입니다.' },
  { term: 'OSPF', category: '라우팅', definition: 'IPv4에서 IP 프로토콜 번호 89를 사용합니다. 링크 상태를 공유하고 다익스트라 알고리즘으로 누적 비용이 가장 작은 경로를 찾는 내부 라우팅 프로토콜입니다.' },
  { term: 'TCP', category: '전송 프로토콜', definition: '연결 지향·신뢰성·순서 보장·흐름 제어를 제공하는 전송 계층 프로토콜입니다.' },
  { term: 'UDP', category: '전송 프로토콜', definition: '연결 설정 없이 빠르게 데이터그램을 전달하며 신뢰성·순서 보장을 기본 제공하지 않는 프로토콜입니다.' },
  { term: 'HDLC', category: '데이터 링크', definition: '동기식 비트 지향 방식으로 프레임 전송과 오류·흐름 제어를 수행하는 데이터 링크 프로토콜입니다.' },
  { term: 'Hamming Code', aliases: ['해밍 코드', '해밍 부호'], category: '오류 제어', definition: '1, 2, 4, 8처럼 2의 거듭제곱 위치에 검사 비트를 놓고, 검사 결과의 조합으로 단일 비트 오류의 위치를 찾아 정정하는 코드입니다.' },
  { term: 'CRC', aliases: ['순환 중복 검사', '순환 중복 검사 코드', 'Cyclic Redundancy Check'], category: '오류 제어', definition: '다항식으로 나눈 나머지를 이용해 전송 데이터의 오류를 검출하는 방식입니다.' },
  { term: 'CIA Triad', category: '보안', definition: '기밀성·무결성·가용성으로 정보보호의 핵심 보안 목표를 나타내는 모델입니다.' },
  { term: 'ISMS', category: '보안 관리', definition: '조직의 정보보호 정책·위험관리·보호대책·점검·개선을 체계적으로 운영하는 관리체계입니다.' },
  { term: 'OTP', category: '인증', definition: '한 번 사용하거나 짧은 시간 동안만 유효해 재사용 공격을 줄이는 일회용 비밀번호입니다.' },
  { term: 'OAuth', category: '인증', definition: '사용자의 비밀번호를 공유하지 않고 다른 서비스의 자원 접근 권한을 위임하는 표준입니다.' },
  { term: 'SSO', aliases: ['Single Sign On', '싱글 사인온', '통합 인증'], category: '인증', definition: '한 번 인증한 사용자가 여러 관련 서비스에 다시 로그인하지 않고 접근하게 하는 통합 인증 방식입니다.' },
  { term: '세션 하이재킹', aliases: ['Session Hijacking', '세션 탈취'], category: '보안 공격', definition: '공격자가 인증된 사용자의 세션 ID나 쿠키를 탈취해 사용자로 위장하는 공격입니다.' },
  { term: '워터링 홀', aliases: ['워터링 홀 공격', 'Watering Hole', 'Watering Hole Attack'], category: '보안 공격', definition: '공격 대상이 자주 방문하는 웹사이트를 미리 감염시켜 방문자를 공격하는 방식입니다.' },
  { term: '방화벽 (Firewall)', category: '보안 시스템', definition: '미리 정한 규칙에 따라 네트워크 트래픽을 허용하거나 차단하는 보안 장비·소프트웨어입니다.' },
  { term: 'RAID', category: '시스템 운영', definition: '여러 디스크를 묶어 성능·용량·장애 허용성을 높이는 디스크 구성 기술입니다.' },
  { term: 'HDFS', category: '분산 처리', definition: '대용량 파일을 여러 노드에 블록 단위로 분산 저장하고 복제하는 분산 파일 시스템입니다.' },
  { term: 'MapReduce', category: '분산 처리', definition: '대용량 데이터를 Map 단계에서 분할 처리하고 Reduce 단계에서 결과를 집계하는 분산 처리 모델입니다.' },
];

const originalQuestions = [
  ...buildQuestions('design', '소프트웨어 설계', softwareDesignItems),
  ...buildQuestions('development', '소프트웨어 개발', softwareDevelopmentItems),
  ...buildQuestions('database', '데이터베이스 구축', databaseItems),
  ...buildQuestions('systems', '정보시스템 구축관리', systemsItems),
];
const revised = reviseExamQuestions(originalQuestions, 'exam');
const diversified = diversifyWrittenQuestions(revised.questions);
export const practiceQuestions = diversified.questions;
export const previousPracticeQuestions = [...revised.previous, ...diversified.previous];
