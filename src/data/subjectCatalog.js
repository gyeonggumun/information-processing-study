export const subjectCatalog = {
  'software-design': {
    id: 'software-design',
    short: '소프트웨어 설계',
    description: '디자인 패턴, 응집도와 결합도, UML, 요구사항과 시스템 연계',
    color: 'blue',
  },
  'software-development': {
    id: 'software-development',
    short: '소프트웨어 개발',
    description: '블랙박스 테스트, 커버리지 계산, 통합 테스트, 형상관리와 자료구조',
    color: 'violet',
  },
  database: {
    id: 'database',
    short: '데이터베이스 구축',
    description: 'SQL 실행 결과, 키와 무결성, 정규화, 관계대수와 회복',
    color: 'cyan',
  },
  programming: {
    id: 'programming',
    short: '프로그래밍 언어 활용',
    description: 'C 포인터, Java 상속, Python 컬렉션과 코드 실행 추적',
    color: 'orange',
  },
  systems: {
    id: 'systems',
    short: '정보시스템 구축 관리',
    description: '서브넷과 CPU 스케줄링 계산, 라우팅, 접근 통제와 보안 위협',
    color: 'green',
  },
};

export const subjectLinks = Object.values(subjectCatalog);
