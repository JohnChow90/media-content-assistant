import type { HotTopic } from '@/lib/types';
import { emitStoreChange } from './store-events';

const STORAGE_KEY = 'cc_hot_topics';

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 存储空间不足时静默失败
  }
}

/** 获取所有热点话题 */
export function getHotTopics(): HotTopic[] {
  return getFromStorage<HotTopic[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取单个热点话题 */
export function getHotTopicById(id: string): HotTopic | undefined {
  const topics = getHotTopics();
  return topics.find((t) => t.id === id);
}

/** 添加热点话题 */
export function addHotTopic(topic: Omit<HotTopic, 'id' | 'createdAt'>): HotTopic {
  const topics = getHotTopics();
  const newTopic: HotTopic = {
    ...topic,
    id: `hot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  topics.unshift(newTopic);
  setToStorage(STORAGE_KEY, topics);
  emitStoreChange('hot-topics');
  return newTopic;
}

/** 删除热点话题 */
export function removeHotTopic(id: string): HotTopic[] {
  const topics = getHotTopics();
  const filtered = topics.filter((t) => t.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  emitStoreChange('hot-topics');
  return filtered;
}

/** 清空所有热点话题 */
export function clearHotTopics(): HotTopic[] {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('hot-topics');
  return [];
}

/**
 * 通过 AI 获取最新热点话题
 * 调用 AI API 生成各平台最新热点，替换原有数据
 */
export async function refreshHotTopicsFromAI(
  models?: { id: string; provider: string; apiKey?: string; endpoint?: string }[]
): Promise<HotTopic[]> {
  const settings = typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('cc_ai_settings') || '{}')
    : {};
  const activeModelId = settings.activeModelId || '';
  const modelList = models || settings.models || [];
  const currentModel = modelList.find((m: { id: string }) => m.id === activeModelId) || modelList[0];

  if (!currentModel) {
    // No model configured, return empty
    return [];
  }

  const prompt = `你是一个热点数据采集助手。请生成当前最新的各平台热点话题列表，要求数据真实准确。

返回格式为 JSON 数组，每个元素包含：
- title: 热点标题
- summary: 一句话摘要
- source: 来源（如"微博热搜"）
- platform: 平台代码（weibo/toutiao/baidu/zhihu/bilibili）
- heat: 热度数值（整数）
- category: 分类（科技/财经/文化/教育/健康/娱乐/体育/社会）
- tags: 标签数组（2-3个）

注意：不要包含 url 字段，因为你无法知道真实链接地址。
请返回至少 15 条热点，覆盖多个平台和分类。只返回 JSON 数组，不要其他内容。`;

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

    // Extract JSON array from response
    const jsonMatch = fullContent.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('未能从 AI 回复中解析出热点数据');

    const newTopics = JSON.parse(jsonMatch[0]) as Array<{
      title: string;
      summary: string;
      source: string;
      platform: string;
      heat: number;
      category: string;
      url?: string;
      tags: string[];
    }>;

    const now = new Date().toISOString();
    const hotTopics: HotTopic[] = newTopics.map((t) => ({
      id: `hot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title: t.title,
      summary: t.summary,
      source: t.source,
      platform: t.platform,
      heat: t.heat,
      category: t.category,
      url: t.url || '',
      createdAt: now,
      tags: t.tags || [],
    }));

    // Replace existing data
    setToStorage(STORAGE_KEY, hotTopics);
    emitStoreChange('hot-topics');
    return hotTopics;
  } catch (error) {
    console.error('刷新热点失败:', error);
    throw error;
  }
}
