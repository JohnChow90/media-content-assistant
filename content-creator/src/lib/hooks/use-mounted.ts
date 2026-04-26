'use client';

import { useSyncExternalStore, useCallback } from 'react';

/**
 * 检测组件是否已挂载到客户端。
 * 用于解决 SSR hydration 不匹配问题。
 * 使用 useSyncExternalStore 避免 lint 错误。
 */
export function useMounted(): boolean {
  const subscribe = useCallback(() => () => {}, []);
  const getSnapshot = useCallback(() => true, []);
  const getServerSnapshot = useCallback(() => false, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
