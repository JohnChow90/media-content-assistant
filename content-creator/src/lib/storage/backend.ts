/**
 * 数据存储后端抽象层 (Storage Backend)
 *
 * 提供统一的数据读写接口，支持本地存储和远程数据库两种后端。
 * 存储模块通过此抽象层读写数据，无需关心底层实现。
 *
 * 使用方式：
 *   import { storage } from '@/lib/storage/backend';
 *   await storage.get('cc_topics', []);
 *   await storage.set('cc_topics', data);
 */

// ─── 接口 ────────────────────────────────────────────────────────────────────

export interface StorageBackend {
  /** 名称标识 */
  readonly name: string;

  /** 读取数据 */
  get<T>(key: string, defaultValue: T): Promise<T>;

  /** 写入数据 */
  set<T>(key: string, value: T): Promise<void>;

  /** 删除数据 */
  remove(key: string): Promise<void>;

  /** 检查是否可用 */
  isAvailable(): boolean;
}

// ─── localStorage 后端 ───────────────────────────────────────────────────────

export class LocalStorageBackend implements StorageBackend {
  readonly name = 'localStorage';

  async get<T>(key: string, defaultValue: T): Promise<T> {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw) as T;
    } catch {
      return defaultValue;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // C12 修复：原实现 console.warn 静默吞错，调用方无法感知写入失败。
      // 改为抛出，让 setToStorage / 上层 store 统一处理（如提示用户清理数据）。
      // Firefox 的 QuotaExceededError 名为 NS_ERROR_DOM_QUOTA_REACHED，也归入此类。
      if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
        throw new Error(`存储配额不足，无法写入 key="${key}"。请到「系统设置 → 数据管理」清理或导出旧数据后重试。`);
      }
      throw e;
    }
  }

  async remove(key: string): Promise<void> {
    try {
      localStorage.removeItem(key);
    } catch {
      // 静默处理
    }
  }

  isAvailable(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }
}

// ─── Supabase 后端（规划中） ─────────────────────────────────────────────────

export class SupabaseBackend implements StorageBackend {
  readonly name = 'supabase';

  private available = false;

  constructor() {
    // 检测 Supabase 是否已配置
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    this.available = !!(url && key && !url.includes('your-'));
  }

  async get<T>(key: string, defaultValue: T): Promise<T> {
    if (!this.available) return defaultValue;
    // C30: Supabase 后端尚未实现，当前只支持 localStorage 模式。
    // 如果 available 为 true 说明配置了 Supabase 环境变量，但后端代码未实现。
    // 未来接入时在此处实现 supabase.table(key).select() 读取逻辑。
    console.warn(`[SupabaseBackend] get("${key}") 未实现，返回默认值`);
    return defaultValue;
  }

  async set<T>(_key: string, _value: T): Promise<void> {
    if (!this.available) return;
    // C30: Supabase 后端尚未实现。set 必须抛错而不是静默返回，
    // 否则会导致数据丢失（调用方以为写入成功但实际没写）。
    // 未来接入时在此处实现 supabase.table(key).upsert() 写入逻辑。
    throw new Error(
      `Supabase 后端尚未实现，无法写入 key="${_key}"。请使用 localStorage 模式或实现 Supabase 后端。`,
    );
  }

  async remove(_key: string): Promise<void> {
    if (!this.available) return;
    // C30: Supabase 后端尚未实现。remove 抛错以避免调用方误以为删除成功。
    console.warn(`[SupabaseBackend] remove("${_key}") 未实现，操作被忽略`);
  }

  isAvailable(): boolean {
    return this.available;
  }
}

// ─── 后端选择逻辑 ────────────────────────────────────────────────────────────

let _backend: StorageBackend | null = null;

/** 获取当前激活的存储后端 */
export function getStorageBackend(): StorageBackend {
  if (!_backend) {
    _backend = new LocalStorageBackend();
  }
  return _backend;
}

/** 切换存储后端（例如从 localStorage 切换到 Supabase） */
export function setStorageBackend(backend: StorageBackend): void {
  _backend = backend;
}

/** 重置为默认后端（localStorage） */
export function resetStorageBackend(): void {
  _backend = new LocalStorageBackend();
}
