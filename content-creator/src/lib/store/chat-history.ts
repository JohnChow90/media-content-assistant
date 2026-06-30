import type { AIChatMessage } from '@/lib/types';
import { emitStoreChange } from './store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

// ─── Constants ───────────────────────────────────────────────────────────────

const CHAT_HISTORY_KEY = 'cc_chat_sessions';
const CACHE_VERSION_KEY = 'cc_chat_sessions_version';

// ─── Cache (防止 useSyncExternalStore 无限循环) ─────────────────────────────

/**
 * 缓存最近一次 getSessions 的结果和对应版本号。
 * useSyncExternalStore 使用 Object.is 比较快照，若 getSessions 每次
 * 返回新的数组引用（因 sort() 产生新数组），将触发无限重渲染。
 * 通过版本号检测仅在数据实际变化时创建新数组。
 */
let _sessionsCache: ChatSession[] | null = null;
let _cacheVersion = -1;

function getCacheVersion(): number {
  try {
    return getFromStorage<number>(CACHE_VERSION_KEY, 0);
  } catch {
    return 0;
  }
}

function bumpCacheVersion(): void {
  const v = getCacheVersion() + 1;
  setToStorage(CACHE_VERSION_KEY, v);
}

function clearSessionsCache(): void {
  _sessionsCache = null;
  _cacheVersion = -1;
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ChatSession {
  id: string;
  title: string;
  messages: AIChatMessage[];
  model: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/** 获取所有历史对话列表（不含消息内容，仅元数据） */
export function getSessions(): ChatSession[] {
  const version = getCacheVersion();
  if (_sessionsCache && _cacheVersion === version) {
    return _sessionsCache;
  }

  const sessions = getFromStorage<ChatSession[]>(CHAT_HISTORY_KEY, []);
  _sessionsCache = [...sessions].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  _cacheVersion = version;
  return _sessionsCache;
}

/** 获取单次对话的完整内容 */
export function getSession(id: string): ChatSession | undefined {
  const sessions = getFromStorage<ChatSession[]>(CHAT_HISTORY_KEY, []);
  return sessions.find((s) => s.id === id);
}

/** 创建新的对话 session */
export function createSession(
  messages: AIChatMessage[],
  model: string
): ChatSession {
  const sessions = getFromStorage<ChatSession[]>(CHAT_HISTORY_KEY, []);
  const now = new Date().toISOString();
  const firstMsg = messages.find((m) => m.role === 'user');
  const title = firstMsg
    ? firstMsg.content.slice(0, 30) + (firstMsg.content.length > 30 ? '…' : '')
    : '新对话';

  const session: ChatSession = {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title,
    messages,
    model,
    createdAt: now,
    updatedAt: now,
    messageCount: messages.length,
  };

  sessions.unshift(session);
  setToStorage(CHAT_HISTORY_KEY, sessions);
  bumpCacheVersion();
  clearSessionsCache();
  emitStoreChange('chat-history');
  return session;
}

/** 保存（覆盖更新）整个对话 */
export function saveSession(session: ChatSession): ChatSession {
  const sessions = getFromStorage<ChatSession[]>(CHAT_HISTORY_KEY, []);
  const index = sessions.findIndex((s) => s.id === session.id);
  const now = new Date().toISOString();
  const updated = {
    ...session,
    updatedAt: now,
    messageCount: session.messages.length,
  };

  if (index >= 0) {
    sessions[index] = updated;
  } else {
    sessions.unshift(updated);
  }

  setToStorage(CHAT_HISTORY_KEY, sessions);
  bumpCacheVersion();
  clearSessionsCache();
  emitStoreChange('chat-history');
  return updated;
}

/** 删除单次对话 */
export function deleteSession(id: string): boolean {
  const sessions = getFromStorage<ChatSession[]>(CHAT_HISTORY_KEY, []);
  const filtered = sessions.filter((s) => s.id !== id);
  if (filtered.length === sessions.length) return false;
  setToStorage(CHAT_HISTORY_KEY, filtered);
  bumpCacheVersion();
  clearSessionsCache();
  emitStoreChange('chat-history');
  return true;
}

/** 清空所有对话记录 */
export function clearAllSessions(): void {
  setToStorage(CHAT_HISTORY_KEY, []);
  bumpCacheVersion();
  clearSessionsCache();
  emitStoreChange('chat-history');
}
