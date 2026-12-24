import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { normalizeSummaryPreferences } from '../lib/examSummaryPreferences';

// 학습하기와 실기 요약 사이를 이동해도 앞 화면의 저장이 끝난 뒤 같은 계정의 목록을 읽는다.
const pendingWrites = new Map();

const readPreferences = (userId) => supabase.from('exam_summary_preferences')
  .select('card_order, hidden_card_ids').eq('user_id', userId).maybeSingle();

function legacyOrder(userId) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(`exam-summary-order:${userId}`));
    return Array.isArray(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function useExamSummaryPreferences(userId, defaultOrder, availableOrder = defaultOrder, previousDefaults) {
  const [state, setState] = useState({ userId: null, status: 'loading', preferences: normalizeSummaryPreferences(null, defaultOrder, availableOrder), error: '', saved: false });
  const [isSaving, setIsSaving] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  const generation = useRef(0);
  const activeUserId = useRef(userId);
  const savePending = useRef(false);
  activeUserId.current = userId;

  useEffect(() => {
    const requestGeneration = ++generation.current;
    const isCurrent = () => generation.current === requestGeneration && activeUserId.current === userId;
    savePending.current = false;
    setIsSaving(false);
    setState({ userId, status: 'loading', preferences: normalizeSummaryPreferences(null, defaultOrder, availableOrder), error: '', saved: false });

    async function load() {
      try {
        if (!userId) return;
        const pending = pendingWrites.get(userId);
        const failed = pending && await pending.then(result => Boolean(result.error), () => true);
        if (!isCurrent()) return;
        let result = await readPreferences(userId);
        if (result.error) throw result.error;
        if (!isCurrent()) return;
        const previousOrder = !result.data ? legacyOrder(userId) : null;
        if (previousOrder) {
          const migrated = normalizeSummaryPreferences({ card_order: previousOrder }, defaultOrder, availableOrder, previousDefaults);
          // 다른 기기에서 이미 생성한 설정은 덮어쓰지 않습니다.
          const { error } = await supabase.from('exam_summary_preferences').upsert({
            user_id: userId, card_order: migrated.cardOrder, hidden_card_ids: migrated.hiddenCardIds,
          }, { onConflict: 'user_id', ignoreDuplicates: true });
          if (error) throw error;
          if (!isCurrent()) return;
          result = await readPreferences(userId);
          if (result.error) throw result.error;
        }
        if (isCurrent()) setState({
          userId, status: 'ready', preferences: normalizeSummaryPreferences(result.data, defaultOrder, availableOrder, previousDefaults),
          error: failed ? '이전 화면의 저장 결과를 확인하지 못해 계정에 저장된 목록을 불러왔습니다.' : '', saved: false,
        });
      } catch {
        if (isCurrent()) setState((current) => ({ ...current, status: 'error', error: '실기 요약 목록을 불러오지 못했습니다. 다시 불러와 주세요.' }));
      }
    }
    load();
    return () => { generation.current += 1; };
  }, [userId, defaultOrder, availableOrder, previousDefaults, reloadVersion]);

  const ready = Boolean(userId) && state.userId === userId && state.status === 'ready';
  const persistPreferences = async (next) => {
    if (!ready || savePending.current || pendingWrites.has(userId)) return false;
    const requestGeneration = generation.current;
    const isCurrent = () => generation.current === requestGeneration && activeUserId.current === userId;
    const previous = state.preferences;
    savePending.current = true;
    setIsSaving(true);
    setState((current) => ({ ...current, preferences: next, error: '', saved: false }));
    try {
      const write = Promise.resolve(supabase.from('exam_summary_preferences').upsert({
        user_id: userId, card_order: next.cardOrder, hidden_card_ids: next.hiddenCardIds,
      }, { onConflict: 'user_id' }).select('card_order, hidden_card_ids').single());
      pendingWrites.set(userId, write);
      const { data, error } = await write;
      if (error) throw error;
      if (!isCurrent()) return false;
      setState((current) => ({ ...current, preferences: normalizeSummaryPreferences(data, defaultOrder, availableOrder), saved: true }));
      return true;
    } catch {
      if (isCurrent()) setState((current) => ({ ...current, preferences: previous, error: '변경을 저장하지 못해 기존 목록으로 되돌렸습니다. 다시 시도해 주세요.' }));
      return false;
    } finally {
      pendingWrites.delete(userId);
      if (isCurrent()) { savePending.current = false; setIsSaving(false); }
    }
  };

  return {
    preferences: state.userId === userId ? state.preferences : normalizeSummaryPreferences(null, defaultOrder, availableOrder),
    isLoading: state.userId !== userId || state.status === 'loading',
    isSaving, hasLoaded: ready, canEdit: ready && !isSaving, error: state.userId === userId ? state.error : '',
    saved: state.userId === userId && state.saved,
    persistPreferences, reload: () => setReloadVersion((version) => version + 1),
  };
}
