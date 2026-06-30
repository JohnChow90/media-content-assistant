/**
 * 选题 Repository 抽象层
 *
 * 提供异步数据访问接口，支持 localStorage 和 Supabase 两种后端。
 * 当前默认使用 localStorage 后端，可通过 setStorageBackend() 切换。
 *
 * 使用方式：
 *   import { topicRepository } from '@/lib/storage/repositories';
 *   const topics = await topicRepository.getAll();
 */

import {
  getStorageBackend,
  type StorageBackend,
} from '@/lib/storage/backend';
import type { Topic } from '@/lib/types';
import { TopicStatus } from '@/lib/constants/status';

export interface TopicFilters {
  status?: TopicStatus;
  platform?: string;
}

export interface CreateTopicData {
  title: string;
  description: string;
  platform: string;
  status?: TopicStatus;
  priority?: string;
  tags?: string[];
  hotTopicId?: string;
  content?: string;
  scheduledDate?: string;
}

export class TopicRepository {
  private readonly KEY = 'cc_topics';

  constructor(private backend: StorageBackend = getStorageBackend()) {}

  /** 获取所有选题，支持筛选 */
  async getAll(filters?: TopicFilters): Promise<Topic[]> {
    const topics = await this.backend.get<Topic[]>(this.KEY, []);
    if (!filters) return topics;

    let result = topics;
    if (filters.status) {
      result = result.filter((t) => t.status === filters.status);
    }
    if (filters.platform) {
      result = result.filter((t) => t.platform === filters.platform);
    }
    return result;
  }

  /** 根据 ID 获取单个选题 */
  async getById(id: string): Promise<Topic | undefined> {
    const topics = await this.backend.get<Topic[]>(this.KEY, []);
    return topics.find((t) => t.id === id);
  }

  /** 创建选题 */
  async create(data: CreateTopicData): Promise<Topic> {
    const topics = await this.backend.get<Topic[]>(this.KEY, []);
    const now = new Date().toISOString();
    const newTopic: Topic = {
      id: `topic_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title: data.title,
      description: data.description,
      platform: data.platform,
      status: data.status || TopicStatus.Idea,
      priority: (data.priority as Topic['priority']) || 'medium',
      tags: data.tags || [],
      hotTopicId: data.hotTopicId,
      content: data.content || '',
      scheduledDate: data.scheduledDate,
      createdAt: now,
      updatedAt: now,
    };
    topics.unshift(newTopic);
    await this.backend.set(this.KEY, topics);
    return newTopic;
  }

  /** 更新选题 */
  async update(
    id: string,
    updates: Partial<Omit<Topic, 'id' | 'createdAt'>>,
  ): Promise<Topic | undefined> {
    const topics = await this.backend.get<Topic[]>(this.KEY, []);
    const index = topics.findIndex((t) => t.id === id);
    if (index === -1) return undefined;

    topics[index] = {
      ...topics[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await this.backend.set(this.KEY, topics);
    return topics[index];
  }

  /** 删除选题 */
  async remove(id: string): Promise<boolean> {
    const topics = await this.backend.get<Topic[]>(this.KEY, []);
    const filtered = topics.filter((t) => t.id !== id);
    if (filtered.length === topics.length) return false;
    await this.backend.set(this.KEY, filtered);
    return true;
  }

  /** 获取按状态统计的数量 */
  async getCounts(): Promise<Record<TopicStatus, number>> {
    const topics = await this.backend.get<Topic[]>(this.KEY, []);
    return {
      [TopicStatus.Idea]: topics.filter((t) => t.status === TopicStatus.Idea).length,
      [TopicStatus.Draft]: topics.filter((t) => t.status === TopicStatus.Draft).length,
      [TopicStatus.InProgress]: topics.filter((t) => t.status === TopicStatus.InProgress).length,
      [TopicStatus.Review]: topics.filter((t) => t.status === TopicStatus.Review).length,
      [TopicStatus.Published]: topics.filter((t) => t.status === TopicStatus.Published).length,
    };
  }
}

// ─── 单例导出 ────────────────────────────────────────────────────────────────

let _topicRepo: TopicRepository | null = null;

export function getTopicRepository(): TopicRepository {
  if (!_topicRepo) {
    _topicRepo = new TopicRepository();
  }
  return _topicRepo;
}

export const topicRepository = getTopicRepository();
