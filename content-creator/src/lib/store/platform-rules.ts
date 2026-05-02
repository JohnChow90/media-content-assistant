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

/** 清空所有规则 */
export function clearRules(): void {
  setToStorage(RULES_KEY, []);
}

/** 清空所有违规词 */
export function clearViolationWords(): void {
  setToStorage(VIOLATION_WORDS_KEY, []);
}

/**
 * 通过 AI 获取各平台最新运营规则
 * 调用 AI API 生成 4 大平台（微信、抖音、百度、小红书）的最新规则摘要
 */
export async function fetchLatestRulesFromAI(
  platform?: string,
): Promise<PlatformRule[]> {
  const settings = typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('cc_ai_settings') || '{}')
    : {};
  const activeModelId = settings.activeModelId || '';
  const modelList = settings.models || [];
  const currentModel = modelList.find((m: { id: string }) => m.id === activeModelId) || modelList[0];

  if (!currentModel) {
    throw new Error('未配置 AI 模型，请先在设置中配置 API Key');
  }

  const platformFilter = platform
    ? `请重点获取 ${platform} 平台的规则`
    : '请覆盖微信公众号、抖音、百家号、企鹅号 4 个平台';

  const prompt = `你是一个平台运营规则专家。请生成当前最新的各平台内容运营规则，要求信息准确、实用。

${platformFilter}。

返回格式为 JSON 数组，每个元素包含：
- platform: 平台代码（wechat/toutiao/baijiahao/pengpai）
- title: 规则标题，简洁明了
- content: 规则详细内容，包括具体要求和注意事项
- category: 分类（内容规范/审核标准/原创保护/广告规范/运营技巧/违规处罚）

规则内容要精简提炼，去掉冗余信息，突出关键要点和数值要求。
请返回至少 10 条规则，只返回 JSON 数组，不要其他内容。`;

  try {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        model: currentModel.modelCode || currentModel.id,
        provider: currentModel.provider,
        apiKey: currentModel.apiKey,
        endpoint: currentModel.endpoint,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`API 请求失败 (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data);
          if (parsed.content) fullContent += parsed.content;
        } catch {}
      }
    }

    const jsonMatch = fullContent.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('未能从 AI 回复中解析出规则数据');

    const newRules = JSON.parse(jsonMatch[0]) as Array<{
      platform: string;
      title: string;
      content: string;
      category: string;
    }>;

    const rules = getFromStorage<PlatformRule[]>(RULES_KEY, []);
    const now = new Date().toISOString();

    for (const r of newRules) {
      rules.unshift({
        id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        platform: r.platform,
        title: r.title,
        content: r.content,
        category: r.category || '未分类',
        updatedAt: now,
      });
    }

    setToStorage(RULES_KEY, rules);
    return rules;
  } catch (error) {
    console.error('获取规则失败:', error);
    throw error;
  }
}
