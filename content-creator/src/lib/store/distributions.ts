/**
 * 分发记录 Store
 *
 * 基于 localStorage 的数据持久化，遵循 topics store 的标准 CRUD 模式。
 * 存储每次分发的完整记录，包括原文和所有平台的适配结果。
 */

import type { DistributionResult } from '@/lib/distribution/types';
import { emitStoreChange } from '@/lib/store/store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

const STORAGE_KEY = 'cc_distributions';

/** 获取所有分发记录 */
export function getDistributions(): DistributionResult[] {
  return getFromStorage<DistributionResult[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取分发记录 */
export function getDistribution(id: string): DistributionResult | undefined {
  const items = getDistributions();
  return items.find((d) => d.id === id);
}

/** 保存（创建或更新）分发记录 */
export function saveDistribution(result: DistributionResult): DistributionResult {
  const items = getDistributions();
  const index = items.findIndex((d) => d.id === result.id);

  if (index >= 0) {
    items[index] = { ...result, updatedAt: new Date().toISOString() };
  } else {
    items.unshift({
      ...result,
      createdAt: result.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  setToStorage(STORAGE_KEY, items);
  emitStoreChange('distributions');
  return result;
}

/** 删除分发记录 */
export function deleteDistribution(id: string): DistributionResult[] {
  const items = getDistributions();
  const filtered = items.filter((d) => d.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  emitStoreChange('distributions');
  return filtered;
}

/** 清空所有分发记录 */
export function clearDistributions(): void {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('distributions');
}

/** 生成唯一 ID */
export function generateDistributionId(): string {
  return `dist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
