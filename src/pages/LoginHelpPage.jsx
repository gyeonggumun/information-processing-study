import { ArrowRight, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supportEmail } from '../lib/supportContact';

const supportUrl = `mailto:${supportEmail}?subject=${encodeURIComponent('[정처기학습 플랫폼] 로그인 문의')}`;

export default function LoginHelpPage() {
  return (
    <div className="login-page">
      <section className="login-card login-help-card">
        <h1>로그인 도움말</h1>
        <p>로그인에 문제가 있다면 아래 방법을 확인하거나 이메일로 문의해 주세요.</p>

        <section className="login-help-section">
          <h2>먼저 확인해 보세요</h2>
          <dl>
            <dt>기존 학습 기록이 보이지 않아요</dt>
            <dd>Google 계정 선택 화면에서 이전에 학습할 때 사용한 계정을 선택해 주세요.</dd>
            <dt>Google 로그인 후 다시 로그인 화면으로 돌아와요</dt>
            <dd>앱 안에서 사이트를 열었다면 Chrome이나 Safari 같은 브라우저에서 다시 시도해 주세요.</dd>
            <dt>다른 기기에서 로그인했다는 안내가 나와요</dt>
            <dd>같은 계정으로 새 기기에서 로그인하면 이전 접속은 종료됩니다. 이용할 기기에서 다시 로그인해 주세요.</dd>
          </dl>
        </section>

        <section className="login-help-section">
          <h2>이메일로 문의하기</h2>
          <p>문제가 발생한 시간, 사용한 브라우저, 화면에 표시된 오류 문구를 알려주세요. 비밀번호와 인증 코드는 보내지 마세요.</p>
          <a className="secondary-button" href={supportUrl}><Mail size={16} aria-hidden="true" /> 이메일 문의 작성</a>
          <p>메일 앱이 열리지 않으면 <span className="support-email">{supportEmail}</span>을 받는 사람에 직접 입력해 주세요.</p>
        </section>

        <div className="login-links">
          <Link className="text-link" to="/login">로그인 화면으로 <ArrowRight size={14} aria-hidden="true" /></Link>
          <Link className="text-link" to="/">홈으로 돌아가기 <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
      </section>
    </div>
  );
}
