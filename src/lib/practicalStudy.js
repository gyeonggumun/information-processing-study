import { lessonById, practicalStudy } from '../data/practicalStudy';

// 원본 카드와 ID는 즐겨찾기, 개인 요약 및 기존 PDF용으로 유지한다.
const focus = {
  'advanced-uml-and-solid--g3-p1': {
    terms: ['팬인', '팬아웃'],
    question: '화살표가 모듈 안으로 들어오는가, 밖으로 나가는가?',
    rule: '호출 관계도에서는 화살표의 방향별로 연결된 모듈 수를 셉니다.',
  },
  'test-cases-coverage-and-eai--g2-p1': {
    terms: ['스텁', '드라이버'],
    question: '아직 구현되지 않은 쪽이 호출자일까, 호출되는 모듈일까?',
    rule: '하향식은 상위에서 시작하므로 하위 대역이 필요하고, 상향식은 하위부터 시험하므로 호출자가 필요합니다.',
  },
  'application-testing--g3-p1': {
    terms: ['문장 커버리지', '분기 커버리지', '조건 커버리지', '조건/결정 커버리지', '변경 조건/결정 커버리지'],
    question: '실행하지 않은 문장이나 거치지 않은 분기가 남았을까?',
    rule: '커버리지(%)는 실제로 확인한 항목 수를 전체 대상 수로 나누고 100을 곱합니다.',
  },
  'application-testing--g4-p1': {
    terms: ['검증과 확인', '인스펙션', '강도 테스트', '회복 테스트', '성능 테스트', '테스트 도구와 프레임워크'],
    question: '실행 전에 발견할 수 있는 결함인가, 실행 결과를 확인해야 하는가?',
    rule: '정적 테스트는 산출물과 코드를 검토하고 동적 테스트는 프로그램을 실행해 동작을 확인합니다.',
  },
  'physical-database-design--g3-p1': {
    terms: ['반정규화'],
    question: '중복을 허용해 줄이려는 비용은 무엇일까?',
    rule: '정규화는 중복과 이상 현상을 줄이고, 반정규화는 조회 비용을 줄이기 위해 일부 중복을 허용합니다.',
  },
};

const additions = {
  'sorting-and-data-structures--g2-p1': [
    ['원형 큐', '배열의 마지막 칸 뒤를 첫 칸으로 연결해 빈 공간을 재사용합니다.', 'front와 rear가 현재 원소를 가리키는지 다음 위치를 가리키는지 코드에서 확인합니다.', '길이 5에서 rear가 4라면 (4 + 1) % 5로 다음 위치는 0입니다.'],
  ],
  'relational-model-and-keys--g1-p1': [
    ['릴레이션 인스턴스', '특정 시점에 한 릴레이션에 들어 있는 튜플 전체입니다.', '열의 정의인 스키마와 달리 새 행을 넣거나 지우면 인스턴스가 달라집니다.', '학생 5명이 등록돼 있으면 다섯 행의 집합이 인스턴스이고, 그 개수 5가 카디널리티입니다.'],
  ],
  'relational-model-and-keys--g2-p1': [
    ['대체키 (Alternate Key)', '후보키 중 기본키로 채택하지 않은 키입니다.', '기본키를 고른 뒤 남은 후보키를 찾습니다.', '학번과 이메일이 각각 유일하고 필수인 상황에서 학번을 기본키로 정하면 이메일이 대체키입니다.'],
  ],
  'past-study-foreign-key-actions': [
    ['외래키 선언', 'FOREIGN KEY 뒤에 자식 열, REFERENCES 뒤에 부모 테이블과 참조 열을 적습니다.', 'CONSTRAINT 다음은 제약 조건의 이름입니다.', 'CONSTRAINT fk_dept FOREIGN KEY (dept_id) REFERENCES dept(id) ON DELETE CASCADE'],
  ],
  'sql-definition-manipulation-control--g1-p1': [
    ['행 삽입과 변경', '한 행을 직접 넣으면 VALUES, 조회한 행들을 옮기면 SELECT를 씁니다.', 'UPDATE 다음에는 대상 테이블을, SET 다음에는 바꿀 열과 값을 적습니다.', 'INSERT INTO score(id, point) VALUES (1, 80)으로 넣은 뒤 UPDATE score SET point = 90 WHERE id = 1로 수정합니다.'],
  ],
  'subnet-cidr-calculation--g2-p1': [
    ['프리픽스와 블록 크기', '마스크의 1 개수가 프리픽스입니다. 호스트 비트가 h개면 주소 수는 2의 h제곱입니다.', '일반적인 IPv4 서브넷에서는 네트워크와 브로드캐스트 두 주소를 뺍니다. /31과 /32에는 이 공식을 그대로 쓰지 않습니다.', '/26은 255.255.255.192입니다. 끝자리의 블록 크기는 256 − 192 = 64, 사용 가능한 호스트는 62개입니다.'],
  ],
  'network-protocol-details-and-error-control--g2-p1': [
    ['HDLC 제어 필드', 'I 프레임은 정보 전송, S 프레임은 수신 확인과 흐름 제어, U 프레임은 연결 설정과 해제 등에 사용합니다.', 'I는 정보, S는 감독, U는 비번호 프레임입니다.', '수신 준비 완료를 뜻하는 RR은 S 프레임입니다.'],
    ['NRM (정규 응답 모드)', '종국이 주국의 허가를 받은 뒤에 전송하는 불균형 모드입니다.', 'ARM은 허가 없이 종국이 전송할 수 있고 ABM에서는 양쪽이 대등합니다.', '주국의 폴링에 응답할 때만 데이터를 보낸다면 NRM입니다.'],
  ],
  'java-exceptions-overloading-and-trace--g2-p1': [
    ['null과 오버로딩', 'null은 참조 타입 인자에 전달할 수 있으며 적용 가능한 메서드 중 가장 구체적인 쪽을 고릅니다.', '서로 관련 없는 두 타입이 똑같이 적용되면 컴파일 오류가 날 수 있습니다.', 'f(Object)와 f(String) 중 f(null)은 f(String)을 고릅니다. 그 안에서 인자의 length()를 호출하면 NullPointerException이 발생합니다.'],
  ],
  'uml-modeling--g1-p1': [
    ['UML 구성 요소', '사물은 모델의 대상, 관계는 대상 간 연결, 다이어그램은 이를 시각화한 그림입니다.', '클래스는 속성과 연산을 정의하고 인터페이스는 외부에 제공할 연산을 규정합니다.', '결제 클래스가 결제 수단 인터페이스를 구현한다면, 두 사물 사이를 실체화 관계로 연결합니다.'],
  ],
  'review-cryptographic-algorithms--g1-p1': [
    ['IDEA (아이디어)', '64비트 블록과 128비트 키를 쓰는 대칭키 암호입니다.', '블록 길이가 같은 알고리즘은 키 길이를 함께 비교합니다.', '64비트 블록과 128비트 키를 조합해 기억하세요.'],
    ['Skipjack (스킵잭)', '64비트 블록과 80비트 키를 사용하는 구형 대칭키 암호입니다.', '시험에서는 IDEA와 키 길이를 비교합니다.', '블록은 IDEA와 같고 키는 48비트 짧습니다.'],
  ],
  'review-social-and-targeted-attacks--g1-p1': [
    ['SBOM (소프트웨어 자재 명세서)', '제품을 구성하는 소프트웨어와 버전, 의존 관계의 목록입니다.', '구성 요소를 파악하는 자료입니다. 취약점이나 공격의 이름과 구별하세요.', '특정 라이브러리 버전에 문제가 발견되면 SBOM에서 그 버전을 포함한 제품을 찾습니다.'],
  ],
  'python-functions-classes-and-copy--g1-p1': [
    ['자료형에 따른 분기', 'type(x)는 값의 실제 자료형을 돌려줍니다.', '함수에 들어온 값마다 어떤 조건이 참인지 먼저 적고 해당 분기의 반환값만 계산합니다.', 'type(3)은 int이고 type("3")은 str이므로 같은 숫자처럼 보여도 실행되는 분기가 다릅니다.'],
    ['가변 기본 인자', '기본값으로 만든 리스트는 다음 호출에도 같은 객체가 쓰입니다.', '호출마다 새 목록이 필요하면 기본값을 None으로 두고 함수 안에서 빈 리스트를 만듭니다.', '기본 목록에 하나씩 추가하면 첫 호출 후 [1], 다음 호출 후 [1, 2]가 됩니다. 새 목록을 직접 넘기면 그 목록만 바뀝니다.'],
  ],
  'arrays-strings-and-matrices--g3-p1': [
    ['행 참조 공유', 'Java와 Python에서 행을 직접 대입하면 두 위치가 한 행을 가리킬 수 있습니다.', '같은 행의 원소를 고치는 것과 한쪽에 새 행을 대입하는 것을 구분합니다.', 'a[1] = a[0] 다음에 a[1][0]을 7로 고치면 a[0][0]도 7입니다.'],
  ],
};

export function studyLesson(material) {
  const lesson = lessonById.get(material.id);
  if (!lesson) return material;
  const { id, detail } = material;
  const selection = focus[id];
  const original = detail.groups[0];
  const patterns = selection
    ? original.patterns.filter(([term]) => selection.terms.includes(term.split(' (')[0]))
    : [...(additions[id] ?? []), ...original.patterns];
  const group = selection
    ? { ...original, name: lesson.title, memory: selection.rule, question: selection.question, patterns }
    : { ...original, patterns };
  return {
    ...material, ...lesson, points: patterns.map(([term]) => term),
    detail: {
      ...detail, groups: [group],
      ...(selection && {
        definition: selection.rule, quickDescription: selection.rule, memoryTip: selection.question,
        concept: patterns[0][3] || patterns[0][1],
      }),
    },
  };
}

export function studyCards(subject, filter = '전체') {
  const byId = new Map(subject.materials.map(material => [material.id, material]));
  const lessons = practicalStudy[subject.id]
    .filter(({ topic }) => filter === '전체' || filter === '반복 출제' || filter === topic)
    .flatMap(({ topic, lessons }) => lessons.map(item => ({ ...item, topic })));
  const visible = filter === '반복 출제'
    ? lessons.filter(item => item.roundCount >= 2).sort((a, b) => b.roundCount - a.roundCount)
    : lessons;
  return visible.map(item => ({ ...byId.get(item.id), ...item }));
}
