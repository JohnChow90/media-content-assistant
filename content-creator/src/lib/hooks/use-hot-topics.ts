'use client';

import { useState, useMemo, useCallback } from 'react';
import type { HotTopic } from '@/lib/types';
import { getHotTopics } from '@/lib/store/hot-topics';

interface HotTopicsFilters {
  category?: string;
  platform?: string;
  query?: string;
}

interface UseHotTopicsReturn {
  topics: HotTopic[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取热点话题列表，支持按分类、平台和关键词筛选。
 * 使用 useState + useEffect 模式从 localStorage 加载数据，
 * 避免 SSR 时访问 localStorage 导致报错。
 */
export function useHotTopics(filters?: HotTopicsFilters): UseHotTopicsReturn {
  const [version, setVersion] = useState(0);

  const topics = useMemo(() => {
    void version;
    if (typeof window === 'undefined') return [];

    let result = getHotTopics();

    if (filters?.category) {
      result = result.filter((t) => t.category === filters.category);
    }

    if (filters?.platform) {
      result = result.filter((t) => t.platform === filters.platform);
    }

    if (filters?.query) {
      const query = filters.query.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.summary.toLowerCase().includes(query) ||
          t.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    return result;
  }, [filters, version]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { topics, isLoading: false, mutate };
}
