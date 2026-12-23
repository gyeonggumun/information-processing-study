import { useAuth } from '../contexts/AuthContext';
import { hasRequiredRole } from '../lib/appRoles';
import { getPracticeType, practiceKey } from '../lib/practiceHistory';
import { usePracticeAttempts } from './usePracticeAttempts';

const basicLabels = { exam: '기출문제', C: 'C', Java: 'Java', Python: 'Python', SQL: 'SQL' };
const proLabels = { ...basicLabels, restored: '실기 복원', similar: '실기 유사' };

export function useReviewRecords(activeKey) {
  const { appRole } = useAuth();
  const records = usePracticeAttempts();
  const labels = hasRequiredRole(appRole, 'pro') ? proLabels : basicLabels;
  // 정답을 맞혀 오답 목록에서 빠져도 방금 본 풀이는 유지한다.
  // 계정·권한 변경이나 기록 초기화로 열람할 수 없게 되면 열린 패널도 닫는다.
  const activeAttempt = activeKey && records.attempts.find(attempt =>
    practiceKey(attempt.practice_type, attempt.question_id) === activeKey);
  const reviewKey = activeAttempt && labels[getPracticeType(activeAttempt)] ? activeKey : null;
  return { ...records, labels, reviewKey };
}
