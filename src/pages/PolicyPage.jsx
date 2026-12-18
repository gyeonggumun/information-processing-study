import { Link } from 'react-router-dom';
import { supportEmail } from '../lib/supportContact';
import '../styles/policy.css';

function PrivacyPolicy() {
  return <>
    <section>
      <h2>처리하는 개인정보와 이용 목적</h2>
      <ul>
        <li>Google 계정 식별자, 이메일, 기본 프로필 정보와 직접 입력한 닉네임을 계정 생성, 로그인, 본인 계정 식별에 사용합니다.</li>
        <li>문항 식별자, 채점 결과, 제출 시각과 즐겨찾기·실기 요약 설정을 저장해 풀이 기록, 복습, 통계 기능을 제공합니다.</li>
        <li>최근 활동 시각과 로그인 세션 식별 정보를 계정 보안, 동시 접속 관리, 휴면 계정 처리에 사용합니다.</li>
        <li>사이트 문의의 제목, 본문, 답변과 문의 이메일의 발신 주소, 본문을 문의 처리와 답변에 사용합니다.</li>
      </ul>
    </section>
    <section>
      <h2>보유·삭제 기준</h2>
      <p>계정과 연결된 학습 기록·사이트 문의는 계정 삭제 시 함께 삭제합니다. 탈퇴를 신청했다면 7일 이내에 다시 로그인해 신청을 취소할 수 있습니다. 탈퇴 신청 후 7일이 지나거나 90일간 접속이 없으면 계정이 삭제 대상이 됩니다.</p>
      <p>이메일로 접수한 문의와 답변은 답변 완료일부터 90일간 보관한 뒤 삭제합니다.</p>
    </section>
    <section>
      <h2>서비스 제공에 이용하는 외부 서비스</h2>
      <ul>
        <li>Google의 계정 인증 기능을 사용합니다. 로그인 시 Google이 전달한 기본 계정 정보를 회원 인증에 사용합니다.</li>
        <li>이메일 문의의 접수와 답변에는 Google Gmail을 사용합니다.</li>
        <li>Supabase로 로그인 세션과 계정·학습 데이터를 관리합니다. 운영 프로젝트의 주 데이터베이스 리전은 대한민국 서울입니다.</li>
        <li>Vercel을 통해 웹 페이지와 파일을 전송하며, 웹 호스팅 과정에서 요청 처리 및 서비스 운영에 필요한 접속 정보가 처리될 수 있습니다.</li>
      </ul>
    </section>
    <section>
      <h2>브라우저에 저장하는 정보</h2>
      <p>브라우저 저장소를 사용해 로그인 세션을 유지하고, 탭 사이에 풀이 기록 갱신과 로그아웃 안내를 전달합니다. 브라우저에서 사이트 데이터를 지우면 다시 로그인이 필요할 수 있습니다.</p>
    </section>
    <section>
      <h2>개인정보 보호책임자 및 권리 행사</h2>
      <p>프로필 편집에서 닉네임을 변경하거나 탈퇴를 신청할 수 있습니다. 개인정보 열람·정정·삭제 요청은 운영 문의 이메일로 접수합니다. 요청을 처리하기 위해 본인 확인을 요청할 수 있습니다.</p>
      <p>개인정보 보호책임자 문경구</p>
      <p>문의 이메일 <a href={`mailto:${supportEmail}`}>{supportEmail}</a></p>
    </section>
  </>;
}

function TermsOfUse() {
  return <>
    <section>
      <h2>서비스와 계정</h2>
      <p>정처기학습 플랫폼은 정보처리기사 실기 학습 자료, 연습 문제, 풀이 기록과 복습 기능을 제공하는 개인 운영 서비스입니다. 학습 기록을 저장하려면 본인의 Google 계정으로 로그인하고 닉네임을 설정해야 합니다.</p>
      <p>일부 기능은 계정에 부여된 이용 등급에 따라 제공됩니다. 로그인 세션 보호를 위해 새 기기에서 로그인하면 이전 기기의 접속이 종료될 수 있습니다.</p>
    </section>
    <section>
      <h2>학습 자료와 이용</h2>
      <p>서비스에는 개념 정리, 자체 제작 연습 문제, 공개 자료를 참고한 복원·변형 문제가 포함됩니다. 복원 자료에는 출처와 이용 조건을 표시합니다. 시험 일정과 공식 시험 안내는 시행기관의 공지를 확인해 주세요.</p>
      <p>외부 자료를 공유하거나 다시 사용할 때는 해당 자료의 라이선스를 따라야 합니다. 문항·정답·해설에 오류가 있으면 문의하기에서 해당 화면이나 문항 정보를 알려주세요.</p>
    </section>
    <section>
      <h2>다른 이용자와 서비스 보호</h2>
      <p>다른 사람의 계정을 무단으로 사용하거나, 다른 이용자의 개인정보를 수집하거나, 사이트 이용을 방해하는 행위를 금지합니다. 운영자는 이러한 행위를 확인하면 서비스 이용을 제한할 수 있습니다.</p>
    </section>
    <section>
      <h2>탈퇴와 서비스 변경</h2>
      <p>프로필 편집에서 탈퇴를 신청할 수 있습니다. 계정 삭제와 기록 보관 기준은 <Link to="/privacy">개인정보처리방침</Link>에서 확인할 수 있습니다.</p>
      <p>내용이나 기능은 오류 수정과 운영 상황에 따라 달라질 수 있습니다. 이용에 중요한 변경 사항은 사이트에서 안내합니다.</p>
    </section>
  </>;
}

export default function PolicyPage({ type }) {
  const isPrivacy = type === 'privacy';

  return (
    <div className="subpage policy-page">
      <div className="subpage-header">
        <div>
          <h1>{isPrivacy ? '개인정보처리방침' : '이용약관'}</h1>
          <p>시행일 <time dateTime="2026-12-18">2026년 12월 18일</time></p>
        </div>
      </div>
      <article className="panel policy-content">
        {isPrivacy ? <PrivacyPolicy /> : <TermsOfUse />}
      </article>
      <nav className="policy-links" aria-label="서비스 정책">
        <Link to={isPrivacy ? '/terms' : '/privacy'}>{isPrivacy ? '이용약관' : '개인정보처리방침'}</Link>
        <Link to="/login-help">운영 문의</Link>
      </nav>
    </div>
  );
}
