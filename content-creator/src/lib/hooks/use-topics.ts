'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import type { Topic } from '@/lib/types';
import type { TopicStatus } from '@/lib/constants/status';
import {
  getTopics,
  getTopicById,
  createTopic as storeCreateTopic,
  updateTopic as storeUpdateTopic,
  deleteTopic as storeDeleteTopic,
} from '@/lib/store/topics';
import { useMounted } from './use-mounted';

interface TopicsFilters {
  status?: TopicStatus;
  platform?: string;
}

interface UseTopicsReturn {
  topics: Topic[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取选题列表，支持按状态和平台筛选。
 */
export function useTopics(filters?: TopicsFilters): UseTopicsReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'topics') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  // B6 修复：解构 filters 为原始类型依赖
  const status = filters?.status;
  const platform = filters?.platform;

  const topics = useMemo(() => {
    void version;
    if (!mounted) return [];

    let result = getTopics();

    if (status) {
      result = result.filter((t) => t.status === status);
    }

    if (platform) {
      result = result.filter((t) => t.platform === platform);
    }

    return result;
  }, [status, platform, version, mounted]);

  return { topics, isLoading: !mounted, mutate };
}

interface UseTopicReturn {
  topic: Topic | undefined;
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 根据 ID 获取单个选题。
 */
export function useTopic(id: string | null): UseTopicReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'topics') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  const topic = useMemo(() => {
    void version;
    if (!mounted || !id) return undefined;
    return getTopicById(id);
  }, [id, version, mounted]);

  return { topic, isLoading: !mounted, mutate };
}

type CreateTopicData = Omit<Topic, 'id' | 'createdAt' | 'updatedAt'>;

interface UseCreateTopicReturn {
  create: (data: CreateTopicData) => Topic;
}

/**
 * 创建新选题，返回创建函数。
 */
export function useCreateTopic(): UseCreateTopicReturn {
  const create = useCallback((data: CreateTopicData): Topic => {
    return storeCreateTopic(data);
  }, []);

  return { create };
}

type UpdateTopicData = Partial<Omit<Topic, 'id' | 'createdAt'>>;

interface UseUpdateTopicReturn {
  update: (id: string, data: UpdateTopicData) => Topic | undefined;
}

/**
 * 更新选题，返回更新函数。
 */
export function useUpdateTopic(): UseUpdateTopicReturn {
  const update = useCallback((id: string, data: UpdateTopicData): Topic | undefined => {
    return storeUpdateTopic(id, data);
  }, []);

  return { update };
}

interface UseDeleteTopicReturn {
  remove: (id: string) => Topic[];
}

/**
 * 删除选题，返回删除函数。
 */
export function useDeleteTopic(): UseDeleteTopicReturn {
  const remove = useCallback((id: string): Topic[] => {
    return storeDeleteTopic(id);
  }, []);

  return { remove };
}
