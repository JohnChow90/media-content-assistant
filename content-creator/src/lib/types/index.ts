import type { TopicStatus, Priority } from '../constants/status';

/** 平台 API 参数字段定义 */
export interface PlatformApiField {
  /** 字段名（作为 key） */
  key: string;
  /** 显示名称 */
  label: string;
  /** 占位提示 */
  placeholder: string;
  /** 获取方法说明 */
  helpText: string;
  /** 是否为敏感信息（密码类型） */
  secret?: boolean;
  /** 是否为多行文本输入 */
  multiline?: boolean;
  /** 是否为必填项 */
  required?: boolean;
}

/** 平台配置 */
export interface Platform {
  code: string;
  name: string;
  color: string;
  icon: string;
  description: string;
  enabled: boolean;
  /** API 接入参数 */
  apiFields: PlatformApiField[];
  /** API 参数值（key-value 存储） */
  apiValues: Record<string, string>;
  /** 配置说明/注意事项 */
  notes?: string[];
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
  /** 当日发表文章篇数（公众号后台"发表篇数"列） */
  publishedCount?: number;
}

/** 单篇文章的运营统计数据
 *  来源：公众号后台"内容概况"报表（按文章明细）
 *  注意：同一篇文章会按"传播渠道"拆成多行，导入时已按标题聚合 */
export interface ArticleStat {
  /** 文章标题（作为唯一标识） */
  title: string;
  /** 发表日期（YYYY-MM-DD） */
  publishDate: string;
  /** 平台代码 */
  platform: string;
  /** 累计阅读量（所有渠道相加） */
  views: number;
  /** 累计分享量（如有） */
  shares: number;
  /** 累计收藏量（如有） */
  favorites: number;
  /** 累计点赞/在看（如有） */
  likes: number;
  /** 累计留言/评论（如有） */
  comments: number;
  /** 涉及的传播渠道数（去重后） */
  channelCount: number;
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
  /** 发送到大模型 API 的实际模型代码（如 glm-4.7-flash） */
  modelCode?: string;
  apiKey?: string;
  endpoint?: string;
  enabled: boolean;
  maxTokens: number;
  /** 温度参数，控制输出随机性（0-2），默认 0.7 */
  temperature?: number;
  /** Top-P 采样参数（0-1），默认 1 */
  topP?: number;
  /** 系统提示词（模型级别，优先于全局） */
  systemPrompt?: string;
}

/** AI 聊天消息 */
export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  model?: string;
  toolCalls?: Array<{
    id: string;
    name: string;
    args: Record<string, unknown>;
    arguments?: string;
    status: 'pending' | 'executing' | 'confirmed' | 'rejected' | 'done' | 'completed' | 'error' | 'requires_confirmation';
    requiresConfirmation?: boolean;
    result?: string;
  }>;
}

/** AI 设置 */
export interface AISettings {
  activeModelId: string;
  models: AIModel[];
  systemPrompt: string;
  /** 图片生成 API Key（Pro 升级版新增） */
  imageApiKey?: string;
  /** 图片生成 API 端点（默认 Agnes） */
  imageEndpoint?: string;
  /** 图片生成模型名（默认 agnes-image-2.1-flash） */
  imageModel?: string;
}
