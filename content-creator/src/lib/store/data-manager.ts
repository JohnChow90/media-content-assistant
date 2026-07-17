/**
 * 数据管理工具
 *
 * 提供 localStorage 数据的导出、导入、备份、清理功能
 */

import { parseImportFile, type ImportModule } from '@/lib/utils/file-import';
import type { AnalyticsData } from '@/lib/types';
import { setToStorage } from '@/lib/utils/storage';
import { emitStoreChange, type StoreKey } from '@/lib/store/store-events';

/**
 * B6 修复：补全所有 cc_* 存储 key
 * 原实现只有 7 个 key，漏了草稿/工作流/对话/账号/平台/分发等关键数据，
 * 导致导出备份不含这些数据，清空操作也不清理这些数据。
 */
const STORAGE_KEYS = {
  topics: 'cc_topics',
  schedules: 'cc_schedules',
  hotTopics: 'cc_hot_topics',
  knowledge: 'cc_knowledge',
  platformRules: 'cc_platform_rules',
  violationWords: 'cc_violation_words',
  aiSettings: 'cc_ai_settings',
  // B6 补全
  drafts: 'cc_drafts',               // 草稿（含图片引用，最重要）
  workflows: 'cc_workflows',          // 工作流运行记录
  distributions: 'cc_distributions',  // 多渠道分发记录
  chatSessions: 'cc_chat_sessions',   // AI 对话历史
  userProfile: 'cc_user_profile',     // 用户账号、Pro 状态
  platforms: 'cc_platforms',          // 平台配置
  analytics: 'cc_analytics',          // 数据分析
  articleStats: 'cc_article_stats',   // 文章明细统计（按文章标题聚合）
  // 不纳入备份的内部状态 key（仅用于运行时标记）
  // cc_seeded, cc_seed_version, cc_chat_sessions_version, cc_notified_drafts, cc_local_user
} as const;

/**
 * C11 修复：moduleName（camelCase）→ StoreKey（kebab-case）映射表
 * 原实现用正则 `moduleName.replace(/([A-Z])/g, '-$1').toLowerCase()` 转换，
 * 但 violationWords 没有对应的 StoreKey 联合类型，无法走 emitStoreChange。
 * 这里显式映射，未在 StoreKey 里的模块不派发事件。
 */
const MODULE_TO_STORE_KEY: Partial<Record<keyof typeof STORAGE_KEYS, StoreKey>> = {
  topics: 'topics',
  schedules: 'schedules',
  hotTopics: 'hot-topics',
  knowledge: 'knowledge',
  platformRules: 'platform-rules',
  aiSettings: 'ai-settings',
  drafts: 'drafts',
  workflows: 'workflows',
  distributions: 'distributions',
  chatSessions: 'chat-history',
  userProfile: 'user-profile',
  platforms: 'platforms',
  analytics: 'analytics',
  articleStats: 'article-stats',
};

/** 派发模块变更事件（在 StoreKey 里的走 emitStoreChange，否则跳过） */
function emitModuleChange(moduleName: keyof typeof STORAGE_KEYS): void {
  const storeKey = MODULE_TO_STORE_KEY[moduleName];
  if (storeKey) emitStoreChange(storeKey);
}

export interface StorageBackup {
  version: string;
  timestamp: string;
  appName: string;
  data: Record<string, unknown>;
}

export interface StorageInfo {
  key: string;
  label: string;
  size: number;
  sizeFormatted: string;
  itemCount: number;
}

function getItemSize(key: string): number {
  const item = localStorage.getItem(key);
  if (!item) return 0;
  return new Blob([item]).size;
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// ─── 导出数据 ──────────────────────────────────────────────────────

/**
 * 导出所有数据为 JSON 文件
 */
export function exportAllData(): void {
  const data: Record<string, unknown> = {};
  
  Object.entries(STORAGE_KEYS).forEach(([name, key]) => {
    try {
      const item = localStorage.getItem(key);
      if (item) {
        data[name] = JSON.parse(item);
      }
    } catch {
      // 忽略解析错误
    }
  });

  const backup: StorageBackup = {
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    appName: '内容创作助手',
    data,
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `内容创作助手_备份_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 导出单个模块数据
 */
export function exportModuleData(moduleName: keyof typeof STORAGE_KEYS): void {
  const key = STORAGE_KEYS[moduleName];
  const item = localStorage.getItem(key);
  
  if (!item) {
    throw new Error(`${moduleName} 模块没有数据`);
  }

  const backup: StorageBackup = {
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    appName: '内容创作助手',
    data: { [moduleName]: JSON.parse(item) },
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `内容创作助手_${moduleName}_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── 导入数据 ──────────────────────────────────────────────────────

/**
 * 从文件导入数据（合并模式）
 * 支持格式：.json（备份）、.csv、.md、.txt、.docx、.xlsx/.xls
 */
export async function importFromFile(file: File, targetModule?: ImportModule): Promise<{
  success: boolean;
  imported: Record<string, number>;
  errors: string[];
  /** 诊断信息：解析出的表头 */
  detectedHeaders?: string[];
  /** 诊断信息：识别原因 */
  detectedReason?: string;
  /** 诊断信息：最终识别的类型 */
  detectedType?: string;
}> {
  const result = {
    success: true,
    imported: {} as Record<string, number>,
    errors: [] as string[],
    detectedHeaders: undefined as string[] | undefined,
    detectedReason: undefined as string | undefined,
    detectedType: undefined as string | undefined,
  };

  try {
    const fileName = file.name.toLowerCase();

    // ── JSON: 全量备份导入（已有逻辑，忽略 targetModule） ──
    if (fileName.endsWith('.json')) {
      const text = await file.text();
      let parsed: unknown;

      try {
        parsed = JSON.parse(text);
      } catch {
        result.success = false;
        result.errors.push('JSON 文件格式错误');
        return result;
      }

      const backup = parsed as StorageBackup | Record<string, unknown>;
      const data = 'data' in backup ? (backup as StorageBackup).data : backup;

      Object.entries(data).forEach(([key, value]) => {
        if (!Array.isArray(value) && typeof value !== 'object') {
          return;
        }

        const storageKey = Object.values(STORAGE_KEYS).find((k) => k === key || k.endsWith(`_${key}`));

        if (storageKey && typeof value === 'object' && value !== null) {
          try {
            // B16: 统一用 setToStorage（配额不足会抛 QuotaExceededError）
            setToStorage(storageKey, value);
            const count = Array.isArray(value) ? value.length : 1;
            result.imported[key] = count;
          } catch (e) {
            result.errors.push(`导入 ${key} 失败: ${e instanceof Error ? e.message : '未知错误'}`);
          }
        }
      });
    } else {
      // ── 其他格式：通过 file-import 解析（用户必须选择目标模块） ──
      // B20: 调试日志用 NODE_ENV 包裹，生产构建不输出
      if (process.env.NODE_ENV !== 'production') {
        console.log('[import] 开始解析文件:', file.name, '目标模块:', targetModule, '大小:', file.size, '类型:', file.type);
      }
      if (!targetModule) {
        result.success = false;
        result.errors.push('请先选择导入到哪个模块');
        return result;
      }
      let parsed;
      try {
        parsed = await parseImportFile(file, targetModule);
        if (process.env.NODE_ENV !== 'production') {
          console.log('[import] 解析结果:', { type: parsed.type, ...Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, Array.isArray(v) ? `${v.length} 条` : v])) });
        }
      } catch (parseErr) {
        console.error('[import] parseImportFile 抛错:', parseErr);
        result.success = false;
        result.errors.push(parseErr instanceof Error ? parseErr.message : '解析失败');
        return result;
      }
      // 诊断：把表头和识别原因记到 result，UI 会显示
      result.detectedHeaders = parsed.detectedHeaders;
      result.detectedReason = parsed.detectedReason;
      result.detectedType = parsed.type;
      if (process.env.NODE_ENV !== 'production') {
        console.log('[import] 表头:', parsed.detectedHeaders);
        console.log('[import] 识别原因:', parsed.detectedReason);
      }

      if (parsed.type === 'knowledge' && parsed.articles) {
        const { addArticle } = await import('./knowledge');
        let count = 0;
        for (const article of parsed.articles) {
          addArticle(article);
          count++;
        }
        result.imported['知识文章'] = count;
      }

      if (parsed.type === 'topics' && parsed.topics) {
        const { createTopic } = await import('./topics');
        const statusModule = await import('@/lib/constants/status');
        let count = 0;
        for (const topic of parsed.topics) {
          createTopic({
            title: topic.title,
            description: topic.description,
            platform: topic.platform,
            priority: topic.priority === 'high' || topic.priority === 'urgent' ? statusModule.Priority.High
              : topic.priority === 'low' ? statusModule.Priority.Low
              : topic.priority === 'medium' ? statusModule.Priority.Medium
              : statusModule.Priority.Medium,
            status: statusModule.TopicStatus.Idea,
            tags: topic.tags,
            content: topic.content,
          });
          count++;
        }
        result.imported['选题规划'] = count;
      }

      if (parsed.type === 'analytics' && parsed.analytics) {
        const { getAnalyticsData, addAnalyticsData, clearAnalyticsData } = await import('./analytics');
        // 按日期 merge 模式：用户可能分多次上传不同维度的数据
        // （如先上传 tendency.xls 含阅读量/分享，再上传 user_analysis.xls 含净增粉丝）
        // 新数据按日期 merge 到现有数据上，相同日期的记录合并字段，
        // 新数据有值的字段覆盖旧数据同字段，新数据无值的字段保留旧数据值。
        const existing = getAnalyticsData();
        const dateMap = new Map<string, AnalyticsData>();
        for (const r of existing) {
          dateMap.set(r.date, { ...r });
        }
        let mergedCount = 0;
        for (const record of parsed.analytics) {
          const prev = dateMap.get(record.date);
          if (prev) {
            // merge：新数据非 0 字段覆盖旧数据，新数据 0 字段保留旧数据值
            // 这样"先传 tendency 再传 user_analysis"时，tendency 的 views/shares 不会被 user_analysis 的 0 值覆盖
            const merged: AnalyticsData = {
              date: record.date,
              platform: record.platform || prev.platform,
              views: record.views || prev.views,
              likes: record.likes || prev.likes,
              comments: record.comments || prev.comments,
              shares: record.shares || prev.shares,
              followers: record.followers || prev.followers,
              publishedCount: record.publishedCount || prev.publishedCount,
            };
            dateMap.set(record.date, merged);
          } else {
            dateMap.set(record.date, { ...record });
          }
          mergedCount++;
        }
        // 整体写回（先清空再追加）
        clearAnalyticsData();
        const sorted = Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
        for (const record of sorted) {
          addAnalyticsData(record);
        }
        result.imported['运营数据'] = mergedCount;
        if (process.env.NODE_ENV !== 'production') {
          console.log('[import] 已 merge 写入 cc_analytics: 本次合并', mergedCount, '条，总记录数', sorted.length, '条');
        }
      }

      // 文章明细统计（来自 tendency.xls 的内容概况区块）
      // 与 analytics 同步导入：解析 tendency.xls 时会附带返回 articleStats
      // 采用替换模式（每次上传 tendency.xls 都用最新的文章明细覆盖旧数据）
      if (parsed.type === 'analytics' && parsed.articleStats && parsed.articleStats.length > 0) {
        const { setArticleStats } = await import('./article-stats');
        setArticleStats(parsed.articleStats);
        result.imported['文章明细'] = parsed.articleStats.length;
        if (process.env.NODE_ENV !== 'production') {
          console.log('[import] 已写入 cc_article_stats:', parsed.articleStats.length, '篇');
        }
      }

      if (parsed.type === 'schedules' && parsed.schedules) {
        const { createSchedule } = await import('./schedules');
        let count = 0;
        for (const schedule of parsed.schedules) {
          createSchedule({
            title: schedule.title,
            platform: schedule.platform,
            date: schedule.date,
            time: schedule.time || '09:00',
            notes: schedule.notes || '',
            topicId: '',
            status: 'pending',
          });
          count++;
        }
        result.imported['排期日历'] = count;
      }

      // C11 修复：原实现手工 dispatchEvent，绕过 store 自己的派发逻辑。
      // 改为调用各 store 的 emitStoreChange（异步派发、避免同步 setState 报错）。
      // 这里只在 bulk import 后补一次派发，确保 UI 能感知批量写入。
      emitStoreChange('knowledge');
      emitStoreChange('topics');
      emitStoreChange('schedules');
      emitStoreChange('analytics');
    }

    if (result.errors.length > 0) {
      result.success = false;
    }

    // C11：__import__ 是个聚合标记事件，不再派发（订阅方应监听具体 store 名）

  } catch (e) {
    result.success = false;
    result.errors.push(e instanceof Error ? e.message : '导入失败');
  }

  return result;
}

/**
 * 导入单个模块数据
 */
export async function importModuleData(file: File, moduleName: keyof typeof STORAGE_KEYS): Promise<{
  success: boolean;
  imported: number;
  error?: string;
}> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    
    const backup = parsed as StorageBackup | unknown[];
    const data = Array.isArray(parsed) 
      ? { [moduleName]: parsed } 
      : 'data' in (parsed as object)
        ? ((parsed as StorageBackup).data as Record<string, unknown>)
        : (parsed as Record<string, unknown>);

    const moduleData = data[moduleName] ?? data;

    if (!moduleData) {
      return { success: false, imported: 0, error: `文件中未找到 ${moduleName} 数据` };
    }

    const key = STORAGE_KEYS[moduleName];
    // B16: 统一用 setToStorage（配额不足会抛 QuotaExceededError，被外层 catch 捕获）
    setToStorage(key, moduleData);
    
    const count = Array.isArray(moduleData) ? moduleData.length : 1;

    // C11 修复：原实现手工 dispatchEvent + 正则转 store 名，绕过 emitStoreChange。
    // 改为通过映射表派发（未在 StoreKey 里的模块不派发，但 setToStorage 已写入）。
    emitModuleChange(moduleName);

    return { success: true, imported: count };
  } catch (e) {
    return { 
      success: false, 
      imported: 0, 
      error: e instanceof Error ? e.message : '导入失败' 
    };
  }
}

// ─── 存储信息 ──────────────────────────────────────────────────────

/**
 * 获取所有存储信息
 */
export function getStorageInfo(): StorageInfo[] {
  const info: StorageInfo[] = [];
  const labels: Record<string, string> = {
    cc_topics: '选题规划',
    cc_schedules: '排期日历',
    cc_hot_topics: '热点话题',
    cc_knowledge: '运营宝典',
    cc_platform_rules: '平台规则',
    cc_violation_words: '违规词库',
    cc_ai_settings: 'AI 设置',
    // B6 补全
    cc_drafts: '草稿箱',
    cc_workflows: '工作流记录',
    cc_distributions: '分发记录',
    cc_chat_sessions: 'AI 对话',
    cc_user_profile: '用户账号',
    cc_platforms: '平台配置',
    cc_analytics: '数据分析',
    // B18：补 cc_article_stats label
    cc_article_stats: '文章明细统计',
  };

  Object.values(STORAGE_KEYS).forEach((key) => {
    const size = getItemSize(key);
    let itemCount = 0;

    try {
      const item = localStorage.getItem(key);
      if (item) {
        const parsed = JSON.parse(item);
        itemCount = Array.isArray(parsed) ? parsed.length : 1;
      }
    } catch {
      // 忽略
    }

    info.push({
      key,
      label: labels[key] || key,
      size,
      sizeFormatted: formatSize(size),
      itemCount,
    });
  });

  return info.sort((a, b) => b.size - a.size);
}

/**
 * 获取总存储使用量
 */
export function getTotalStorageUsage(): {
  used: number;
  usedFormatted: string;
  available: number;
  availableFormatted: string;
  percentage: number;
} {
  let totalUsed = 0;
  
  Object.values(STORAGE_KEYS).forEach((key) => {
    totalUsed += getItemSize(key);
  });

  // localStorage 通常限制为 5-10MB，取保守值 5MB
  const available = 5 * 1024 * 1024 - totalUsed;
  const percentage = (totalUsed / (5 * 1024 * 1024)) * 100;

  return {
    used: totalUsed,
    usedFormatted: formatSize(totalUsed),
    available,
    availableFormatted: formatSize(available),
    percentage: Math.min(100, Math.round(percentage)),
  };
}

// ─── 数据清理 ──────────────────────────────────────────────────────

/**
 * 清空指定模块数据
 */
export function clearModuleData(moduleName: keyof typeof STORAGE_KEYS): void {
  const key = STORAGE_KEYS[moduleName];
  localStorage.removeItem(key);
  // C11 修复：用映射表派发，替代手工 dispatchEvent + 正则
  emitModuleChange(moduleName);
}

/**
 * 清空所有数据
 *
 * D20 修复：
 * - 清空 STORAGE_KEYS 中的所有业务数据
 * - 清空非 STORAGE_KEYS 的辅助 key（cc_seeded/cc_seed_version/cc_chat_sessions_version/cc_notified_drafts/cc_local_user）
 * - 清空 IndexedDB 中的图片（避免孤儿图片残留）
 */
export async function clearAllData(): Promise<void> {
  // 1. 清空所有业务数据
  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key);
  });

  // 2. D20: 清空辅助 key（这些 key 不在 STORAGE_KEYS 中，但属于应用状态）
  const AUXILIARY_KEYS = [
    'cc_seeded',
    'cc_seed_version',
    'cc_chat_sessions_version',
    'cc_notified_drafts',
    'cc_local_user',
  ];
  AUXILIARY_KEYS.forEach((key) => localStorage.removeItem(key));

  // 3. D20: 清空 IndexedDB 中的图片
  const { clearAllImages } = await import('@/lib/utils/image-storage');
  await clearAllImages();

  // C11 修复：派发所有在 StoreKey 里的 store 事件，确保所有订阅方刷新
  Object.keys(STORAGE_KEYS).forEach((moduleName) => {
    emitModuleChange(moduleName as keyof typeof STORAGE_KEYS);
  });
}

/**
 * 清理过期或无效数据
 */
export function cleanupInvalidData(): {
  removed: number;
  freedBytes: number;
} {
  let removed = 0;
  let freedBytes = 0;

  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      const item = localStorage.getItem(key);
      if (!item) return;

      const parsed = JSON.parse(item);
      
      // 检查是否为有效数组或对象
      const isValid = (
        (Array.isArray(parsed) && parsed.length > 0) ||
        (typeof parsed === 'object' && parsed !== null && Object.keys(parsed).length > 0)
      );

      if (!isValid) {
        const size = getItemSize(key);
        localStorage.removeItem(key);
        removed++;
        freedBytes += size;
      }
    } catch {
      // 无效 JSON，删除
      const size = getItemSize(key);
      localStorage.removeItem(key);
      removed++;
      freedBytes += size;
    }
  });

  return { removed, freedBytes };
}
