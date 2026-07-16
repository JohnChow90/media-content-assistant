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
 *
 * B1 修复：配额不足时抛错而非静默失败，让上层能感知并向用户提示。
 * 常见触发场景：草稿含大量 base64 图片撑爆 localStorage（已通过 IndexedDB 迁移缓解）。
 * 其他异常（服务端无 localStorage、隐私模式）仍静默处理。
 *
 * @throws {QuotaExceededError} 配额不足时抛出，调用方应 try-catch 并提示用户
 */
export function setToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      // 配额不足：抛错让上层处理（如提示用户清理旧草稿）
      throw e;
    }
    // 其他异常（包括 ReferenceError: localStorage is not defined）静默处理
  }
}
