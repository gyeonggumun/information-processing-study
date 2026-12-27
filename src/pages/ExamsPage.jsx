import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { practiceQuestions } from '../data/studyData';
import { usePracticeAttempts } from '../hooks/usePracticeAttempts';
import { usePracticeDraft } from '../hooks/usePracticeDraft';
import PracticeSession from '../components/PracticeSession';
import { getUnseenQuestions } from '../lib/practiceHistory';
import ExamRetryPanel from '../components/ExamRetryPanel';
import { useAuth } from '../contexts/AuthContext';
import { hasRequiredRole } from '../lib/appRoles';

const getRandomQuestion = (questions) => questions[Math.floor(Math.random() * questions.length)];

export default function ExamsPage() {
  const { appRole } = useAuth();
  const draft = usePracticeDraft('exam');
  const { completedKeys, isLoading, isFetching, error, refresh } = usePracticeAttempts();
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (started || isLoading || error) return;
    const unseen = getUnseenQuestions(practiceQuestions, 'exam', completedKeys);
    setSelectedQuestion(draft.restore(unseen) ?? getRandomQuestion(unseen) ?? null);
    setStarted(true);
  }, [started, isLoading, error, completedKeys, draft]);
  const activeQuestion = selectedQuestion;
  const pickRandomQuestion = () => {
    draft.discard(activeQuestion?.id);
    setSelectedQuestion(getRandomQuestion(getUnseenQuestions(practiceQuestions, 'exam', completedKeys, activeQuestion?.id)) ?? getRandomQuestion(getUnseenQuestions(practiceQuestions, 'exam', completedKeys)) ?? null);
  };

  return (
    <div className="subpage">
      <div className="subpage-header"><div><p className="eyebrow">RANDOM QUESTION PRACTICE</p><h1>기출문제</h1><p>실기 기출 유형을 바탕으로 만든 필답형 연습문제입니다. 답안을 입력하면 등록된 정답과 비교해 자동 채점합니다.</p></div></div>
      <p className="practice-history-link">{hasRequiredRole(appRole, 'pro') && <><Link to="/restored-exams">실기 복원 랜덤 문제 풀기 · Pro</Link> · <Link to="/similar-exams">실기 유사 랜덤 문제 풀기 · Pro</Link> · </>}<Link to="/practice-history">풀었던 문제와 풀이 기록 보기</Link></p>
      <PracticeSession error={error} isFetching={isFetching} loading={isLoading || !started} refresh={refresh}>
        {activeQuestion ? <ExamRetryPanel draft={draft} key={activeQuestion.id} question={activeQuestion} isRetry={false} onClose={pickRandomQuestion} onNext={pickRandomQuestion} closeLabel="다른 문제" nextLabel="다음 랜덤 문제" /> : <section className="empty-review panel"><h2>기출문제를 모두 풀었습니다.</h2><p>풀었던 문제의 해설은 풀이 기록에서 확인하고, 틀린 문제는 오답노트에서 다시 풀 수 있습니다.</p><div className="wrong-empty-actions"><Link to="/practice-history" className="primary-button">풀이 기록 보기</Link><Link to="/wrong-answers" className="secondary-button">오답 다시 풀기</Link></div></section>}
      </PracticeSession>
      <div className="notice-panel"><CheckCircle2 size={19} /><span>소프트웨어 설계·개발, 데이터베이스, 정보시스템 구축관리에서 무작위로 출제합니다. 프로그래밍 언어와 SQL은 코드 연습에서 풀 수 있습니다.</span></div>
    </div>
  );
}
