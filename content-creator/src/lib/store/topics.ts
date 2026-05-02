import type { Topic } from '@/lib/types';
import { TopicStatus } from '@/lib/constants/status';
import { emitStoreChange } from './store-events';

const STORAGE_KEY = 'cc_topics';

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

/** 获取所有选题 */
export function getTopics(): Topic[] {
  return getFromStorage<Topic[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取单个选题 */
export function getTopicById(id: string): Topic | undefined {
  const topics = getTopics();
  return topics.find((t) => t.id === id);
}

/** 创建选题 */
export function createTopic(data: Omit<Topic, 'id' | 'createdAt' | 'updatedAt'>): Topic {
  const topics = getTopics();
  const now = new Date().toISOString();
  const newTopic: Topic = {
    ...data,
    id: `topic_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  };
  topics.unshift(newTopic);
  setToStorage(STORAGE_KEY, topics);
  emitStoreChange('topics');
  return newTopic;
}

/** 更新选题 */
export function updateTopic(
  id: string,
  updates: Partial<Omit<Topic, 'id' | 'createdAt'>>
): Topic | undefined {
  const topics = getTopics();
  const index = topics.findIndex((t) => t.id === id);
  if (index === -1) return undefined;

  topics[index] = {
    ...topics[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  setToStorage(STORAGE_KEY, topics);
  emitStoreChange('topics');
  return topics[index];
}

/** 删除选题 */
export function deleteTopic(id: string): Topic[] {
  const topics = getTopics();
  const filtered = topics.filter((t) => t.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  emitStoreChange('topics');
  return filtered;
}

/** 清空所有选题 */
export function clearTopics(): void {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('topics');
}

/** 获取按状态统计的选题数量 */
export function getTopicCounts(): Record<TopicStatus, number> {
  const topics = getTopics();
  return {
    [TopicStatus.Idea]: topics.filter((t) => t.status === TopicStatus.Idea).length,
    [TopicStatus.Draft]: topics.filter((t) => t.status === TopicStatus.Draft).length,
    [TopicStatus.InProgress]: topics.filter((t) => t.status === TopicStatus.InProgress).length,
    [TopicStatus.Review]: topics.filter((t) => t.status === TopicStatus.Review).length,
    [TopicStatus.Published]: topics.filter((t) => t.status === TopicStatus.Published).length,
  };
}
