import type { AnalyticsData } from '@/lib/types';
import { emitStoreChange } from '@/lib/store/store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

const STORAGE_KEY = 'cc_analytics';

/** 获取所有分析数据 */
export function getAnalyticsData(): AnalyticsData[] {
  return getFromStorage<AnalyticsData[]>(STORAGE_KEY, []);
}

/** 添加分析数据记录 */
export function addAnalyticsData(data: Omit<AnalyticsData, 'date'> & { date?: string }): AnalyticsData {
  const records = getAnalyticsData();
  const newRecord: AnalyticsData = {
    ...data,
    date: data.date || new Date().toISOString().split('T')[0],
  };
  records.push(newRecord);
  setToStorage(STORAGE_KEY, records);
  emitStoreChange('analytics');
  return newRecord;
}

/** 按平台聚合分析数据 */
export function getAnalyticsByPlatform(platform?: string): AnalyticsData[] {
  const records = getAnalyticsData();
  if (!platform) return records;
  return records.filter((r) => r.platform === platform);
}

/** 清空所有分析数据 */
export function clearAnalyticsData(): void {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('analytics');
}

/** 获取汇总统计 */
export function getAnalyticsSummary(platform?: string) {
  const records = platform
    ? getAnalyticsData().filter((r) => r.platform === platform)
    : getAnalyticsData();

  const totalViews = records.reduce((sum, r) => sum + r.views, 0);
  const totalLikes = records.reduce((sum, r) => sum + r.likes, 0);
  const totalComments = records.reduce((sum, r) => sum + r.comments, 0);
  const totalShares = records.reduce((sum, r) => sum + r.shares, 0);
  const totalFollowers = records.reduce((sum, r) => sum + r.followers, 0);
  const totalPublishedCount = records.reduce((sum, r) => sum + (r.publishedCount || 0), 0);

  const avgViews = records.length > 0 ? Math.round(totalViews / records.length) : 0;
  const avgLikes = records.length > 0 ? Math.round(totalLikes / records.length) : 0;
  const avgComments = records.length > 0 ? Math.round(totalComments / records.length) : 0;
  const avgShares = records.length > 0 ? Math.round(totalShares / records.length) : 0;

  return {
    totalViews,
    totalLikes,
    totalComments,
    totalShares,
    totalFollowers,
    totalPublishedCount,
    avgViews,
    avgLikes,
    avgComments,
    avgShares,
    recordCount: records.length,
  };
}
