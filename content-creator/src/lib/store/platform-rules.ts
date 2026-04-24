import type { PlatformRule, ViolationWord } from '@/lib/types';

// ─── localStorage helpers ────────────────────────────────────────────────────

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Constants ───────────────────────────────────────────────────────────────

const RULES_KEY = 'cc_platform_rules';
export const VIOLATION_WORDS_KEY = 'cc_violation_words';

// ─── Platform Rules API ──────────────────────────────────────────────────────

/** 获取所有规则，支持按平台和分类筛选 */
export function getRules(filters?: { platform?: string; category?: string }): PlatformRule[] {
  const rules = getFromStorage<PlatformRule[]>(RULES_KEY, []);
  return rules.filter((r) => {
    if (filters?.platform && r.platform !== filters.platform) return false;
    if (filters?.category && r.category !== filters.category) return false;
    return true;
  });
}

/** 根据 ID 获取单条规则 */
export function getRule(id: string): PlatformRule | undefined {
  const rules = getFromStorage<PlatformRule[]>(RULES_KEY, []);
  return rules.find((r) => r.id === id);
}

/** 新增规则 */
export function addRule(data: Omit<PlatformRule, 'id' | 'updatedAt'>): PlatformRule {
  const rules = getFromStorage<PlatformRule[]>(RULES_KEY, []);
  const rule: PlatformRule = {
    ...data,
    id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    updatedAt: new Date().toISOString(),
  };
  rules.unshift(rule);
  setToStorage(RULES_KEY, rules);
  return rule;
}

/** 更新规则 */
export function updateRule(
  id: string,
  data: Partial<Omit<PlatformRule, 'id'>>,
): PlatformRule | undefined {
  const rules = getFromStorage<PlatformRule[]>(RULES_KEY, []);
  const index = rules.findIndex((r) => r.id === id);
  if (index === -1) return undefined;

  rules[index] = {
    ...rules[index],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  setToStorage(RULES_KEY, rules);
  return rules[index];
}

/** 删除规则 */
export function deleteRule(id: string): boolean {
  const rules = getFromStorage<PlatformRule[]>(RULES_KEY, []);
  const filtered = rules.filter((r) => r.id !== id);
  if (filtered.length === rules.length) return false;
  setToStorage(RULES_KEY, filtered);
  return true;
}

// ─── Violation Words API ─────────────────────────────────────────────────────

/** 获取所有违规词，支持按平台和级别筛选 */
export function getViolationWords(filters?: { platform?: string; level?: ViolationWord['level'] }): ViolationWord[] {
  const words = getFromStorage<ViolationWord[]>(VIOLATION_WORDS_KEY, []);
  return words.filter((w) => {
    if (filters?.platform && w.platform !== filters.platform) return false;
    if (filters?.level && w.level !== filters.level) return false;
    return true;
  });
}

/** 新增违规词 */
export function addViolationWord(data: Omit<ViolationWord, 'id'>): ViolationWord {
  const words = getFromStorage<ViolationWord[]>(VIOLATION_WORDS_KEY, []);
  const word: ViolationWord = {
    ...data,
    id: `vw_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  };
  words.unshift(word);
  setToStorage(VIOLATION_WORDS_KEY, words);
  return word;
}

/** 删除违规词 */
export function deleteViolationWord(id: string): boolean {
  const words = getFromStorage<ViolationWord[]>(VIOLATION_WORDS_KEY, []);
  const filtered = words.filter((w) => w.id !== id);
  if (filtered.length === words.length) return false;
  setToStorage(VIOLATION_WORDS_KEY, filtered);
  return true;
}

/** 搜索违规词（模糊匹配） */
export function searchViolationWords(query: string): ViolationWord[] {
  const words = getFromStorage<ViolationWord[]>(VIOLATION_WORDS_KEY, []);
  const lowerQuery = query.toLowerCase();
  return words.filter(
    (w) =>
      w.word.toLowerCase().includes(lowerQuery) ||
      w.description.toLowerCase().includes(lowerQuery),
  );
}
