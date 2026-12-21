export function normalizeSummaryPreferences(saved, defaultOrder, availableOrder = defaultOrder, previousDefaults = []) {
  const knownKeys = new Set(availableOrder);
  const validKeys = (keys) => Array.isArray(keys) ? [...new Set(keys.filter((key) => knownKeys.has(key)))] : [];
  const savedOrder = validKeys(saved?.card_order);
  const orderedKeys = new Set(savedOrder);
  const defaults = new Set(defaultOrder);
  const hidden = new Set(validKeys(saved?.hidden_card_ids).filter(key => orderedKeys.has(key) || defaults.has(key)));
  // 저장할 때 기본 키가 모두 포함된다. 새 기본 목록이 반영된 뒤에는 복원한 카드도 그대로 둔다.
  if (defaultOrder.some(key => !orderedKeys.has(key) && !previousDefaults.includes(key))) {
    for (const key of previousDefaults) {
      if (orderedKeys.has(key) && !defaults.has(key)) hidden.add(key);
    }
  }
  return {
    cardOrder: [...savedOrder, ...defaultOrder.filter((key) => !orderedKeys.has(key))],
    hiddenCardIds: [...hidden],
  };
}

export function addSummaryCard(preferences, key, availableOrder) {
  if (!availableOrder.includes(key)) return preferences;
  if (preferences.cardOrder.includes(key) && !preferences.hiddenCardIds.includes(key)) return preferences;
  return {
    cardOrder: preferences.cardOrder.includes(key) ? preferences.cardOrder : [...preferences.cardOrder, key],
    hiddenCardIds: preferences.hiddenCardIds.filter(item => item !== key),
  };
}

export function moveSummaryCard(cardOrder, visibleKeys, fromKey, toKey) {
  if (!fromKey || fromKey === toKey || !visibleKeys.includes(fromKey) || !visibleKeys.includes(toKey)) return cardOrder;
  const nextVisibleKeys = [...visibleKeys];
  nextVisibleKeys.splice(nextVisibleKeys.indexOf(fromKey), 1);
  nextVisibleKeys.splice(visibleKeys.indexOf(toKey), 0, fromKey);
  const replacements = new Map(visibleKeys.map((key, index) => [key, nextVisibleKeys[index]]));
  return cardOrder.map((key) => replacements.get(key) ?? key);
}
