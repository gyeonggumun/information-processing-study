import { BarChart3, CheckCircle2, CircleX, ListChecks } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePracticeAttempts } from '../hooks/usePracticeAttempts';
import { hasRequiredRole } from '../lib/appRoles';
import { summarizePracticeStatistics } from '../lib/practiceHistory';

const practiceTypes = [
  { label: '기출 유형 연습', type: 'exam', color: 'blue' },
  { label: 'C', type: 'C', color: 'cyan' },
  { label: 'Java', type: 'Java', color: 'orange' },
  { label: 'Python', type: 'Python', color: 'green' },
  { label: 'SQL', type: 'SQL', color: 'violet' },
  { label: '실기 복원', type: 'restored', color: 'blue', pro: true },
  { label: '실기 유사', type: 'similar', color: 'violet', pro: true },
];

function firstAccuracy(counts) {
  return counts?.solved ? Math.round((counts.firstCorrect / counts.solved) * 100) : null;
}

export default function StatisticsPage() {
  const { appRole } = useAuth();
  const { attempts, isLoading, isFetching, error: loadError, refresh } = usePracticeAttempts();
  const { total, byType } = summarizePracticeStatistics(attempts);
  const ready = !isLoading && !loadError;
  const canAccessPro = hasRequiredRole(appRole, 'pro');
  const accuracy = firstAccuracy(total);
  const visibleTypes = practiceTypes.filter(({ type, pro }) => !pro || canAccessPro || byType.has(type));

  return (
    <div className="subpage">
      <div className="subpage-header">
        <div>
          <p className="eyebrow">LEARNING ANALYTICS</p>
          <h1>통계</h1>
          <p>내 계정에 저장된 풀이를 유형별로 확인합니다.</p>
        </div>
        <BarChart3 className="header-line-icon" size={42} />
      </div>
      {loadError ? (
        <div className="statistics-feedback notice-panel">
          {isFetching ? (
            <span role="status">풀이 기록을 다시 불러오는 중입니다.</span>
          ) : (
            <span role="alert">풀이 기록을 불러오지 못했습니다.</span>
          )}
          <button type="button" className="secondary-button" onClick={refresh} disabled={isFetching}>
            {isFetching ? '불러오는 중' : '다시 불러오기'}
          </button>
        </div>
      ) : (
        (isLoading || isFetching) && (
          <div className="statistics-feedback notice-panel" role="status">
            {isLoading ? '풀이 기록을 불러오는 중입니다.' : '최신 풀이 기록을 확인하는 중입니다.'}
          </div>
        )
      )}
      <div className="stats-summary">
        <div className="summary-card">
          <ListChecks size={18} /><span>푼 문제</span>
          <strong>{ready ? `${total.solved}개` : '—'}</strong>
          <small>총 제출 {ready ? `${total.submissions}회` : '—'}</small>
        </div>
        <div className="summary-card">
          <CheckCircle2 size={18} /><span>첫 풀이 정답률</span>
          <strong>{ready && accuracy !== null ? `${accuracy}%` : '—'}</strong>
        </div>
        <div className="summary-card">
          <CircleX size={18} /><span>오답 제출</span>
          <strong>{ready ? `${total.wrongSubmissions}회` : '—'}</strong>
          <small>오답 복습 포함</small>
        </div>
      </div>
      <section className="statistics-panel panel" aria-labelledby="practice-stat-title">
        <div className="section-title-row compact">
          <div>
            <p className="section-kicker">MY PRACTICE PERFORMANCE</p>
            <h2 id="practice-stat-title">유형별 풀이 통계</h2>
          </div>
        </div>
        {ready && total.submissions === 0 && <p className="notice-panel">아직 저장된 풀이 기록이 없습니다.</p>}
        {ready && (
          <div className="practice-stat-list">
            {visibleTypes.map(({ type, label, color }) => {
              const counts = byType.get(type);
              const rate = firstAccuracy(counts);
              return (
                <article className="practice-stat-row" key={type}>
                  <div className="practice-stat-heading"><span className={`subject-dot ${color}`} /><strong>{label}</strong></div>
                  <div className="practice-stat-values">
                    <span>푼 문제 <b>{counts?.solved ?? 0}개</b></span>
                    <span>제출 <b>{counts?.submissions ?? 0}회</b></span>
                    <span>첫 풀이 정답률 <b>{rate === null ? '—' : `${rate}%`}</b></span>
                  </div>
                  <div className="stat-track" aria-hidden="true"><i className={color} style={{ width: `${rate ?? 0}%` }} /></div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <div className="notice-panel">
        <BarChart3 size={19} aria-hidden="true" />
        <span>
          같은 문제를 여러 번 제출해도 푼 문제 수에는 한 번만 집계합니다. 정답률은 문제마다 첫 제출 결과로 계산합니다.
          {visibleTypes.some(({ pro }) => pro) && ' 실기 복원과 실기 유사는 직접 기록한 채점 결과를 사용합니다.'}
        </span>
      </div>
    </div>
  );
}
