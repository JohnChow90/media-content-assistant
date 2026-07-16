/**
 * 多平台分发 - 类型定义（Pro 升级版扩展）
 *
 * 6 个渠道：微信公众号、小红书、知乎、视频号、抖音短视频、头条号
 * 公众号作为"源"，其他 5 个作为"分发目标"。
 *
 * 用户主渠道免费使用，其他渠道需要 Pro。
 */

import type { PlatformCode } from '@/lib/store/user-store';

/** 分发目标平台（不含公众号，公众号是源） */
export type PlatformType = Exclude<
  PlatformCode,
  'wechat'
>;

/** 单平台适配状态 */
export type PlatformStatus = 'pending' | 'generating' | 'done' | 'error';

/** 单平台适配结果 */
export interface PlatformContent {
  platform: PlatformType;
  platformLabel: string;
  content: string;
  status: PlatformStatus;
  error?: string;
  wordCount: number;
  /** 平台字数上限 */
  maxLength: number;
  /** 生成时使用的 prompt */
  prompt: string;
  /** 生成的封面图 URL（data URL 或 http URL） */
  coverImage?: string;
  /** 封面图生成状态 */
  coverStatus?: 'pending' | 'generating' | 'done' | 'error' | 'skipped';
  /** 违规词检查命中的词 */
  violationHits?: string[];
}

/** 单篇文章的全平台分发结果 */
export interface DistributionResult {
  id: string;
  sourceTitle: string;
  sourceContent: string;
  sourceDigest?: string;
  platforms: PlatformContent[];
  createdAt: string;
  updatedAt: string;
}

/** 平台配置 */
export interface DistributionPlatformConfig {
  /** 平台代码 */
  code: PlatformType;
  /** 显示名称 */
  label: string;
  /** 图标名（lucide-react） */
  icon: string;
  /** 风格描述 */
  styleGuide: string;
  /** 字数上限 */
  maxLength: number;
  /** 生成 prompt */
  systemPrompt: string;
  /** 是否支持封面图自动生成 */
  supportsCoverImage: boolean;
  /** 封面图尺寸（DALL-E 3 兼容） */
  coverImageSize?: '1024x1024' | '1792x1024' | '1024x1792';
}

// ─── 平台配置常量 ──────────────────────────────────────────────────────────

export const DISTRIBUTION_PLATFORMS: DistributionPlatformConfig[] = [
  {
    code: 'xiaohongshu',
    label: '小红书',
    icon: 'Megaphone',
    styleGuide: '种草风、emoji、话题标签、短段落',
    maxLength: 1000,
    supportsCoverImage: true,
    coverImageSize: '1024x1792', // 小红书竖版
    systemPrompt: `你是一个小红书内容创作专家。请将以下微信文章改写成小红书种草笔记。

要求：
1. 标题带 2-3 个 emoji，吸引眼球
2. 正文用短段落，每段不超过 3 行
3. 适当使用 emoji 表情增强表现力
4. 在文末添加 3-5 个相关话题标签（#xxx）
5. 提取文章核心卖点和亮点，用口语化、接地气的表达
6. 总字数不超过 1000 字
7. 结尾加引导互动的语句（如"姐妹们冲！"、"收藏起来"等）
8. 语气：亲切、真诚、有分享欲
9. 保留原文所有核心信息点，不丢失关键内容`,
  },
  {
    code: 'zhihu',
    label: '知乎',
    icon: 'MessageSquare',
    styleGuide: '深度长文、逻辑论证、专业感',
    maxLength: 5000,
    supportsCoverImage: false,
    systemPrompt: `你是一个知乎内容创作专家。请将以下微信文章改写成知乎回答或专栏风格。

要求：
1. 开头用引人思考的问题或观点引出主题
2. 正文注重逻辑结构和信息密度
3. 使用一级标题（##）和二级标题（###）组织层次
4. 数据、事实、案例要保留并突出
5. 语言风格：专业但不晦涩，理性但有温度
6. 适当使用引用、列表等排版元素提升可读性
7. 结尾总结核心观点或给出建议
8. 总字数不限，但不超过 5000 字
9. 保留原文所有核心信息点，不丢失关键内容`,
  },
  {
    code: 'shipinhao',
    label: '视频号',
    icon: 'Video',
    styleGuide: '口播脚本、画面提示、情绪递进',
    maxLength: 2000,
    supportsCoverImage: false,
    systemPrompt: `你是一个视频号口播脚本创作专家。请将以下微信文章改写成 2-3 分钟的视频口播脚本。

要求：
1. 用【开场】标注开场白（15-20秒，抓住注意力）
2. 用【正文】标注主体内容，每段标注画面提示（用方括号 []）
3. 用【结尾】标注结束语（引导点赞关注）
4. 语言口语化，适合朗读
5. 在关键情绪点标注情绪提示（如 <兴奋> <严肃> <感慨>）
6. 每句话不宜过长，便于口播
7. 建议控制在 2-3 分钟，约 400-600 字
8. 保留原文核心信息，用更通俗的方式表达
9. 总字数不超过 2000 字`,
  },
  {
    code: 'douyin',
    label: '抖音短视频',
    icon: 'Smartphone',
    styleGuide: '前3秒钩子、分镜描述、BGM建议',
    maxLength: 1500,
    supportsCoverImage: false,
    systemPrompt: `你是一个抖音短视频脚本创作专家。请将以下微信文章改写成 30-60 秒的短视频脚本。

要求：
1. 第一行必须是【前3秒钩子】— 用一句有冲击力的话抓住观众
2. 正文用分镜格式：
   【画面】画面内容描述
   【字幕】屏幕显示的文字（每句不超过 15 个字）
   【配音】配音内容
   【BGM】背景音乐风格建议
3. 【分镜 1】【分镜 2】【分镜 3】... 每段一个独立画面
4. 共 3-5 个分镜，总时长控制在 30-60 秒
5. 语言极度口语化，抖音风格
6. 结尾引导点赞关注和评论（如"你学会了吗？评论区告诉我"）
7. 保留原文最核心的 1-2 个信息点，不要贪多
8. 总字数不超过 1500 字`,
  },
  {
    code: 'toutiao',
    label: '头条号',
    icon: 'Newspaper',
    styleGuide: '信息流风格、标题吸引、3000-5000字',
    maxLength: 5000,
    supportsCoverImage: true,
    coverImageSize: '1792x1024', // 头条号横版
    systemPrompt: `你是一个头条号内容创作专家。请将以下微信文章改写成头条号风格的文章。

要求：
1. 标题要吸引点击，但不要标题党。控制在 20-30 字，突出信息增量或观点冲突
2. 开头 3 句话必须抓住读者，直接给出最有价值的信息或最冲突的观点
3. 正文用短段落，每段 2-4 行，适合手机阅读
4. 适当使用小标题分隔内容（用 ## 标记）
5. 语言风格：通俗、直接、有信息密度，避免学术化表达
6. 可以适当加粗关键句（用 ** 加粗）
7. 保留原文所有数据、案例、事实
8. 结尾给出明确观点或引发思考的问题
9. 总字数 3000-5000 字
10. 不要使用"首先、其次、最后"这种 AI 套话，用自然的过渡`,
  },
];

/** 根据平台代码获取配置 */
export function getPlatformConfig(
  code: PlatformType,
): DistributionPlatformConfig | undefined {
  return DISTRIBUTION_PLATFORMS.find((p) => p.code === code);
}
