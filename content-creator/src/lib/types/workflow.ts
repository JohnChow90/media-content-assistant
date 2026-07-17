/**
 * 工作流升级版类型定义
 *
 * 所有升级版新增的类型放在这里，不修改现有的 types/index.ts
 */

// ─── 草稿箱 ─────────────────────────────────────────────────────

/** 草稿中的配图 */
export interface DraftImage {
  id: string;
  /** base64 或 blob URL */
  url: string;
  /** 生成时用的提示词 */
  prompt: string;
  /** 在文中的位置（段落索引） */
  position: number;
}

/** 草稿状态 */
export type DraftStatus = 'draft' | 'scheduled' | 'published';

/** 内部草稿 */
export interface Draft {
  id: string;
  title: string;
  /** Markdown 格式内容 */
  content: string;
  /** 封面图 URL */
  coverImage?: string;
  /** 文中配图 */
  images: DraftImage[];
  /** 关联选题 ID */
  topicId?: string;
  /** 关联工作流 ID */
  workflowRunId?: string;
  status: DraftStatus;
  /** 目标平台 */
  platform: string;
  /** 摘要 */
  summary?: string;
  tags: string[];
  wordCount: number;
  /** 微信草稿 media_id（同步后才有） */
  wechatMediaId?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

// ─── 工作流 ─────────────────────────────────────────────────────

/** 工作流步骤类型 */
export type WorkflowStepType =
  | 'generate_topic'
  | 'generate_content'
  | 'generate_images'
  | 'de_ai'
  | 'save_draft'
  | 'create_schedule'
  | 'notify_publish';

/** 工作流步骤状态 */
// B15：新增 'cancelled'，用于 cancelWorkflow 时把 running 步骤置为终态
export type WorkflowStepStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'skipped'
  | 'cancelled';

/** 工作流步骤执行记录 */
export interface WorkflowStep {
  type: WorkflowStepType;
  status: WorkflowStepStatus;
  startedAt?: string;
  completedAt?: string;
  /** 步骤产出（topicId / content / images 等） */
  result?: unknown;
  error?: string;
}

/** 工作流运行状态 */
export type WorkflowRunStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

/** 工作流运行记录 */
export interface WorkflowRun {
  id: string;
  status: WorkflowRunStatus;
  currentStep: WorkflowStepType;
  /** 起始热点 ID */
  hotTopicId?: string;
  /** 生成的选题 ID */
  topicId?: string;
  /** 生成的草稿 ID */
  draftId?: string;
  /** 创建的排期 ID */
  scheduleId?: string;
  steps: WorkflowStep[];
  /** 是否生图 */
  enableImages: boolean;
  /** 是否去AI味 */
  enableDeAI: boolean;
  /** 排期日期 */
  scheduleDate?: string;
  /** 排期时间 */
  scheduleTime?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── 生图 ───────────────────────────────────────────────────────

/** 图片尺寸选项 */
export type ImageSize = 'square' | 'landscape_4_3' | 'landscape_16_9' | 'portrait_4_3';

/** 图片风格选项 */
export type ImageStyle = 'realistic' | 'illustration' | 'minimal';

/** 生图请求参数 */
export interface ImageGenerateOptions {
  prompt: string;
  size?: ImageSize;
  style?: ImageStyle;
}

/** 文章配图计划 */
export interface ImagePlan {
  prompt: string;
  position: number;
  isCover: boolean;
}
