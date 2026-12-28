import { useEffect, useState } from 'react';
import { ArrowRight, BookmarkX, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReviewRecords } from '../hooks/useReviewRecords';
import { usePracticeDraft } from '../hooks/usePracticeDraft';
import { codeQuestions, practiceQuestions, previousQuestions } from '../data/studyData';
import { summarizeWrongAnswers, wrongAnswerPresentation } from '../lib/wrongAnswers';
import CodePracticePanel from '../components/CodePracticePanel';
import SqlPracticePanel from '../components/SqlPracticePanel';
import ExamRetryPanel from '../components/ExamRetryPanel';
import { restoredExamQuestions } from '../data/restoredExams';
import { previousSimilarExamQuestions, similarExamQuestions } from '../data/similarExams';

const questionMap = new Map([
  ...similarExamQuestions.map((question) => [`exam:${question.id}`, question]),
  ...previousSimilarExamQuestions.map((question) => [`exam:${question.id}`, question]),
  ...Object.entries(previousQuestions).flatMap(([type, questions]) => questions.map((question) => [`${type}:${question.id}`, question])),
  ...restoredExamQuestions.map((question) => [`exam:${question.id}`, question]),
  ...practiceQuestions.map((question) => [`exam:${question.id}`, question]),
  ...Object.entries(codeQuestions).flatMap(([type, questions]) => questions.map((question) => [`${type}:${question.id}`, question])),
]);

export default function WrongAnswersPage() {
  const draft = usePracticeDraft('wrong-answers');
  // undefined는 최초 조회 대기, null은 목록에서 문제를 선택하기 전이다.
  const [active, setActive] = useState();
  const activeKey = active?.key;
  const { attempts: records, isLoading, isFetching, error: loadError, refresh: refreshAttempts, labels, reviewKey } = useReviewRecords(activeKey);
  const attempts = isLoading || loadError ? null : records;
  const [filter, setFilter] = useState('all');

  const { pending: allPending, resolvedCount, totalWrongAttempts, unavailableCount } = summarizeWrongAnswers(attempts ?? [], questionMap);
  const pending = allPending.filter(entry => labels[entry.category]);
  const selected = labels[filter] ? filter : 'all';
  const visible = selected === 'all' ? pending : pending.filter(entry => entry.category === selected);
  const activeQuestion = questionMap.get(reviewKey);
  const activeType = reviewKey?.split(':', 1)[0];
  useEffect(() => {
    if (!attempts || active !== undefined) return;
    const saved = draft.read();
    const match = saved?.review?.attemptId && pending.find(item =>
      item.attemptId === saved.review.attemptId && item.question.id === saved.questionId);
    if (match) {
      setFilter(saved.review.filter === match.category ? match.category : 'all');
    } else if (saved) {
      draft.discard(saved.questionId);
    }
    setActive(match || null);
  }, [attempts, active, draft, pending]);

  const selectQuestion = (entry) => {
    if (entry?.key === activeKey) return;
    draft.discard(active?.question.id);
    setActive(entry);
  };
  const closeQuestion = () => selectQuestion(null);
  const changeFilter = (value) => {
    setFilter(value);
    const saved = draft.read();
    if (active && saved?.review?.attemptId === active.attemptId) {
      draft.write(saved.questionId, saved.answer, { ...saved.review, filter: value });
    }
  };
  const reviewDraft = {
    ...draft,
    write: (id, answer) => draft.write(id, answer, { attemptId: active.attemptId, filter: selected }),
  };

  return <div className="subpage">
    <div className="subpage-header"><div><p className="eyebrow">REVIEW DESK</p><h1>오답노트</h1><p>마지막 풀이가 오답인 문제를 유형별로 모아 다시 풀어봅니다.</p></div><BookmarkX className="header-line-icon" size={42} /></div>
    <div className="wrong-summary">
      <div className="summary-card"><span>누적 오답</span><strong>{attempts ? totalWrongAttempts : '—'}</strong><small>틀린 풀이 기록</small></div>
      <div className="summary-card"><span>다시 풀 문제</span><strong>{attempts ? pending.length : '—'}</strong><small>지금 다시 풀 수 있는 문제</small></div>
      <div className="summary-card"><span>복습 완료</span><strong>{attempts ? resolvedCount : '—'}</strong><small>오답 이후 정답을 맞힌 문제</small></div>
    </div>
    {loadError && <div className="save-error wrong-load-error" role={isFetching ? 'status' : 'alert'}>{isFetching ? '다시 불러오는 중입니다.' : loadError} <button type="button" disabled={isFetching} onClick={refreshAttempts}>다시 불러오기</button></div>}
    {activeQuestion && (activeType === 'exam'
      ? <ExamRetryPanel key={activeKey} draft={reviewDraft} question={activeQuestion} onClose={closeQuestion} onAttemptSaved={refreshAttempts} />
      : activeType === 'SQL'
        ? <SqlPracticePanel key={activeKey} draft={reviewDraft} question={activeQuestion} onClose={closeQuestion} onNext={closeQuestion} onAttemptSaved={refreshAttempts} closeLabel="오답 목록으로" nextLabel="오답 목록으로 돌아가기" />
        : <CodePracticePanel key={activeKey} draft={reviewDraft} question={activeQuestion} onClose={closeQuestion} onNext={closeQuestion} onAttemptSaved={refreshAttempts} closeLabel="오답 목록으로" nextLabel="오답 목록으로 돌아가기" />)}
    {attempts === null && !loadError && <div className="empty-review panel"><div className="empty-icon"><RotateCcw size={22} /></div><h2>오답 기록을 불러오는 중입니다.</h2></div>}
    {attempts && pending.length === 0 && !loadError && <div className="empty-review panel"><div className="empty-icon"><RotateCcw size={22} /></div><h2>지금 다시 풀 수 있는 오답이 없습니다.</h2><p>문제를 틀리면 여기에 모입니다. 오답을 다시 맞히면 복습 완료로 집계됩니다.</p><div className="wrong-empty-actions"><Link to="/exams" className="primary-button">기출문제 풀기 <ArrowRight size={15} /></Link><Link to="/code" className="secondary-button">코드 연습하기 <ArrowRight size={15} /></Link></div></div>}
    {attempts && pending.length > 0 && <section className="wrong-list panel" aria-label="다시 풀 문제 목록">
      <div className="wrong-list-heading"><div><h2>다시 풀 문제</h2><p>마지막 풀이가 오답인 문제입니다. 여기서 다시 맞히면 목록에서 빠집니다.</p></div><label>유형 <select value={selected} onChange={(event) => changeFilter(event.target.value)}><option value="all">전체</option>{Object.entries(labels).map(([type, label]) => <option key={type} value={type}>{label}</option>)}</select></label></div>
      <div className="wrong-question-list">{visible.map(entry => {
        const { key, type, question } = entry;
        const { label, title } = wrongAnswerPresentation(type, question);
        return <button type="button" className={`wrong-question-row${activeKey === key ? ' active' : ''}`} key={key} onClick={() => selectQuestion(entry)}><span className="tag">{label}{question.difficulty ? ` · ${question.difficulty}` : ''}</span><span className="wrong-question-title">{title}</span><span className="wrong-question-action">다시 풀기 <ArrowRight size={15} /></span></button>;
      })}</div>
      {visible.length === 0 && <p className="wrong-filter-empty">이 유형에는 다시 풀 문제가 없습니다.</p>}
    </section>}
    {allPending.length > pending.length && <p className="wrong-unavailable">현재 등급에서 열 수 없는 오답은 누적 오답에만 포함됩니다.</p>}
    {unavailableCount > 0 && <p className="wrong-unavailable">현재 문제은행에서 찾을 수 없는 오답 {unavailableCount}개는 다시 풀이할 수 없습니다.</p>}
  </div>;
}
