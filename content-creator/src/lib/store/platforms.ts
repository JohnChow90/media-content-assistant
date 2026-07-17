import type { Platform } from '@/lib/types';
import { PLATFORMS } from '@/lib/constants/platforms';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';
import { emitStoreChange } from '@/lib/store/store-events';

const STORAGE_KEY = 'cc_platforms';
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
  // C9 修复：派发 platforms 通道事件，订阅方（如 platform-config）可自动刷新
  emitStoreChange('platforms');
  return platforms;
}

/** 重置平台配置为默认值 */
export function resetPlatforms(): Platform[] {
  setToStorage(STORAGE_KEY, PLATFORMS);
  // C9 修复：重置也派发事件
  emitStoreChange('platforms');
  return [...PLATFORMS];
}
