import type { Platform } from '@/lib/types';
import { PLATFORMS } from '@/lib/constants/platforms';

const STORAGE_KEY = 'cc_platforms';

/** 从 localStorage 读取数据，服务端渲染时返回默认值 */
function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

/** 写入 localStorage */
function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 存储空间不足时静默失败
  }
}

/** 获取所有平台配置 */
export function getPlatforms(): Platform[] {
  return getFromStorage<Platform[]>(STORAGE_KEY, PLATFORMS);
}

/** 获取已启用的平台列表 */
export function getEnabledPlatforms(): Platform[] {
  return getPlatforms().filter((p) => p.enabled);
}

/** 更新指定平台的配置 */
export function updatePlatform(
  code: string,
  updates: Partial<Omit<Platform, 'code'>>
): Platform[] {
  const platforms = getPlatforms();
  const index = platforms.findIndex((p) => p.code === code);
  if (index === -1) return platforms;

  platforms[index] = { ...platforms[index], ...updates };
  setToStorage(STORAGE_KEY, platforms);
  return platforms;
}

/** 重置平台配置为默认值 */
export function resetPlatforms(): Platform[] {
  setToStorage(STORAGE_KEY, PLATFORMS);
  return [...PLATFORMS];
}
