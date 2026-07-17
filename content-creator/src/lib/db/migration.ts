import { createClient } from '@/lib/supabase/client';
import type { Team, Topic, Schedule, HotTopic, KnowledgeArticle, PlatformRule, ViolationWord } from '@/lib/supabase/database.types';
import { getFromStorage } from '@/lib/utils/storage';
import { clearAllData } from '@/lib/store/data-manager';

const supabase = createClient();

interface LocalTopic {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  platform: string;
  tags: string[];
  hotTopicId?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  scheduledDate?: string;
}

interface LocalSchedule {
  id: string;
  topicId: string;
  title: string;
  platform: string;
  date: string;
  time: string;
  status: string;
  notes: string;
}

interface LocalHotTopic {
  id: string;
  title: string;
  summary: string;
  source: string;
  heat: number;
  category: string;
  platform: string;
  url: string;
  createdAt: string;
  tags: string[];
}

interface LocalKnowledgeArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface LocalPlatformRule {
  id: string;
  platform: string;
  title: string;
  content: string;
  category: string;
  updatedAt: string;
}

interface LocalViolationWord {
  id: string;
  word: string;
  level: 'forbidden' | 'caution' | 'warning';
  platform: string;
  description: string;
}

interface MigrationResult {
  success: boolean;
  migrated: {
    topics: number;
    schedules: number;
    hotTopics: number;
    knowledge: number;
    rules: number;
    violationWords: number;
  };
  errors: string[];
}

export async function migrateToDatabase(teamId: string): Promise<MigrationResult> {
  const result: MigrationResult = {
    success: true,
    migrated: {
      topics: 0,
      schedules: 0,
      hotTopics: 0,
      knowledge: 0,
      rules: 0,
      violationWords: 0,
    },
    errors: [],
  };

  try {
    const topics = getFromStorage<LocalTopic[]>('cc_topics', []);
    if (topics.length > 0) {
      const dbTopics = topics.map((t) => ({
        team_id: teamId,
        title: t.title,
        description: t.description || '',
        content: t.content || '',
        status: t.status as Topic['status'],
        priority: t.priority as Topic['priority'],
        platform: t.platform,
        tags: t.tags || [],
        hot_topic_id: t.hotTopicId || null,
        scheduled_date: t.scheduledDate || null,
        created_at: t.createdAt,
        updated_at: t.updatedAt,
      }));

      const { error } = await supabase.from('topics').insert(dbTopics);
      if (error) {
        result.errors.push(`选题迁移失败: ${error.message}`);
      } else {
        result.migrated.topics = topics.length;
      }
    }

    const schedules = getFromStorage<LocalSchedule[]>('cc_schedules', []);
    if (schedules.length > 0) {
      const dbSchedules = schedules.map((s) => ({
        team_id: teamId,
        topic_id: s.topicId || null,
        title: s.title,
        platform: s.platform,
        date: s.date,
        time: s.time,
        status: s.status as Schedule['status'],
        notes: s.notes || '',
      }));

      const { error } = await supabase.from('schedules').insert(dbSchedules);
      if (error) {
        result.errors.push(`排期迁移失败: ${error.message}`);
      } else {
        result.migrated.schedules = schedules.length;
      }
    }

    const hotTopics = getFromStorage<LocalHotTopic[]>('cc_hot_topics', []);
    if (hotTopics.length > 0) {
      const dbHotTopics = hotTopics.map((h) => ({
        team_id: teamId,
        title: h.title,
        summary: h.summary || '',
        source: h.source,
        platform: h.platform,
        heat: h.heat,
        category: h.category,
        url: h.url,
        tags: h.tags || [],
        fetched_at: h.createdAt,
      }));

      const { error } = await supabase.from('hot_topics').insert(dbHotTopics);
      if (error) {
        result.errors.push(`热点迁移失败: ${error.message}`);
      } else {
        result.migrated.hotTopics = hotTopics.length;
      }
    }

    const knowledge = getFromStorage<LocalKnowledgeArticle[]>('cc_knowledge', []);
    if (knowledge.length > 0) {
      const dbKnowledge = knowledge.map((k) => ({
        team_id: teamId,
        title: k.title,
        content: k.content,
        category: k.category || '未分类',
        tags: k.tags || [],
        created_at: k.createdAt,
        updated_at: k.updatedAt,
      }));

      const { error } = await supabase.from('knowledge_articles').insert(dbKnowledge);
      if (error) {
        result.errors.push(`知识库迁移失败: ${error.message}`);
      } else {
        result.migrated.knowledge = knowledge.length;
      }
    }

    const rules = getFromStorage<LocalPlatformRule[]>('cc_platform_rules', []);
    if (rules.length > 0) {
      const dbRules = rules.map((r) => ({
        team_id: teamId,
        platform: r.platform,
        title: r.title,
        content: r.content,
        category: r.category || '内容规范',
        updated_at: r.updatedAt,
      }));

      const { error } = await supabase.from('platform_rules').insert(dbRules);
      if (error) {
        result.errors.push(`规则迁移失败: ${error.message}`);
      } else {
        result.migrated.rules = rules.length;
      }
    }

    const violationWords = getFromStorage<LocalViolationWord[]>('cc_violation_words', []);
    if (violationWords.length > 0) {
      const dbWords = violationWords.map((v) => ({
        team_id: teamId,
        word: v.word,
        level: v.level,
        platform: v.platform,
        description: v.description,
      }));

      const { error } = await supabase.from('violation_words').insert(dbWords);
      if (error) {
        result.errors.push(`违规词迁移失败: ${error.message}`);
      } else {
        result.migrated.violationWords = violationWords.length;
      }
    }

    if (result.errors.length > 0) {
      result.success = false;
    }
  } catch (error) {
    result.success = false;
    result.errors.push(`迁移过程出错: ${error instanceof Error ? error.message : '未知错误'}`);
  }

  return result;
}

/**
 * D22 修复：hasLocalData 的 key 清单与 data-manager 的 STORAGE_KEYS 保持一致。
 * 原实现只检查 6 个老 key，漏掉了 cc_drafts/cc_workflows/cc_analytics 等，
 * 导致迁移向导判断"无本地数据"但实际还有草稿/工作流未迁移。
 */
export function hasLocalData(): boolean {
  // 与 data-manager.ts 的 STORAGE_KEYS 完全一致
  const keys = [
    'cc_topics',
    'cc_schedules',
    'cc_hot_topics',
    'cc_knowledge',
    'cc_platform_rules',
    'cc_violation_words',
    'cc_ai_settings',
    'cc_drafts',
    'cc_workflows',
    'cc_distributions',
    'cc_chat_sessions',
    'cc_user_profile',
    'cc_platforms',
    'cc_analytics',
    'cc_article_stats',
  ];
  return keys.some((key) => {
    const data = getFromStorage(key, []);
    return Array.isArray(data) && data.length > 0;
  });
}

/**
 * D21 修复：clearLocalData 改为调用 data-manager 的 clearAllData，
 * 保证 key 清单与 STORAGE_KEYS 一致，且同时清空 IndexedDB 图片和辅助 key。
 * 原实现只清 6 个老 key，残留草稿/工作流/分析数据等。
 */
export async function clearLocalData(): Promise<void> {
  await clearAllData();
}
