const STORE_CHANGE_EVENT = 'cc:store-change';

export type StoreKey = 'topics' | 'schedules' | 'hot-topics' | 'knowledge' | 'platform-rules' | 'chat-history' | 'drafts' | 'workflows';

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

function useStoreChangeListener(
  storeName: StoreKey,
  onChange: () => void,
): void {
  if (typeof window === 'undefined') return;

  const listener = (e: Event) => {
    const detail = (e as CustomEvent).detail;
    if (detail?.store === storeName) {
      onChange();
    }
  };

  window.addEventListener(STORE_CHANGE_EVENT, listener);
}

export { emitStoreChange, useStoreChangeListener };
