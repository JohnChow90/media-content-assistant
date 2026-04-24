'use client';

import { useState, useMemo, useCallback } from 'react';
import type { Platform } from '@/lib/types';
import {
  getPlatforms,
  getEnabledPlatforms,
} from '@/lib/store/platforms';

interface UsePlatformsReturn {
  platforms: Platform[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取所有平台配置。
 */
export function usePlatforms(): UsePlatformsReturn {
  const [version, setVersion] = useState(0);

  const platforms = useMemo(() => {
    void version;
    if (typeof window === 'undefined') return [];
    return getPlatforms();
  }, [version]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { platforms, isLoading: false, mutate };
}

interface UseEnabledPlatformsReturn {
  platforms: Platform[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取已启用的平台列表。
 */
export function useEnabledPlatforms(): UseEnabledPlatformsReturn {
  const [version, setVersion] = useState(0);

  const platforms = useMemo(() => {
    void version;
    if (typeof window === 'undefined') return [];
    return getEnabledPlatforms();
  }, [version]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { platforms, isLoading: false, mutate };
}
