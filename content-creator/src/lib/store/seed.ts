import type {
  HotTopic,
  Topic,
  Schedule,
  AnalyticsData,
  KnowledgeArticle,
  PlatformRule,
  ViolationWord,
} from '@/lib/types';

import { addHotTopic, clearHotTopics } from './hot-topics';
import { createTopic, clearTopics } from './topics';
import { createSchedule, clearSchedules } from './schedules';
import { addAnalyticsData, clearAnalyticsData } from './analytics';
import { addArticle, clearArticles } from './knowledge';
import { addRule, addViolationWord, clearRules, clearViolationWords } from './platform-rules';

// ─── localStorage helpers ────────────────────────────────────────────────────

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Seed guard ──────────────────────────────────────────────────────────────

const SEEDED_KEY = 'cc_seeded';
const SEED_VERSION_KEY = 'cc_seed_version';
const CURRENT_SEED_VERSION = 4; // Bumped to clear old mock data from localStorage

/** 检查是否已经初始化过种子数据 */
export function isSeeded(): boolean {
  const seeded = getFromStorage<boolean>(SEEDED_KEY, false);
  const version = getFromStorage<number>(SEED_VERSION_KEY, 0);
  return seeded && version >= CURRENT_SEED_VERSION;
}

// ─── Seed data factories ─────────────────────────────────────────────────────
// All seed data functions return EMPTY arrays. No mock/demo data.
// Data comes from real API sources only.

function createHotTopics(): Omit<HotTopic, 'id' | 'createdAt'>[] {
  return [];
}

function createTopics(): Omit<Topic, 'id' | 'createdAt' | 'updatedAt'>[] {
  return [];
}

function createSchedules(): Omit<Schedule, 'id'>[] {
  return [];
}

function createAnalyticsData(): Omit<AnalyticsData, 'date'>[] {
  return [];
}

function createKnowledgeArticles(): Omit<KnowledgeArticle, 'id' | 'createdAt' | 'updatedAt'>[] {
  return [];
}

function createPlatformRules(): Omit<PlatformRule, 'id' | 'updatedAt'>[] {
  return [];
}

function createViolationWords(): Omit<ViolationWord, 'id'>[] {
  return [];
}

// ─── Main seed function ──────────────────────────────────────────────────────

/** 初始化种子数据（仅在首次运行或版本升级时执行） */
export function seedData(): void {
  const version = getFromStorage<number>(SEED_VERSION_KEY, 0);

  // 版本升级时：先清除旧数据，再初始化空数据
  if (version < CURRENT_SEED_VERSION) {
    clearHotTopics();
    clearTopics();
    clearSchedules();
    clearAnalyticsData();
    clearArticles();
    clearRules();
    clearViolationWords();
  }

  if (isSeeded()) return;

  // 1. 热点话题
  const hotTopics = createHotTopics();
  for (const topic of hotTopics) {
    addHotTopic(topic);
  }

  // 2. 选题
  const topics = createTopics();
  const topicIds: string[] = [];
  for (const topic of topics) {
    const created = createTopic(topic);
    topicIds.push(created.id);
  }

  // 3. 排期
  const schedules = createSchedules();
  for (const schedule of schedules) {
    createSchedule(schedule);
  }

  // 4. 数据分析（30 天）
  const analyticsRecords = createAnalyticsData();
  for (const record of analyticsRecords) {
    addAnalyticsData(record);
  }

  // 5. 知识文章
  const articles = createKnowledgeArticles();
  for (const article of articles) {
    addArticle(article);
  }

  // 6. 平台规则
  const rules = createPlatformRules();
  for (const rule of rules) {
    addRule(rule);
  }

  // 7. 违规词
  const violationWords = createViolationWords();
  for (const word of violationWords) {
    addViolationWord(word);
  }

  // 标记已初始化
  setToStorage(SEEDED_KEY, true);
  setToStorage(SEED_VERSION_KEY, CURRENT_SEED_VERSION);
}
