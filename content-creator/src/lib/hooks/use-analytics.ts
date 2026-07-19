'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import type { AnalyticsData } from '@/lib/types';
import {
  getAnalyticsData,
  getAnalyticsSummary as storeGetAnalyticsSummary,
} from '@/lib/store/analytics';
import { useMounted } from './use-mounted';

const DEFAULT_SUMMARY = {
  totalViews: 0,
  totalLikes: 0,
  totalComments: 0,
  totalShares: 0,
  totalFollowers: 0,
  totalPublishedCount: 0,
  avgViews: 0,
  avgLikes: 0,
  avgComments: 0,
  avgShares: 0,
  recordCount: 0,
};

interface AnalyticsFilters {
  platform?: string;
  dateRange?: {
    start: string;
    end: string;
  };
}

interface UseAnalyticsReturn {
  analytics: AnalyticsData[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取分析数据，支持按平台和日期范围筛选。
 */
export function useAnalytics(filters?: AnalyticsFilters): UseAnalyticsReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'analytics') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  // B6 修复：解构 filters 为原始类型依赖（platform + dateRange.start/end）
  const platform = filters?.platform;
  const dateStart = filters?.dateRange?.start;
  const dateEnd = filters?.dateRange?.end;

  const analytics = useMemo(() => {
    void version;
    if (!mounted) return [];

    let result = getAnalyticsData();

    if (platform) {
      result = result.filter((r) => r.platform === platform);
    }

    if (dateStart && dateEnd) {
      result = result.filter((r) => r.date >= dateStart && r.date <= dateEnd);
    }

    result.sort((a, b) => a.date.localeCompare(b.date));
    return result;
  }, [platform, dateStart, dateEnd, version, mounted]);

  return { analytics, isLoading: !mounted, mutate };
}

interface AnalyticsSummary {
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalFollowers: number;
  totalPublishedCount: number;
  avgViews: number;
  avgLikes: number;
  avgComments: number;
  avgShares: number;
  recordCount: number;
}

interface UseAnalyticsSummaryReturn {
  summary: AnalyticsSummary;
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取分析数据汇总统计。
 */
export function useAnalyticsSummary(platform?: string): UseAnalyticsSummaryReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = () => mutate();
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  const summary = useMemo(() => {
    void version;
    if (!mounted) {
      return DEFAULT_SUMMARY;
    }
    return storeGetAnalyticsSummary(platform);
  }, [platform, version, mounted]);

  return { summary, isLoading: !mounted, mutate };
}
