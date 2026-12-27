import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, BookOpenCheck, ChevronDown, Code2, FileText, History, Home, ListChecks, Menu, MessageSquare, BarChart3, LogIn, LogOut, Pencil, ShieldCheck, Star, UserRound, X } from 'lucide-react';
import { subjectLinks } from '../data/subjectCatalog';
import { AUTH_RETURN_TO_KEY, useAuth } from '../contexts/AuthContext';
import { consumeAuthHint, getOAuthFailure } from '../lib/authNavigation';
import ProfileEditModal from './ProfileEditModal';
import IdleSessionCountdown from './IdleSessionCountdown';
import PageErrorBoundary from './PageErrorBoundary';
import { appRoleLabels, hasRequiredRole } from '../lib/appRoles';

function HeaderLink({ to, children, end = false, className = '', onNavigate }) {
  return (
    <NavLink to={to} end={end} onClick={onNavigate} className={({ isActive }) => `top-link${className ? ` ${className}` : ''}${isActive ? ' active' : ''}`}>
      {children}
    </NavLink>
  );
}

function SubjectMenu({ onNavigate }) {
  return (
    <div className="nav-dropdown">
      <HeaderLink to="/study" onNavigate={onNavigate}>
        <BookOpen size={16} /> 학습하기 <ChevronDown className="dropdown-chevron" size={14} />
      </HeaderLink>
      <div className="dropdown-panel" role="menu">
        <div className="dropdown-heading">5과목으로 나누어 학습</div>
        {subjectLinks.map((subject) => (
          <Link key={subject.id} to={`/study/${subject.id}`} className="dropdown-link" onClick={onNavigate} role="menuitem">
            <span className={`subject-dot ${subject.color}`} />
            <span><strong>{subject.short}</strong><small>{subject.description}</small></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function CodeMenu({ onNavigate }) {
  return (
    <div className="nav-dropdown">
      <HeaderLink to="/code" onNavigate={onNavigate}>
        <Code2 size={16} /> 코드 연습 <ChevronDown className="dropdown-chevron" size={14} />
      </HeaderLink>
      <div className="dropdown-panel compact" role="menu">
        <div className="dropdown-heading">코드·SQL 문제 풀이</div>
        {['C', 'Java', 'Python', 'SQL'].map((language) => (
          <Link key={language} to={`/code/${language}`} className="dropdown-link code-link" onClick={onNavigate} role="menuitem">
            <span className="code-language">{language}</span>
            <span>{language === 'SQL' ? 'SQL 쿼리 기출 유형' : `${language}코드 기출문제`}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ExamMenu({ onNavigate }) {
  const { pathname } = useLocation();
  const { appRole } = useAuth();
  return <div className="nav-dropdown">
    <HeaderLink to="/exams" onNavigate={onNavigate} className={['/restored-exams', '/similar-exams'].includes(pathname) ? 'active' : ''}><FileText size={16} /> 기출문제 <ChevronDown className="dropdown-chevron" size={14} /></HeaderLink>
    <div className="dropdown-panel compact" role="menu"><div className="dropdown-heading">기출 유형과 실기 복원 문제</div>
      <Link className="dropdown-link" role="menuitem" to="/exams" onClick={onNavigate}><span><strong>랜덤 유형 연습</strong><small>기존 필답형 문제은행</small></span></Link>
      {hasRequiredRole(appRole, 'pro') && <Link className="dropdown-link" role="menuitem" to="/restored-exams" onClick={onNavigate}><span><strong>실기 복원 랜덤 문제</strong><small>Pro 이상 · 전체 회차 랜덤 출제</small></span></Link>}
      {hasRequiredRole(appRole, 'pro') && <Link className="dropdown-link" role="menuitem" to="/similar-exams" onClick={onNavigate}><span><strong>실기 유사 랜덤 문제</strong><small>Pro 이상 · 복원 유형 변형 연습</small></span></Link>}
    </div>
  </div>;
}

export default function Layout() {
  const { user, isLoading, isLoggedIn, hasNickname, nickname, nicknameError, appRole, idleSessionStore, idleLogoutNotice, dismissIdleLogoutNotice, singleSessionNotice, dismissSingleSessionNotice, deletionNotice, dismissDeletionNotice, accountRestored, dismissAccountRestored, logout, checkNicknameAvailability, updateNickname, deleteAccount } = useAuth();
  const profileLabel = nickname || (nicknameError ? '계정 메뉴' : '닉네임 설정');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);
  const logoutRequest = useRef(0);
  const accountRef = useRef(null);
  const accountButtonRef = useRef(null);
  const deletionNoticeRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const headerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const closeMobile = () => setMobileOpen(false);

  useEffect(() => {
    if (!isLoggedIn && deletionNotice) deletionNoticeRef.current?.scrollIntoView({ block: 'center' });
  }, [deletionNotice, isLoggedIn]);

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previousRestoration; };
  }, []);

  // 모달의 이동 기록만 바뀔 때는 바깥 학습 목록의 위치를 유지합니다.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const closeOutside = event => {
      if (!headerRef.current?.contains(event.target)) setMobileOpen(false);
    };
    const closeWithEscape = event => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      mobileMenuButtonRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeWithEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeWithEscape);
    };
  }, [mobileOpen]);

  useEffect(() => {
    // 계정이 바뀌면 이전 계정의 입력값과 확인창을 닫는다.
    setAccountMenuOpen(false);
    setProfileModalOpen(false);
    if (user?.id) {
      logoutRequest.current++;
      setLogoutPending(false);
    }
    setLogoutFailed(false);
  }, [user?.id]);

  // 직접 로그아웃할 때는 보호 경로의 로그인 이동보다 홈 이동을 먼저 처리한다.
  useEffect(() => {
    if (!logoutPending || isLoggedIn) return;
    if (location.pathname === '/' && !location.search && !location.hash) setLogoutPending(false);
    else navigate('/', { replace: true });
  }, [logoutPending, isLoggedIn, location.pathname, location.search, location.hash, navigate]);

  useEffect(() => {
    if (isLoading) return;
    const oauthFailure = getOAuthFailure(location);
    if (oauthFailure) {
      consumeAuthHint(AUTH_RETURN_TO_KEY);
      navigate(isLoggedIn ? '/' : '/login', { replace: true, state: { oauthFailure } });
      return;
    }
    if (!isLoggedIn) return;
    const pendingReturn = consumeAuthHint(AUTH_RETURN_TO_KEY);
    if (pendingReturn) {
      navigate(hasNickname ? '/' : '/profile/setup', { replace: true });
      return;
    }

    if (!hasNickname && !['/profile/setup', '/login', '/login-help', '/privacy', '/terms'].includes(location.pathname)) {
      navigate('/profile/setup', { replace: true });
    }
  }, [hasNickname, isLoading, isLoggedIn, location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!accountRef.current?.contains(event.target)) setAccountMenuOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        accountButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  const handleNicknameSave = async (nextNickname) => {
    const { error } = await updateNickname(nextNickname);
    if (error) throw error;
    setProfileModalOpen(false);
  };

  const handleAccountDelete = () => deleteAccount();

  const handleLogout = async () => {
    if (logoutPending) return;
    const request = ++logoutRequest.current;
    setLogoutPending(true);
    setLogoutFailed(false);
    setAccountMenuOpen(false);
    closeMobile();
    try {
      const result = await logout();
      if (result?.error) throw result.error;
    } catch {
      if (logoutRequest.current === request) {
        setLogoutPending(false);
        setLogoutFailed(true);
      }
    }
  };

  return (
    <div className="app-shell">
      <header className="site-header" ref={headerRef}>
        <div className="header-inner">
          <Link to="/" className="brand" onClick={closeMobile}>
            <img className="brand-logo" src="/logo-concepts/option-2-header.svg" alt="정처기학습 플랫폼" />
          </Link>
          <button ref={mobileMenuButtonRef} className="mobile-menu-button" type="button" onClick={() => { setMobileOpen((open) => !open); setAccountMenuOpen(false); }} aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={mobileOpen} aria-controls="primary-navigation">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <nav id="primary-navigation" className={`top-navigation${mobileOpen ? ' open' : ''}`} aria-label="주요 메뉴">
            <HeaderLink to="/" end onNavigate={closeMobile}><Home size={16} /> 홈</HeaderLink>
            <SubjectMenu onNavigate={closeMobile} />
            <ExamMenu onNavigate={closeMobile} />
            <CodeMenu onNavigate={closeMobile} />
            <HeaderLink to="/wrong-answers" onNavigate={closeMobile}><ListChecks size={16} /> 오답노트</HeaderLink>
            <HeaderLink to="/statistics" onNavigate={closeMobile}><BarChart3 size={16} /> 통계</HeaderLink>
          </nav>
          <div className="header-auth">{isLoggedIn && idleSessionStore && <IdleSessionCountdown store={idleSessionStore} />}{isLoggedIn ? <div className="account-menu" ref={accountRef}>
            <button ref={accountButtonRef} type="button" className="header-auth-button profile-trigger" aria-expanded={accountMenuOpen} aria-haspopup="menu" onClick={() => { setAccountMenuOpen((open) => !open); closeMobile(); }}>
              <span className="profile-avatar"><UserRound size={15} /></span><span className="profile-trigger-name">{profileLabel}</span><ChevronDown className={accountMenuOpen ? 'account-chevron open' : 'account-chevron'} size={14} />
            </button>
            {accountMenuOpen && <div className="account-dropdown" role="menu">
              <div className="account-dropdown-heading"><span className="profile-avatar"><UserRound size={15} /></span><span><strong>{profileLabel}</strong><small>{appRoleLabels[appRole] ?? appRoleLabels.user}</small></span></div>
              {appRole === 'admin' && <Link to="/admin" role="menuitem" onClick={() => { setAccountMenuOpen(false); closeMobile(); }}><ShieldCheck size={15} /> 관리 페이지</Link>}
              {hasRequiredRole(appRole, 'pro') && <Link to="/exam-summary" role="menuitem" onClick={() => { setAccountMenuOpen(false); closeMobile(); }}><BookOpenCheck size={15} /> 실기 요약</Link>}
              {!isLoading && !nicknameError && <button type="button" role="menuitem" onClick={() => { setAccountMenuOpen(false); setProfileModalOpen(true); }}><Pencil size={15} /> 프로필 편집</button>}
              <Link to="/favorites" role="menuitem" onClick={() => { setAccountMenuOpen(false); closeMobile(); }}><Star size={15} /> 즐겨찾기</Link>
              <Link to="/practice-history" role="menuitem" onClick={() => { setAccountMenuOpen(false); closeMobile(); }}><History size={15} /> 풀이 기록</Link>
              <Link to="/inquiries" role="menuitem" onClick={() => { setAccountMenuOpen(false); closeMobile(); }}><MessageSquare size={15} /> 문의하기</Link>
              <button type="button" role="menuitem" disabled={logoutPending} onClick={handleLogout}><LogOut size={15} /> 로그아웃</button>
            </div>}
          </div> : <Link to="/login" className="header-auth-button" onClick={closeMobile}><LogIn size={15} /> 로그인</Link>}</div>
        </div>
      </header>
      <main className="page-container">
        {logoutPending && <p className="notice-panel" role="status">로그아웃하고 있습니다.</p>}
        {logoutFailed && isLoggedIn && <p className="save-error" role="alert">로그아웃하지 못했습니다. 연결 상태를 확인한 후 다시 시도해 주세요. <button type="button" className="row-action" onClick={handleLogout}>로그아웃 다시 시도</button></p>}
        {idleLogoutNotice && <div className="account-restored-notice idle-logout-notice" role="status"><span>1시간 동안 활동이 없어 자동 로그아웃되었습니다. 계속 학습하려면 다시 로그인해주세요.</span><button type="button" onClick={dismissIdleLogoutNotice} aria-label="자동 로그아웃 안내 닫기"><X size={16} /></button></div>}
        {singleSessionNotice && <div className="account-restored-notice idle-logout-notice" role="status"><span>{singleSessionNotice === 'replaced' ? '다른 기기 또는 브라우저에서 같은 계정으로 로그인하여 현재 접속이 종료되었습니다.' : '접속 상태를 확인하지 못해 로그아웃했습니다. 연결을 확인한 뒤 다시 로그인해주세요.'}</span><button type="button" onClick={dismissSingleSessionNotice} aria-label="접속 종료 안내 닫기"><X size={16} /></button></div>}
        {!isLoggedIn && deletionNotice && <div ref={deletionNoticeRef} className="account-restored-notice" role="status">
          <span>회원 탈퇴가 예약됐습니다. {new Date(deletionNotice.scheduledFor).toLocaleString('ko-KR')} 이후 계정과 학습 데이터가 영구 삭제됩니다. 그 전에 같은 Google 계정으로 다시 로그인하면 예약이 취소됩니다.
            {deletionNotice.cleanupFailed && ' 이 브라우저의 로그아웃 완료 여부는 확인하지 못했습니다.'}</span>
          <button type="button" onClick={dismissDeletionNotice} aria-label="탈퇴 예약 안내 닫기"><X size={16} /></button>
        </div>}
        {accountRestored && <div className="account-restored-notice" role="status"><span>탈퇴 예약이 취소되어 기존 계정과 학습 데이터를 정상적으로 이용할 수 있습니다.</span><button type="button" onClick={dismissAccountRestored} aria-label="안내 닫기"><X size={16} /></button></div>}
        <PageErrorBoundary pathname={location.pathname}>
          <Suspense fallback={<div className="auth-loading" role="status">페이지를 불러오는 중입니다.</div>}>
            {(!logoutPending || isLoggedIn) && <Outlet />}
          </Suspense>
        </PageErrorBoundary>
      </main>
      <footer className="site-footer">
        정처기학습 플랫폼 <span>·</span> 정보처리기사 실기 학습
        <Link to={isLoggedIn && hasNickname ? '/inquiries' : '/login-help'} className="footer-inquiry-link">문의하기</Link>
        <Link to="/privacy" className="footer-inquiry-link">개인정보처리방침</Link>
        <Link to="/terms" className="footer-inquiry-link">이용약관</Link>
      </footer>
      {isLoggedIn && !isLoading && !nicknameError && profileModalOpen && <ProfileEditModal key={user.id} email={user?.email} nickname={nickname} onCheckAvailability={checkNicknameAvailability} onSave={handleNicknameSave} onDeleteAccount={handleAccountDelete} onClose={() => setProfileModalOpen(false)} />}
    </div>
  );
}
