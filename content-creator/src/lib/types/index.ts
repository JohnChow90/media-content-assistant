import type { TopicStatus, Priority } from '../constants/status';

/** 平台配置 */
export interface Platform {
  code: string;
  name: string;
  color: string;
  icon: string;
  description: string;
  enabled: boolean;
}

/** 热点话题 */
export interface HotTopic {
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

/** 选题 */
export interface Topic {
  id: string;
  title: string;
  description: string;
  status: TopicStatus;
  priority: Priority;
  platform: string;
  tags: string[];
  hotTopicId?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  scheduledDate?: string;
}

/** 排期 */
export interface Schedule {
  id: string;
  topicId: string;
  title: string;
  platform: string;
  date: string;
  time: string;
  status: string;
  notes: string;
}

/** 数据分析 */
export interface AnalyticsData {
  date: string;
  platform: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  followers: number;
}

/** 运营知识文章 */
export interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

/** 平台规则 */
export interface PlatformRule {
  id: string;
  platform: string;
  title: string;
  content: string;
  category: string;
  updatedAt: string;
}

/** 违规词 */
export interface ViolationWord {
  id: string;
  word: string;
  level: 'forbidden' | 'caution' | 'warning';
  platform: string;
  description: string;
}

/** AI 模型 */
export interface AIModel {
  id: string;
  name: string;
  provider: string;
  apiKey?: string;
  endpoint?: string;
  enabled: boolean;
  maxTokens: number;
}

/** AI 聊天消息 */
export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  model?: string;
}

/** AI 设置 */
export interface AISettings {
  activeModelId: string;
  models: AIModel[];
  systemPrompt: string;
}
