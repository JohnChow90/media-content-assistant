/**
 * 数据管理工具
 *
 * 提供 localStorage 数据的导出、导入、备份、清理功能
 */

import { parseImportFile } from '@/lib/utils/file-import';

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
  // 不纳入备份的内部状态 key（仅用于运行时标记）
  // cc_seeded, cc_seed_version, cc_chat_sessions_version, cc_notified_drafts, cc_local_user
} as const;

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
export async function importFromFile(file: File): Promise<{
  success: boolean;
  imported: Record<string, number>;
  errors: string[];
}> {
  const result = {
    success: true,
    imported: {} as Record<string, number>,
    errors: [] as string[],
  };

  try {
    const fileName = file.name.toLowerCase();

    // ── JSON: 全量备份导入（已有逻辑） ──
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
            localStorage.setItem(storageKey, JSON.stringify(value));
            const count = Array.isArray(value) ? value.length : 1;
            result.imported[key] = count;
          } catch (e) {
            result.errors.push(`导入 ${key} 失败: ${e instanceof Error ? e.message : '未知错误'}`);
          }
        }
      });
    } else {
      // ── 其他格式：通过 file-import 解析 ──
      const parsed = await parseImportFile(file);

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
        const { addAnalyticsData, clearAnalyticsData } = await import('./analytics');
        // 替换旧数据，用新导入的数据
        clearAnalyticsData();
        let count = 0;
        for (const record of parsed.analytics) {
          addAnalyticsData(record);
          count++;
        }
        result.imported['运营数据'] = count;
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

      // 触发所有相关 store 变更
      window.dispatchEvent(new CustomEvent('cc:store-change', { detail: { store: 'knowledge' } }));
      window.dispatchEvent(new CustomEvent('cc:store-change', { detail: { store: 'topics' } }));
      window.dispatchEvent(new CustomEvent('cc:store-change', { detail: { store: 'schedules' } }));
      window.dispatchEvent(new CustomEvent('cc:store-change', { detail: { store: 'analytics' } }));
    }

    if (result.errors.length > 0) {
      result.success = false;
    }

    // 触发存储变更事件
    window.dispatchEvent(new CustomEvent('cc:store-change', { detail: { store: '__import__' } }));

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
    localStorage.setItem(key, JSON.stringify(moduleData));
    
    const count = Array.isArray(moduleData) ? moduleData.length : 1;

    window.dispatchEvent(new CustomEvent('cc:store-change', { 
      detail: { store: moduleName.replace(/([A-Z])/g, '-$1').toLowerCase() } 
    }));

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
  window.dispatchEvent(new CustomEvent('cc:store-change', { 
    detail: { store: moduleName.replace(/([A-Z])/g, '-$1').toLowerCase() } 
  }));
}

/**
 * 清空所有数据
 */
export function clearAllData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key);
  });
  window.dispatchEvent(new CustomEvent('cc:store-change', { detail: { store: '__clear_all__' } }));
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
