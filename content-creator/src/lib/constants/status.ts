/** 选题状态 */
export enum TopicStatus {
  Idea = 'idea',
  Draft = 'draft',
  InProgress = 'in_progress',
  Review = 'review',
  Published = 'published',
}

export const TOPIC_STATUS_LABELS: Record<TopicStatus, string> = {
  [TopicStatus.Idea]: '灵感',
  [TopicStatus.Draft]: '草稿',
  [TopicStatus.InProgress]: '进行中',
  [TopicStatus.Review]: '审核中',
  [TopicStatus.Published]: '已发布',
};

/** 优先级 */
export enum Priority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Urgent = 'urgent',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  [Priority.Low]: '低',
  [Priority.Medium]: '中',
  [Priority.High]: '高',
  [Priority.Urgent]: '紧急',
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  [Priority.Low]: '#94A3B8',
  [Priority.Medium]: '#3B82F6',
  [Priority.High]: '#F59E0B',
  [Priority.Urgent]: '#EF4444',
};

/** 文章状态 */
export enum ArticleStatus {
  Draft = 'draft',
  Published = 'published',
  Archived = 'archived',
}

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  [ArticleStatus.Draft]: '草稿',
  [ArticleStatus.Published]: '已发布',
  [ArticleStatus.Archived]: '已归档',
};
