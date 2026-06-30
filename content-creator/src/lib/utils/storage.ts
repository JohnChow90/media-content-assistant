/**
 * localStorage 工具函数
 *
 * 所有 store 模块统一从这里导入 getFromStorage / setToStorage，
 * 避免代码重复。
 *
 * 使用方式：
 *   import { getFromStorage, setToStorage } from '@/lib/utils/storage';
 */

/**
 * 从 localStorage 读取并反序列化数据。
 * 当 key 不存在、JSON 解析失败或运行在服务端时返回 defaultValue。
 *
 * 注：使用 try-catch 而非 typeof window 检测以兼容
 * Node.js 测试环境（vitest setup 可在 globalThis 注入 localStorage）。
 */
export function getFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

/**
 * 将数据序列化后写入 localStorage。
 * 当存储空间不足或运行在服务端时静默失败。
 */
export function setToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      console.warn(`[storage] localStorage 配额不足，无法写入 key="${key}"`);
    }
    // 其他异常（包括 ReferenceError: localStorage is not defined）静默处理
  }
}
