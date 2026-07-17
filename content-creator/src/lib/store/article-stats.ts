import type { ArticleStat } from '@/lib/types';
import { emitStoreChange } from '@/lib/store/store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

const STORAGE_KEY = 'cc_article_stats';

/** 获取所有文章明细统计 */
export function getArticleStats(): ArticleStat[] {
  return getFromStorage<ArticleStat[]>(STORAGE_KEY, []);
}

/** 添加单条文章统计（如已存在同标题文章则覆盖） */
export function addArticleStat(stat: ArticleStat): ArticleStat {
  const records = getArticleStats();
  const idx = records.findIndex((r) => r.title === stat.title);
  if (idx >= 0) {
    records[idx] = stat;
  } else {
    records.push(stat);
  }
  setToStorage(STORAGE_KEY, records);
  emitStoreChange('article-stats');
  return stat;
}

/** 批量替换所有文章统计（导入时使用） */
export function setArticleStats(stats: ArticleStat[]): void {
  setToStorage(STORAGE_KEY, stats);
  emitStoreChange('article-stats');
}

/** 按平台筛选 */
export function getArticleStatsByPlatform(platform?: string): ArticleStat[] {
  const records = getArticleStats();
  if (!platform) return records;
  return records.filter((r) => r.platform === platform);
}

/** 清空所有文章统计 */
export function clearArticleStats(): void {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('article-stats');
}

/** 获取汇总统计（总阅读量、总分享量等） */
export function getArticleStatsSummary(platform?: string) {
  const records = platform
    ? getArticleStats().filter((r) => r.platform === platform)
    : getArticleStats();

  const totalViews = records.reduce((sum, r) => sum + r.views, 0);
  const totalShares = records.reduce((sum, r) => sum + r.shares, 0);
  const totalFavorites = records.reduce((sum, r) => sum + r.favorites, 0);
  const totalLikes = records.reduce((sum, r) => sum + r.likes, 0);
  const totalComments = records.reduce((sum, r) => sum + r.comments, 0);

  return {
    totalViews,
    totalShares,
    totalFavorites,
    totalLikes,
    totalComments,
    articleCount: records.length,
  };
}
