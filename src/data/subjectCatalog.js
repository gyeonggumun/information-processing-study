export const subjectCatalog = {
  'software-design': {
    id: 'software-design',
    short: '소프트웨어 설계',
    description: '요구사항, UML, 설계 원칙, 디자인 패턴',
    color: 'blue',
  },
  'software-development': {
    id: 'software-development',
    short: '소프트웨어 개발',
    description: '자료구조, 테스트, 형상관리, 애플리케이션 테스트',
    color: 'violet',
  },
  database: {
    id: 'database',
    short: '데이터베이스 구축',
    description: '관계 데이터베이스, SQL, 정규화, 트랜잭션',
    color: 'cyan',
  },
  programming: {
    id: 'programming',
    short: '프로그래밍 언어 활용',
    description: 'C, Java, Python 코드 해석과 실행 결과',
    color: 'orange',
  },
  systems: {
    id: 'systems',
    short: '정보시스템 구축 관리',
    description: '네트워크, 보안, 시스템 운영, 신기술',
    color: 'green',
  },
};

export const subjectLinks = Object.values(subjectCatalog);
