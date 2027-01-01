import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { createPracticeDraft } from '../lib/practiceDraft';

export function usePracticeDraft(scope, listKey) {
  const { practiceSessionKey } = useAuth();
  const location = useLocation();
  const key = listKey ?? location.key;
  return useMemo(() => createPracticeDraft(practiceSessionKey, key, scope), [practiceSessionKey, key, scope]);
}

// 오답 복습과 풀이 기록은 같은 패널을 사용하지만 작성 중인 랜덤 문제와 분리한다.
export function usePracticeAnswer(draft, questionId) {
  const [initial] = useState(() => draft?.answerFor(questionId) ?? '');
  const [answer, setAnswer] = useState(initial);
  function update(value) {
    setAnswer(value);
    draft?.write(questionId, value);
  }
  return [answer, update, Boolean(initial) && answer === initial];
}
