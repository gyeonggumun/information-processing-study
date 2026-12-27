import { useEffect, useState } from 'react';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ACCOUNT_DELETION_NOTICE_KEY, AUTH_RETURN_TO_KEY, useAuth } from '../contexts/AuthContext';
import { consumeAuthHint } from '../lib/authNavigation';

export default function LoginPage() {
  const { isLoggedIn, isLoading, hasNickname, loginWithGoogle } = useAuth();
  const { state } = useLocation();
  const [error, setError] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');

  useEffect(() => {
    const notice = consumeAuthHint(ACCOUNT_DELETION_NOTICE_KEY);
    if (!notice) return;
    setAccountNotice(notice === 'expired'
      ? '탈퇴 신청 후 7일의 복구 기간이 지나 계정 삭제 처리가 진행 중입니다.'
      : notice === 'inactive-expired'
        ? '90일 동안 접속하지 않아 계정 삭제 처리가 진행 중입니다.'
        : '계정 상태를 확인하지 못해 학습 화면을 닫았습니다. 잠시 후 다시 Google 로그인을 시도해 주세요.');
  }, []);

  useEffect(() => {
    if (!state?.oauthFailure) return;
    setError(state.oauthFailure === 'denied'
      ? 'Google 로그인이 취소되었거나 승인되지 않았습니다. 다시 시도해 주세요.'
      : 'Google 로그인을 완료하지 못했습니다. 다시 시도해 주세요.');
  }, [state]);

  useEffect(() => {
    if (!isGoogleLoading) return;
    const reset = () => {
      consumeAuthHint(AUTH_RETURN_TO_KEY);
      setIsGoogleLoading(false);
    };
    const onPageShow = event => { if (event.persisted) reset(); };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [isGoogleLoading]);

  if (!isLoading && isLoggedIn) return <Navigate to={hasNickname ? '/' : '/profile/setup'} replace />;

  const handleGoogleLogin = async () => {
    if (isLoading || isGoogleLoading) return;
    setAccountNotice('');
    setError('');
    setIsGoogleLoading(true);
    try {
      const { error: authError } = await loginWithGoogle();
      if (authError) throw authError;
    } catch {
      setError('Google 로그인을 시작하지 못했습니다. 연결 상태를 확인한 후 다시 시도해 주세요.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-card">
        <div className="login-icon"><LockKeyhole size={24} /></div>
        <p className="eyebrow">MEMBERS ONLY</p>
        <h1>학습을 시작하려면<br />로그인해주세요.</h1>
        <p>자료 학습, 기출문제 풀이, 코드 연습과 통계를 저장하려면 Google 계정으로 로그인해주세요.</p>
        {accountNotice && <p className="login-error" role="status">{accountNotice}</p>}
        <button type="button" className="google-login-button" onClick={handleGoogleLogin} disabled={isLoading || isGoogleLoading}>
          <span aria-hidden="true">G</span>{isLoading ? '로그인 상태 확인 중…' : isGoogleLoading ? 'Google로 이동 중...' : 'Google로 로그인 또는 회원가입'}
        </button>
        {error && <p className="login-error" role="alert">{error}</p>}
        <p className="login-note">처음 Google 로그인 후 사용할 닉네임을 설정합니다.</p>
        <p className="login-note">계정 이용 조건과 개인정보 처리 기준은 <Link to="/terms">이용약관</Link>과 <Link to="/privacy">개인정보처리방침</Link>에서 확인할 수 있습니다.</p>
        <div className="login-links">
          <Link className="text-link" to="/login-help">로그인이 안 되나요?</Link>
          <Link className="text-link" to="/">홈으로 돌아가기 <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
      </section>
    </div>
  );
}
