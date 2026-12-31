import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, History } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { readHistoryView, saveHistoryView } from '../lib/practiceHistoryView';
import { codeQuestions, practiceQuestions, previousQuestions } from '../data/studyData';
import { useReviewRecords } from '../hooks/useReviewRecords';
import { getPracticeType, practiceKey, summarizePracticeHistory } from '../lib/practiceHistory';
import CodePracticePanel from '../components/CodePracticePanel';
import SqlPracticePanel from '../components/SqlPracticePanel';
import ExamRetryPanel from '../components/ExamRetryPanel';
import { restoredExamQuestions } from '../data/restoredExams';
import { previousSimilarExamQuestions, similarExamQuestions } from '../data/similarExams';
import { getCodeProblemTitle } from '../lib/codePractice';

const questionMap = new Map([
  ...similarExamQuestions.map((question) => [practiceKey('exam', question.id), question]),
  ...previousSimilarExamQuestions.map((question) => [practiceKey('exam', question.id), question]),
  ...Object.entries(previousQuestions).flatMap(([type, questions]) => questions.map((question) => [practiceKey(type, question.id), question])),
  ...restoredExamQuestions.map((question) => [practiceKey('exam', question.id), question]),
  ...practiceQuestions.map((question) => [practiceKey('exam', question.id), question]),
  ...Object.entries(codeQuestions).flatMap(([type, questions]) => questions.map((question) => [practiceKey(type, question.id), question])),
]);

const PAGE_SIZE = 20;
function historyTitle(type, question) {
  if (!question) return '제공 종료된 문제';
  if (type === 'exam' && !question.language) return question.title;
  return getCodeProblemTitle(question.language ?? type);
}

export default function PracticeHistoryPage() {
  const { practiceSessionKey } = useAuth();
  const location = useLocation();
  const listKey = location.state?.practiceHistoryListKey;
  const entry = listKey ?? location.key;
  return <HistoryView key={`${practiceSessionKey}:${entry}`} owner={practiceSessionKey} entry={entry} showExplanation={Boolean(listKey)} />;
}

function HistoryView({ owner, entry, showExplanation }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [view, setView] = useState(() => readHistoryView(owner, entry));
  const { type = 'all', result = 'all', search = '', page = 0, active = null } = view;
  const activeKey = active?.key;
  const { attempts, isLoading, isFetching, error, refresh, labels, reviewKey } = useReviewRecords(activeKey);
  const activeRow = useRef(null);
  const wasOpen = useRef(false);

  const entries = useMemo(() => summarizePracticeHistory(attempts), [attempts]);
  const allowed = entries.filter(({ attempt }) => labels[getPracticeType(attempt)]);
  const selected = Object.hasOwn(labels, type) ? type : 'all';
  const visible = allowed.filter(({ key, attempt }) => (selected === 'all' || getPracticeType(attempt) === selected)
    && (result === 'all' || attempt.is_correct === (result === 'correct'))
    && historyTitle(attempt.practice_type, questionMap.get(key)).toLowerCase().includes(search.trim().toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const activeIndex = reviewKey && questionMap.has(reviewKey)
    ? visible.findIndex(item => item.key === reviewKey && item.attempt.id === active.id) : -1;
  const activeEntry = visible[activeIndex];
  const currentPage = activeEntry ? Math.floor(activeIndex / PAGE_SIZE) : Math.min(page, totalPages - 1);
  const question = showExplanation ? questionMap.get(activeEntry?.key) : null;

  useEffect(() => {
    if (isLoading || error) return;
    const next = { type: selected, result, search, page: currentPage, active: activeEntry ? active : null };
    if (page !== currentPage || type !== selected || (active && !activeEntry)) setView(next);
    saveHistoryView(owner, entry, next);
  }, [owner, entry, isLoading, error, selected, type, result, search, page, currentPage, active, activeEntry]);

  // 목록과 해설은 같은 필터·페이지를 공유한다. 이동 기록에는 목록 키만 남긴다.
  const openExplanation = (key, id) => {
    setView({ ...view, active: { key, id } });
    if (!showExplanation) {
      navigate(`${location.pathname}${location.search}${location.hash}`, {
        state: { ...location.state, practiceHistoryListKey: entry },
        preventScrollReset: true,
      });
    }
  };
  const closeExplanation = () => navigate(-1);
  const updateList = (changes) => {
    setView({ ...view, active: null, page: 0, ...changes });
    if (showExplanation) closeExplanation();
  };
  useLayoutEffect(() => {
    if (wasOpen.current && !showExplanation && activeRow.current) {
      activeRow.current.focus({ preventScroll: true });
      activeRow.current.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    wasOpen.current = showExplanation;
  }, [showExplanation]);
  const panelProps = { question, reviewAttempt: activeEntry?.attempt, onClose: closeExplanation, closeLabel: '풀이 기록 목록으로' };

  return <div className="subpage">
    <div className="subpage-header"><div><p className="eyebrow">MY PRACTICE HISTORY</p><h1>풀이 기록</h1><p>풀었던 문제의 정답과 해설을 다시 확인합니다. 해설 열람은 풀이 횟수나 통계를 변경하지 않습니다.</p></div><History className="header-line-icon" size={42} /></div>
    <div className="notice-panel"><History size={19} /><span>정답·오답 모두 일반 랜덤 출제에서 제외됩니다. 틀린 문제를 다시 풀려면 <Link to="/wrong-answers">오답노트</Link>를 이용하세요.</span></div>
    {error && <p className="save-error" role={isFetching ? 'status' : 'alert'}>{isFetching ? '다시 불러오는 중입니다.' : error} <button type="button" disabled={isFetching} onClick={refresh}>다시 불러오기</button></p>}
    {isLoading && !error && <p role="status">풀이 기록을 불러오는 중입니다.</p>}
    {question && activeEntry && (activeEntry.attempt.practice_type === 'exam' ? <ExamRetryPanel key={activeKey} {...panelProps} /> : activeEntry.attempt.practice_type === 'SQL' ? <SqlPracticePanel key={activeKey} {...panelProps} /> : <CodePracticePanel key={activeKey} {...panelProps} />)}
    {!isLoading && !error && <section className="wrong-list panel" aria-label="풀이 기록 목록">
      <div className="wrong-list-heading"><div><h2>풀었던 문제</h2><p>문제별 최근 결과와 풀이 일시를 표시합니다. 같은 문제의 오답 재풀이는 하나의 항목으로 모입니다.</p></div></div>
      <div className="practice-history-filters">
        <label>유형 <select value={selected} onChange={(event) => updateList({ type: event.target.value })}><option value="all">전체</option>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>최근 결과 <select value={result} onChange={(event) => updateList({ result: event.target.value })}><option value="all">전체</option><option value="correct">정답</option><option value="wrong">오답</option></select></label>
        <label>문제 검색 <input type="search" value={search} onChange={(event) => updateList({ search: event.target.value })} placeholder="문제 이름" /></label>
      </div>
      <div className="wrong-question-list">{visible.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map(({ key, attempt, count }) => {
        const item = questionMap.get(key);
        return <button type="button" className={`wrong-question-row practice-history-row${showExplanation && activeEntry?.key === key ? ' active' : ''}`} key={key} ref={activeEntry?.key === key ? activeRow : null} disabled={!item} onClick={() => openExplanation(key, attempt.id)}>
          <span className="tag">{labels[getPracticeType(attempt)]}{item?.difficulty ? ` · ${item.difficulty}` : ''}</span>
          <span className="wrong-question-title"><strong>{historyTitle(attempt.practice_type, item)}</strong><small>{new Date(attempt.created_at).toLocaleString('ko-KR')} · {count}회 풀이</small></span>
          <span className={`practice-history-result ${attempt.is_correct ? 'correct' : 'wrong'}`}>{attempt.is_correct ? '정답' : '오답'}</span><span className="wrong-question-action">풀이 보기 <ArrowRight size={15} /></span>
        </button>;
      })}</div>
      {allowed.length < entries.length && <p className="wrong-unavailable">현재 등급에서 열 수 없는 풀이 기록은 목록에서 제외됩니다. 기존 통계는 유지됩니다.</p>}
      {visible.length === 0 && <div className="empty-review"><h2>{allowed.length ? '조건에 맞는 풀이 기록이 없습니다.' : entries.length ? '열람할 수 있는 풀이 기록이 없습니다.' : '아직 풀었던 문제가 없습니다.'}</h2><p>문제를 제출하면 기록이 여기에 모입니다.</p><Link to="/exams" className="primary-button">기출문제 풀기</Link></div>}
      {totalPages > 1 && <nav className="admin-pagination" aria-label="풀이 기록 페이지"><button type="button" disabled={currentPage === 0} onClick={() => updateList({ page: currentPage - 1 })}>이전</button><span>{currentPage + 1} / {totalPages}</span><button type="button" disabled={currentPage + 1 >= totalPages} onClick={() => updateList({ page: currentPage + 1 })}>다음</button></nav>}
    </section>}
  </div>;
}
