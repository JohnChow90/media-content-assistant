import type { HotTopic } from '@/lib/types';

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
  return newTopic;
}

/** 删除热点话题 */
export function removeHotTopic(id: string): HotTopic[] {
  const topics = getHotTopics();
  const filtered = topics.filter((t) => t.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  return filtered;
}

/** 清空所有热点话题 */
export function clearHotTopics(): HotTopic[] {
  setToStorage(STORAGE_KEY, []);
  return [];
}
