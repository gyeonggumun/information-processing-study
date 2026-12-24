import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const FavoritesContext = createContext(null);

function loadFavorites(userId) {
  return supabase.from('study_favorites')
    .select('subject_id, material_id, created_at, sort_order')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
}

export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const activeUserId = useRef(user?.id);
  activeUserId.current = user?.id;
  const generation = useRef(0);
  const saving = useRef(false);
  const [revision, setRevision] = useState(0);
  const [favorites, setFavorites] = useState([]);
  const [load, setLoad] = useState({ userId: null, status: 'loading' });
  const [pendingMaterialId, setPendingMaterialId] = useState(null);
  const [isReordering, setIsReordering] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const request = ++generation.current;
    saving.current = false;
    setPendingMaterialId(null);
    setIsReordering(false);

    setFavorites([]);
    setError('');
    setLoad({ userId: user?.id, status: 'loading' });
    if (!user) return;
    async function read() {
      try {
        const { data, error: fetchError } = await loadFavorites(user.id);
        if (fetchError) throw fetchError;
        if (request !== generation.current) return;
        setFavorites(data ?? []);
        setLoad({ userId: user.id, status: 'ready' });
      } catch {
        if (request !== generation.current) return;
        setError('즐겨찾기 자료를 불러오지 못했습니다.');
        setLoad({ userId: user.id, status: 'error' });
      }
    }
    read();
    return () => { generation.current++; };
  }, [user?.id, revision]);

  const current = load.userId === user?.id;
  const isLoading = Boolean(user) && (!current || load.status === 'loading');
  const hasLoaded = current && load.status === 'ready';
  const canEdit = hasLoaded && !pendingMaterialId && !isReordering;
  const isFavorite = useCallback((materialId) => hasLoaded && favorites.some((favorite) => favorite.material_id === materialId), [hasLoaded, favorites]);

  const toggleFavorite = useCallback(async ({ subjectId, materialId }) => {
    if (!user || !canEdit || saving.current) return false;

    const request = generation.current;
    const wasFavorite = isFavorite(materialId);
    const sortOrder = favorites.length ? favorites[0].sort_order - 1 : 0;
    saving.current = true;
    setPendingMaterialId(materialId);
    setError('');

    try {
      const result = wasFavorite
        ? await supabase.from('study_favorites').delete().eq('user_id', user.id).eq('material_id', materialId)
        : await supabase.from('study_favorites').insert({ user_id: user.id, subject_id: subjectId, material_id: materialId, sort_order: sortOrder });
      if (result.error) throw result.error;
      if (request !== generation.current || activeUserId.current !== user.id) return false;
      setFavorites((current) => wasFavorite
        ? current.filter((favorite) => favorite.material_id !== materialId)
        : [{ subject_id: subjectId, material_id: materialId, created_at: new Date().toISOString(), sort_order: sortOrder }, ...current]);
      return true;
    } catch {
      if (request === generation.current) setError('즐겨찾기를 저장하지 못했습니다. 다시 불러와 확인해 주세요.');
      return false;
    } finally {
      if (request === generation.current) {
        saving.current = false;
        setPendingMaterialId(null);
      }
    }
  }, [favorites, isFavorite, canEdit, user]);

  const reorderFavorites = useCallback(async (draggedId, targetId) => {
    if (!user || !canEdit || saving.current) return false;

    const fromIndex = favorites.findIndex((favorite) => favorite.material_id === draggedId);
    const toIndex = favorites.findIndex((favorite) => favorite.material_id === targetId);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return false;

    const next = [...favorites];
    const [dragged] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, dragged);
    const reordered = next.map((favorite, index) => ({ ...favorite, sort_order: index }));

    const request = generation.current;
    const isCurrent = () => request === generation.current && activeUserId.current === user.id;
    saving.current = true;
    setFavorites(reordered);
    setIsReordering(true);
    setError('');
    try {
      const { error: saveError } = await supabase.rpc('reorder_study_favorites', {
        p_material_ids: reordered.map((favorite) => favorite.material_id),
      });
      if (saveError) throw saveError;
      return isCurrent();
    } catch {
      if (!isCurrent()) return false;
      setFavorites(favorites);
      try {
        const { data, error: readError } = await loadFavorites(user.id);
        if (readError) throw readError;
        if (!isCurrent()) return false;
        setFavorites(data ?? []);
        setError('순서를 저장하지 못해 계정의 즐겨찾기를 다시 불러왔습니다.');
      } catch {
        if (isCurrent()) setError('순서를 저장하지 못해 변경 전 목록을 표시합니다. 다시 불러와 확인해 주세요.');
      }
      return false;
    } finally {
      if (isCurrent()) {
        saving.current = false;
        setIsReordering(false);
      }
    }
  }, [favorites, canEdit, user]);

  const reload = () => { if (!saving.current) setRevision(value => value + 1); };
  return <FavoritesContext.Provider value={{ favorites: hasLoaded ? favorites : [], isLoading, hasLoaded, canEdit, error: current ? error : '', reload, pendingMaterialId, isReordering, isFavorite, toggleFavorite, reorderFavorites }}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites는 FavoritesProvider 안에서 사용해야 합니다.');
  return context;
}
