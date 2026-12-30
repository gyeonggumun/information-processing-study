import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { supabase } from '../lib/supabase';
import { createIdleSessionStore, getIdleSessionId } from '../lib/idleSession';
import { clearOtherSessionDraft } from '../lib/practiceDraft';
import { clearOtherHistoryView } from '../lib/practiceHistoryView';
import { createSingleSessionStore } from '../lib/singleSession';
import { normalizeAppRole } from '../lib/appRoles';
import { consumeAuthHint, setAuthHint } from '../lib/authNavigation';

const AuthContext = createContext(null);
export const AUTH_RETURN_TO_KEY = 'study:auth-return-to';
export const ACCOUNT_DELETION_NOTICE_KEY = 'study:account-deletion-notice';
const IDLE_LOGOUT_NOTICE_KEY = 'study:idle-logout-notice';
const EMPTY_IDLE_STORE = { subscribe: () => () => {}, getSnapshot: () => 3600 };
const SINGLE_SESSION_NOTICE_KEY = 'study:single-session-notice';
const EMPTY_SINGLE_SESSION_STORE = { subscribe: () => () => {}, getSnapshot: () => 'none' };

export function getSafeReturnPath(path) {
  const target = typeof path === 'string' ? path : '/study';
  const pathname = target.split(/[?#]/, 1)[0];
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\') || pathname === '/profile/setup') return '/study';
  return target;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [nicknameRequest, setNicknameRequest] = useState(0);
  const [verifiedRole, setVerifiedRole] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [accountStateUserId, setAccountStateUserId] = useState(null);
  const [accountRestorationState, setAccountRestorationState] = useState('idle');
  const [accountRestored, setAccountRestored] = useState(false);
  const [deletionNotice, setDeletionNotice] = useState(null);
  const [idleLogoutNotice, setIdleLogoutNotice] = useState(() => {
    try { return window.sessionStorage.getItem(IDLE_LOGOUT_NOTICE_KEY) === 'expired'; } catch { return false; }
  });
  const [singleSessionNotice, setSingleSessionNotice] = useState(() => {
    try { return window.sessionStorage.getItem(SINGLE_SESSION_NOTICE_KEY) ?? ''; } catch { return ''; }
  });

  useEffect(() => {
    let isMounted = true;
    let hasAuthEvent = false;
    const finishInitialSession = currentSession => {
      if (!isMounted || hasAuthEvent) return;
      setSession(currentSession);
      setIsAuthLoading(false);
    };
    supabase.auth.getSession()
      .then(({ data, error }) => finishInitialSession(error ? null : data?.session ?? null))
      .catch(() => finishInitialSession(null));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      hasAuthEvent = true;
      setSession(nextSession);
      setIsAuthLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const expireIdleSession = useCallback(() => {
    // 서버 응답을 기다리지 않고 앱의 로그인 상태와 보호 화면을 먼저 차단합니다.
    setSession(null);
    setIdleLogoutNotice(true);
    try {
      window.sessionStorage.setItem(IDLE_LOGOUT_NOTICE_KEY, 'expired');
      window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
    } catch { /* 브라우저 저장소가 제한돼도 로그아웃은 계속 진행합니다. */ }
    void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }, []);
  const sessionUserId = session?.user?.id ?? null;
  const idleSessionId = session ? getIdleSessionId(session) : null;
  const sessionKey = sessionUserId ? `${sessionUserId}:${idleSessionId}` : null;
  useEffect(() => {
    if (isAuthLoading) return;
    clearOtherSessionDraft(sessionKey);
    clearOtherHistoryView(sessionKey);
  }, [isAuthLoading, sessionKey]);
  const activeSession = useRef(sessionKey);
  activeSession.current = sessionKey;
  const expireSingleSession = useCallback((reason) => {
    setSession(null);
    setSingleSessionNotice(reason);
    try {
      window.sessionStorage.setItem(SINGLE_SESSION_NOTICE_KEY, reason);
      window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY);
    } catch { /* 저장소가 제한돼도 보호 화면은 차단합니다. */ }
    // 이전 기기의 종료가 새 기기까지 로그아웃시키지 않도록 local 범위만 사용합니다.
    void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }, []);
  const singleSessionStore = useMemo(() => sessionUserId ? createSingleSessionStore({ checkSession: () => supabase.rpc('check_single_session').abortSignal(AbortSignal.timeout(10_000)), onExpire: expireSingleSession }) : null, [sessionUserId, idleSessionId, expireSingleSession]);
  const singleAuthStore = singleSessionStore ?? EMPTY_SINGLE_SESSION_STORE;
  const singleSessionState = useSyncExternalStore(singleAuthStore.subscribe, singleAuthStore.getSnapshot, singleAuthStore.getSnapshot);
  useEffect(() => singleSessionStore?.start(), [singleSessionStore]);
  const isRoleReady = Boolean(sessionUserId && verifiedRole?.userId === sessionUserId && verifiedRole?.sessionId === idleSessionId);
  const appRole = isRoleReady ? verifiedRole.role : 'user';

  // 만료된 활동 기록이 있는 관리자도 서버 권한 확인 전에 로그아웃되지 않게 합니다.
  // 사용자·세션에 귀속시켜 계정 전환 시 이전 관리자의 예외가 이어지지 않게 합니다.
  useEffect(() => {
    let isMounted = true;
    if (!sessionUserId || singleSessionState !== 'active') {
      setVerifiedRole(null);
      return () => { isMounted = false; };
    }
    const loadRole = async () => {
      let role = 'user';
      try {
        const { data, error } = await supabase.rpc('get_my_app_role').abortSignal(AbortSignal.timeout(10_000));
        if (!error) role = normalizeAppRole(data);
      } catch { /* 권한 확인 실패 시 관리자 예외를 부여하지 않습니다. */ }
      if (isMounted) setVerifiedRole({ userId: sessionUserId, sessionId: idleSessionId, role });
    };
    void loadRole();
    return () => { isMounted = false; };
  }, [sessionUserId, idleSessionId, singleSessionState]);

  const idleSessionStore = useMemo(() => sessionUserId && isRoleReady && appRole !== 'admin' ? createIdleSessionStore({ userId: sessionUserId, sessionId: idleSessionId, onExpire: expireIdleSession }) : null, [sessionUserId, idleSessionId, isRoleReady, appRole, expireIdleSession]);
  const idleAuthStore = idleSessionStore ?? EMPTY_IDLE_STORE;
  const getIsIdleExpired = useCallback(() => idleAuthStore.getSnapshot() === 0, [idleAuthStore]);
  const isIdleExpired = useSyncExternalStore(idleAuthStore.subscribe, getIsIdleExpired, getIsIdleExpired);

  useEffect(() => idleSessionStore?.start(), [idleSessionStore]);

  // 새로고침 시 이미 만료된 세션은 닉네임·계정 확인 RPC에도 사용하지 않습니다.
  const user = !isRoleReady || isIdleExpired || singleSessionState !== 'active' ? null : session?.user ?? null;
  const userId = user?.id ?? null;
  const isAccountStateLoading = Boolean(userId && (accountStateUserId !== userId || accountRestorationState === 'checking' || accountRestorationState === 'expired'));
  const currentProfile = userId && profile?.userId === userId ? profile : null;
  const isLoading = isAuthLoading || Boolean(sessionUserId && (singleSessionState === 'checking' || !isRoleReady)) || isAccountStateLoading || Boolean(userId && !currentProfile);
  const currentNickname = currentProfile?.nickname ?? '';
  const nicknameError = Boolean(currentProfile?.error);
  const retryNickname = () => {
    setProfile(null);
    setNicknameRequest(request => request + 1);
  };
  const hasNickname = Boolean(currentNickname);

  useEffect(() => {
    if (!userId || idleSessionStore?.getSnapshot() === 0) return;
    setIdleLogoutNotice(false);
    try { window.sessionStorage.removeItem(IDLE_LOGOUT_NOTICE_KEY); } catch { /* 안내 저장은 선택 사항입니다. */ }
  }, [userId, idleSessionStore]);

  const dismissIdleLogoutNotice = () => {
    setIdleLogoutNotice(false);
    try { window.sessionStorage.removeItem(IDLE_LOGOUT_NOTICE_KEY); } catch { /* 안내 저장은 선택 사항입니다. */ }
  };
  const dismissSingleSessionNotice = () => {
    setSingleSessionNotice('');
    try { window.sessionStorage.removeItem(SINGLE_SESSION_NOTICE_KEY); } catch { /* 안내 저장은 선택 사항입니다. */ }
  };
  useEffect(() => {
    if (!userId) return;
    setDeletionNotice(null);
    setSingleSessionNotice('');
    try { window.sessionStorage.removeItem(SINGLE_SESSION_NOTICE_KEY); } catch { /* 안내 저장은 선택 사항입니다. */ }
  }, [userId]);

  useEffect(() => {
    let isMounted = true;
    setProfile(null);
    if (!userId) return;
    const loadNickname = async () => {
      const { data, error } = await supabase.rpc('get_my_nickname').abortSignal(AbortSignal.timeout(10_000));
      if (!isMounted) return;
      if (error || (data !== null && typeof data !== 'string')) {
        setProfile({ userId, error: true });
        return;
      }
      setProfile({ userId, nickname: data ?? '' });
    };
    loadNickname().catch(() => {
      if (isMounted) setProfile({ userId, error: true });
    });

    return () => { isMounted = false; };
  }, [userId, nicknameRequest]);

  const endUnavailableSession = useCallback(async reason => {
    if (!sessionKey || activeSession.current !== sessionKey) return;
    setAuthHint(ACCOUNT_DELETION_NOTICE_KEY, reason);
    consumeAuthHint(AUTH_RETURN_TO_KEY);
    setSession(null);
    try {
      const { error } = await supabase.auth.signOut({ scope: reason === 'expired' ? 'global' : 'local' });
      if (!error) return;
    } catch { /* 계정 만료 시 아래에서 로컬 종료를 다시 시도한다. */ }
    if (reason === 'expired' && (!activeSession.current || activeSession.current === sessionKey)) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    }
  }, [sessionKey]);

  useEffect(() => {
    let isMounted = true;
    if (!userId) {
      setAccountStateUserId(null);
      setAccountRestorationState('idle');
      setAccountRestored(false);
      return () => { isMounted = false; };
    }

    setAccountRestorationState('checking');
    const restoreAccount = async () => {
      try {
        const { data, error } = await supabase.rpc('restore_account_deletion');
        if (!isMounted) return;
        if (error) throw error;

        if (data === 'expired' || data === 'inactive-expired') {
          setAccountStateUserId(userId);
          setAccountRestorationState('expired');
          await endUnavailableSession(data);
          return;
        }

        setAccountStateUserId(userId);
        setAccountRestorationState(data === 'restored' ? 'restored' : 'none');
        if (data === 'restored') setAccountRestored(true);
      } catch {
        if (!isMounted) return;
        await endUnavailableSession('check-failed');
      }
    };

    restoreAccount();
    return () => { isMounted = false; };
  }, [userId, endUnavailableSession]);

  useEffect(() => {
    if (!userId || isAccountStateLoading) return undefined;
    let lastAttempt = Date.now(); // The restoration RPC has already recorded this visit.
    let pending = false;
    let isMounted = true;

    const recordActivity = async () => {
      if (document.visibilityState !== 'visible' || pending || Date.now() - lastAttempt < 60 * 60 * 1000) return;
      lastAttempt = Date.now();
      pending = true;
      try {
        const { data, error } = await supabase.rpc('touch_account_activity');
        if (error) throw error;
        if (isMounted && data === false) await endUnavailableSession('inactive-expired');
      } catch {
        lastAttempt = Date.now() - 59 * 60 * 1000;
      } finally {
        pending = false;
      }
    };

    document.addEventListener('visibilitychange', recordActivity);
    document.addEventListener('pointerdown', recordActivity);
    document.addEventListener('keydown', recordActivity);
    window.addEventListener('focus', recordActivity);
    return () => {
      isMounted = false;
      document.removeEventListener('visibilitychange', recordActivity);
      document.removeEventListener('pointerdown', recordActivity);
      document.removeEventListener('keydown', recordActivity);
      window.removeEventListener('focus', recordActivity);
    };
  }, [userId, isAccountStateLoading, endUnavailableSession]);

  const loginWithGoogle = async () => {
    setAuthHint(AUTH_RETURN_TO_KEY, '/');
    try {
      const result = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (result.error || !result.data?.url) throw new Error('Google redirect unavailable');
      return result;
    } catch (error) {
      consumeAuthHint(AUTH_RETURN_TO_KEY);
      return { error };
    }
  };

  const checkNicknameAvailability = async (nextNickname) => {
    const { data, error } = await supabase.rpc('check_nickname_availability', { p_nickname: nextNickname });
    if (error || typeof data !== 'boolean') return { error: error ?? new Error('Invalid availability result') };
    return { available: data };
  };

  const updateNickname = async (nextNickname) => {
    const { data, error } = await supabase.rpc('save_nickname', { p_nickname: nextNickname });
    if (error) return { error };
    if (!userId || activeSession.current !== sessionKey || data !== nextNickname.trim()) {
      return { error: new Error('Nickname save not confirmed') };
    }
    setProfile(current => current?.userId === userId ? { userId, nickname: data } : current);
    return { error: null };
  };

  const deleteAccount = async () => {
    const { data, error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (error) return { error };
    if (!userId || activeSession.current !== sessionKey || data?.success !== true
      || typeof data.scheduledFor !== 'string' || !Number.isFinite(Date.parse(data.scheduledFor))) {
      return { error: new Error('Deletion schedule not confirmed') };
    }
    // 서버의 탈퇴 예약과 세션 종료가 성공한 뒤에도 안내는 프로필 창 밖에 남긴다.
    const notice = { scheduledFor: data.scheduledFor };
    setDeletionNotice(notice);
    setSession(null);
    try { window.sessionStorage.removeItem(AUTH_RETURN_TO_KEY); } catch { /* 저장소 제한과 무관하게 로그아웃 진행 */ }
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      if (signOutError) throw signOutError;
    } catch {
      setDeletionNotice(current => current === notice ? { ...notice, cleanupFailed: true } : current);
    }
    return { error: null };
  };

  const logout = async () => {
    consumeAuthHint(AUTH_RETURN_TO_KEY);
    const result = await supabase.auth.signOut({ scope: 'local' });
    if (!result.error && activeSession.current === sessionKey) setSession(null);
    return result;
  };

  return <AuthContext.Provider value={{ user, practiceSessionKey: sessionKey, nickname: currentNickname, nicknameError, retryNickname, appRole: currentProfile ? appRole : 'user', hasNickname, isLoggedIn: Boolean(user), isLoading, idleSessionStore, idleLogoutNotice, dismissIdleLogoutNotice, singleSessionNotice, dismissSingleSessionNotice, deletionNotice, dismissDeletionNotice: () => setDeletionNotice(null), accountRestored, dismissAccountRestored: () => setAccountRestored(false), loginWithGoogle, checkNicknameAvailability, updateNickname, deleteAccount, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth는 AuthProvider 안에서 사용해야 합니다.');
  return context;
}
