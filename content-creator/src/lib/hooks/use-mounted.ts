'use client';

import { useSyncExternalStore } from 'react';

/**
 * 检测组件是否已挂载到客户端。
 * 用于解决 SSR hydration 不匹配问题。
 *
 * 使用 useSyncExternalStore 实现：
 * - SSR 阶段 getServerSnapshot 返回 false
 * - 客户端 hydration 后 getSnapshot 返回 true
 *
 * 返回值使用模块级常量，保证引用稳定，
 * 避免 React 警告 "result of getServerSnapshot should be cached"。
 */

const TRUE = () => true as const;
const FALSE = () => false as const;
const NOOP_SUBSCRIBE = () => () => {};

export function useMounted(): boolean {
  return useSyncExternalStore(NOOP_SUBSCRIBE, TRUE, FALSE);
}
