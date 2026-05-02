'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import type { HotTopic } from '@/lib/types';
import { getHotTopics } from '@/lib/store/hot-topics';
import { useMounted } from './use-mounted';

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
 * 使用 useMounted 确保 localStorage 只在客户端访问。
 */
export function useHotTopics(filters?: HotTopicsFilters): UseHotTopicsReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'hot-topics') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  const topics = useMemo(() => {
    void version;
    if (!mounted) return [];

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
  }, [filters, version, mounted]);

  return { topics, isLoading: !mounted, mutate };
}
