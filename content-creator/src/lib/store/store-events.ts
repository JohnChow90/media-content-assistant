const STORE_CHANGE_EVENT = 'cc:store-change';

export type StoreKey = 'topics' | 'schedules' | 'hot-topics' | 'knowledge' | 'platform-rules' | 'chat-history' | 'drafts' | 'workflows';

function emitStoreChange(storeName: StoreKey): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STORE_CHANGE_EVENT, { detail: { store: storeName } }));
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
