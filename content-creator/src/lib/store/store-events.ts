const STORE_CHANGE_EVENT = 'cc:store-change';

/**
 * A7 修复：补全 StoreKey 类型联合
 * 之前缺失 6 个 store 的事件通道，导致：
 * - distributions 借用 'topics' 通道
 * - user-store 借用 'workflows' 通道
 * - analytics / article-stats / platforms / ai-settings 完全不派发事件
 */
export type StoreKey =
  | 'topics'
  | 'schedules'
  | 'hot-topics'
  | 'knowledge'
  | 'platform-rules'
  | 'chat-history'
  | 'drafts'
  | 'workflows'
  | 'distributions'
  | 'analytics'
  | 'article-stats'
  | 'platforms'
  | 'user-profile'
  | 'ai-settings';

function emitStoreChange(storeName: StoreKey): void {
  if (typeof window === 'undefined') return;
  // 异步派发，避免订阅者在其他组件渲染周期内同步 setState 导致
  // "Cannot update a component while rendering a different component" 报错。
  // queueMicrotask 在当前同步任务结束后立即执行，延迟可忽略。
  const detail = { store: storeName };
  queueMicrotask(() => {
    window.dispatchEvent(new CustomEvent(STORE_CHANGE_EVENT, { detail }));
  });
}

export { emitStoreChange };
