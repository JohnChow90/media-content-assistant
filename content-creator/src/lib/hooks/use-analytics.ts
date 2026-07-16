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
    const handler = () => mutate();
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  const analytics = useMemo(() => {
    void version;
    if (!mounted) return [];

    let result = getAnalyticsData();

    if (filters?.platform) {
      result = result.filter((r) => r.platform === filters.platform);
    }

    if (filters?.dateRange) {
      const { start, end } = filters.dateRange;
      result = result.filter((r) => r.date >= start && r.date <= end);
    }

    result.sort((a, b) => a.date.localeCompare(b.date));
    return result;
  }, [filters, version, mounted]);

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
