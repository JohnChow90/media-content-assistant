'use client';

import { useSyncExternalStore } from 'react';

/**
 * 监听 CSS 媒体查询匹配状态。
 *
 * @param query - CSS 媒体查询字符串，例如 '(min-width: 768px)'
 * @returns 当前媒体查询是否匹配
 *
 * @example
 * ```tsx
 * const isDesktop = useMediaQuery('(min-width: 1024px)');
 * const isMobile = useMediaQuery('(max-width: 640px)');
 * ```
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') return () => {};
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', onStoreChange);
      return () => mediaQuery.removeEventListener('change', onStoreChange);
    },
    () => (typeof window === 'undefined' ? false : window.matchMedia(query).matches),
    () => false,
  );
}
