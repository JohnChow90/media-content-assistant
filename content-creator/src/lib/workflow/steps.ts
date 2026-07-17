/**
 * 工作流 7 个步骤的客户端实现（升级版新增）
 *
 * 设计原则：
 * - 工作流完全在客户端驱动，状态存 localStorage
 * - 每个 step 是独立函数，可单独调用、重试
 * - Step 2（生成内容）和 Step 4（去AI味）通过 SSE 流式接收
 * - 失败时抛出 Error，由 engine 捕获并标记步骤失败
 */

import type { DraftImage } from '@/lib/types/workflow';
import type { Topic, HotTopic } from '@/lib/types';
import { TopicStatus, Priority } from '@/lib/constants/status';
import {
  getHotTopicById,
} from '@/lib/store/hot-topics';
import {
  createTopic,
  updateTopic,
  getTopicById,
} from '@/lib/store/topics';
import {
  createDraft,
  updateDraft,
  updateDraftStatus,
} from '@/lib/store/drafts';
import {
  createSchedule,
} from '@/lib/store/schedules';
import {
  getTopicGenerationPrompt,
  getDeAIPrompt,
  getCoverImagePrompt,
  getXiaohongshuCoverPrompt,
  getToutiaoCoverPrompt,
} from '@/lib/ai/prompts';
import {
  preprocessDeAI,
} from '@/lib/ai/de-ai';
import {
  generateForArticle,
  generateImage,
} from '@/lib/services/image-generator';
import {
  getCurrentUser,
  type PlatformCode,
} from '@/lib/store/user-store';
import type { ImageSize } from '@/lib/types/workflow';
import { normalizeChatEndpoint } from '@/lib/ai/normalize';

// ─── AI 配置（从客户端 AI 设置传入） ─────────────────────────────

export interface AIConfig {
  apiKey: string;
  /** 文本模型 endpoint，OpenAI 兼容 */
  endpoint?: string;
  /** 文本模型名，如 deepseek-chat */
  model?: string;
  /** 图片生成 API Key（可与 apiKey 相同，如 OpenAI） */
  imageApiKey?: string;
  /** 图片生成 endpoint */
  imageEndpoint?: string;
  /** 图片生成模型名，如 dall-e-3 */
  imageModel?: string;
}

// ─── Step 1: 热点 → AI 生成选题 ──────────────────────────────────

export interface GenerateTopicResult {
  topicId: string;
  title: string;
  description: string;
}

/**
 * Step 1: 根据热点话题，调 AI 生成选题并保存到 topics store
 */
export async function stepGenerateTopic(
  hotTopicId: string,
  aiConfig: AIConfig,
): Promise<GenerateTopicResult> {
  const hotTopic = getHotTopicById(hotTopicId);
  if (!hotTopic) {
    throw new Error(`热点话题 ${hotTopicId} 不存在`);
  }

  // 调 AI 生成选题（非流式，一次性返回）
  const prompt = getTopicGenerationPrompt([hotTopic.title], '微信公众号', 1);
  const messages = [
    { role: 'system' as const, content: '你是一个选题策划师，根据热点生成有吸引力的选题。只输出选题标题和简短描述，用 Markdown 格式：# 标题\n描述' },
    { role: 'user' as const, content: prompt },
  ];

  const result = await callAIOnce(messages, aiConfig);
  const { title, description } = parseTopicFromAI(result);

  // 创建选题记录
  const topic = createTopic({
    title,
    description,
    status: TopicStatus.Idea,
    priority: Priority.Medium,
    platform: 'wechat',
    tags: hotTopic.tags,
    hotTopicId,
    content: '',
  });

  return { topicId: topic.id, title, description };
}

// ─── Step 2: 选题 → AI 流式生成文章内容 ─────────────────────────

/**
 * Step 2: 根据选题生成文章内容，SSE 流式输出
 *
 * @param topicId 选题 ID
 * @param aiConfig AI 配置
 * @param onChunk 每收到一段内容时的回调（用于实时显示）
 * @returns 完整文章内容
 */
export async function stepGenerateContent(
  topicId: string,
  aiConfig: AIConfig,
  onChunk: (chunk: string, fullText: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const topic = getTopicById(topicId);
  if (!topic) {
    throw new Error(`选题 ${topicId} 不存在`);
  }

  const prompt = `请根据以下选题，撰写一篇适合微信公众号发布的完整文章。

选题标题：${topic.title}
选题描述：${topic.description}

要求：
1. 文章长度 1500-2500 字
2. 用 Markdown 格式输出（包含标题、段落、加粗、列表等）
3. 开头要有吸引力，前 3 行能留住读者
4. 内容真实有料，不要空话套话
5. 结尾自然收束，不要强行升华
6. 不要输出"以下是文章"这种前后缀`;

  const messages = [
    { role: 'system' as const, content: '你是一位资深的内容创作者，擅长写有真人感的公众号文章。' },
    { role: 'user' as const, content: prompt },
  ];

  const fullText = await callAIStream(messages, aiConfig, onChunk, signal);

  // 保存到选题
  updateTopic(topicId, {
    content: fullText,
    status: TopicStatus.Draft,
  });

  return fullText;
}

// ─── Step 3: 根据选题+内容生成配图 ───────────────────────────────

export interface GenerateImagesResult {
  images: DraftImage[];
  coverImage?: string;
  errors: string[];
}

/**
 * 根据主渠道确定封面图的尺寸和 prompt
 *
 * 不同渠道对封面图的要求不同：
 * - 微信公众号：横版 16:9（最接近 2.35:1 超宽比例），编辑摄影风
 * - 小红书：竖版 3:4，生活感种草风
 * - 知乎：横版 16:9，知识感
 * - 视频号：横版 16:9
 * - 抖音：竖版 3:4（最接近 9:16）
 * - 头条号：横版 16:9，新闻资讯风
 */
function getPlatformCoverConfig(
  platform: PlatformCode,
  topic: string,
  contentDigest: string,
): { size: ImageSize; prompt: string } {
  const digest = contentDigest.slice(0, 200).replace(/\n+/g, ' ');

  switch (platform) {
    case 'xiaohongshu':
      return {
        size: 'portrait_4_3',
        prompt: getXiaohongshuCoverPrompt(topic, digest),
      };
    case 'toutiao':
      return {
        size: 'landscape_16_9',
        prompt: getToutiaoCoverPrompt(topic, digest),
      };
    case 'wechat':
      return {
        size: 'landscape_16_9',
        prompt: getCoverImagePrompt(topic, 'realistic'),
      };
    case 'zhihu':
      return {
        size: 'landscape_16_9',
        prompt: `A cover image for a Zhihu article about "${topic.slice(0, 60)}". Content vibe: ${digest}. Editorial illustration style, clean and professional, knowledge-oriented, blue and white color palette, wide 16:9 composition, no text, no watermark, no faces.`,
      };
    case 'shipinhao':
      return {
        size: 'landscape_16_9',
        prompt: `A cover image for a WeChat Video Channel post about "${topic.slice(0, 60)}". Content vibe: ${digest}. Modern editorial style, vibrant and engaging, wide 16:9 composition, no text, no watermark, no faces.`,
      };
    case 'douyin':
      return {
        size: 'portrait_4_3',
        prompt: `A vertical cover image for a Douyin (TikTok) short video about "${topic.slice(0, 60)}". Content vibe: ${digest}. Vertical composition 3:4, vibrant and eye-catching, trendy visual style, high contrast, suitable for mobile full-screen display, no text, no watermark, no faces.`,
      };
    default:
      return {
        size: 'landscape_4_3',
        prompt: getCoverImagePrompt(topic, 'realistic'),
      };
  }
}

/**
 * Step 3: 根据文章内容生成配图（封面 + 文中插图）
 *
 * 文中插图：根据内容规划生成 3 张（可配置），尺寸 landscape_4_3
 * 封面图：根据用户主渠道单独生成，尺寸和风格匹配该渠道要求
 */
export async function stepGenerateImages(
  topicId: string,
  aiConfig: AIConfig,
  targetCount: number = 3,
): Promise<GenerateImagesResult> {
  const topic = getTopicById(topicId);
  if (!topic) {
    throw new Error(`选题 ${topicId} 不存在`);
  }

  if (!topic.content) {
    throw new Error('文章内容为空，无法生成配图');
  }

  const imageApiKey = aiConfig.imageApiKey || aiConfig.apiKey;
  if (!imageApiKey) {
    throw new Error('缺少图片生成 API Key');
  }

  // 配图规划用文本模型（DeepSeek 等），图片生成用图片模型（Agnes 等）
  // 两个 key 必须分开传，否则会用 Agnes 的 key 去调 DeepSeek 端点导致 401
  const { images, errors } = await generateForArticle({
    topic: topic.title,
    content: topic.content,
    apiKey: imageApiKey,
    imageEndpoint: aiConfig.imageEndpoint,
    imageModel: aiConfig.imageModel,
    // 文本模型用主 apiKey（DeepSeek 等），不是图片 key
    textApiKey: aiConfig.apiKey,
    textEndpoint: aiConfig.endpoint,
    textModel: aiConfig.model,
    targetCount,
  });

  // 所有图片都生成失败时抛错，让 engine 走 skipped 分支
  // 避免「images 为空但 status 为 completed」的误导
  if (images.length === 0) {
    const reason = errors.length > 0 ? errors[0] : '未知原因';
    throw new Error(`配图生成失败: ${reason}`);
  }

  // 根据用户主渠道单独生成匹配尺寸的封面图
  // 失败不阻塞，回退到第一张正文配图
  let coverImage = images.find((i) => i.position === 0)?.url;
  const primaryPlatform = getCurrentUser()?.primaryPlatform;

  if (primaryPlatform) {
    try {
      const coverConfig = getPlatformCoverConfig(
        primaryPlatform,
        topic.title,
        topic.content,
      );
      const coverResult = await generateImage({
        prompt: coverConfig.prompt,
        size: coverConfig.size,
        apiKey: imageApiKey,
        endpoint: aiConfig.imageEndpoint,
        model: aiConfig.imageModel,
      });
      const coverUrl = coverResult.base64
        ? `data:image/png;base64,${coverResult.base64}`
        : coverResult.url || '';
      if (coverUrl) {
        coverImage = coverUrl;
      } else {
        errors.push('封面图生成返回为空，使用正文配图作为封面');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`渠道封面图生成失败: ${msg}（已回退到正文配图）`);
    }
  }

  return { images, coverImage, errors };
}

// ─── Step 4: 一键去AI味 ─────────────────────────────────────────

/**
 * Step 4: 把文章内容改写得更像真人写的，SSE 流式输出
 *
 * 流程：
 * 1. 读取 topic.content
 * 2. 规则预处理（preprocessDeAI）
 * 3. AI 重写（流式输出）
 * 4. 更新 topic.content
 */
export async function stepDeAI(
  topicId: string,
  aiConfig: AIConfig,
  onChunk: (chunk: string, fullText: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const topic = getTopicById(topicId);
  if (!topic) {
    throw new Error(`选题 ${topicId} 不存在`);
  }

  if (!topic.content) {
    throw new Error('文章内容为空，无法去AI味');
  }

  // 1. 规则预处理
  const preprocessed = preprocessDeAI(topic.content);

  // 2. AI 重写（流式）
  const prompt = getDeAIPrompt(preprocessed);
  const messages = [
    { role: 'system' as const, content: '你是一位资深的内容编辑，擅长把 AI 生成的文章改写得像真人写的。直接输出改写后的文章，不要任何解释。' },
    { role: 'user' as const, content: prompt },
  ];

  const fullText = await callAIStream(messages, aiConfig, onChunk, signal);

  // 3. 更新选题内容
  updateTopic(topicId, { content: fullText });

  return fullText;
}

// ─── Step 5: 保存到内部草稿箱 ────────────────────────────────────

export interface SaveDraftResult {
  draftId: string;
}

/**
 * Step 5: 从选题读取内容，创建草稿箱记录
 */
export async function stepSaveDraft(
  topicId: string,
  workflowRunId: string,
  images: DraftImage[] = [],
  coverImage?: string,
): Promise<SaveDraftResult> {
  const topic = getTopicById(topicId);
  if (!topic) {
    throw new Error(`选题 ${topicId} 不存在`);
  }

  // 计算字数
  const wordCount = topic.content
    .replace(/[#*`~>\-\[\]\(\)]/g, '')
    .replace(/\n+/g, ' ')
    .trim().length;

  const draft = await createDraft({
    title: topic.title,
    content: topic.content,
    coverImage,
    images,
    topicId,
    workflowRunId,
    status: 'draft',
    platform: 'wechat',
    summary: topic.description,
    tags: topic.tags,
    wordCount,
  });

  // 更新选题状态为"进行中"
  updateTopic(topicId, { status: TopicStatus.InProgress });

  return { draftId: draft.id };
}

// ─── Step 6: 创建排期 ───────────────────────────────────────────

export interface CreateScheduleResult {
  scheduleId: string;
}

/**
 * Step 6: 根据草稿创建发布排期
 */
export async function stepCreateSchedule(
  draftId: string,
  date: string,
  time: string,
  platform: string = 'wechat',
): Promise<CreateScheduleResult> {
  const schedule = createSchedule({
    topicId: draftId, // 用 draftId 作为关联（排期模型只有 topicId 字段）
    title: `草稿发布: ${draftId}`,
    platform,
    date,
    time,
    status: 'scheduled',
    notes: `由工作流自动创建，关联草稿 ${draftId}`,
  });

  // 把草稿状态从 draft → scheduled，这样到点提醒 hook 才能匹配到
  await updateDraftStatus(draftId, 'scheduled');

  return { scheduleId: schedule.id };
}

// ─── Step 7: 到点提醒 ───────────────────────────────────────────

/**
 * Step 7: 设置发布提醒
 *
 * 不自动发布，到排期时间用浏览器通知提醒用户。
 * 实际通知逻辑在 UI 层（草稿箱页面）实现，这里只返回排期信息。
 */
export function stepSetupPublishReminder(
  scheduleId: string,
): { scheduleId: string; message: string } {
  return {
    scheduleId,
    message: '排期已创建，到时间会通过浏览器通知提醒发布',
  };
}

// ─── AI 调用工具函数 ────────────────────────────────────────────
// normalizeChatEndpoint 已抽到 @/lib/ai/normalize，供 OpenAIProvider 和工作流共用

/**
 * 非流式调用 AI（一次性返回完整内容）
 */
async function callAIOnce(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  aiConfig: AIConfig,
): Promise<string> {
  if (!aiConfig.apiKey) {
    throw new Error('缺少 AI API Key，请到「系统设置 → AI 模型」配置');
  }

  const endpoint = normalizeChatEndpoint(aiConfig.endpoint);
  const model = aiConfig.model || 'deepseek-chat';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${aiConfig.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI 调用失败: HTTP ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

/**
 * 流式调用 AI（SSE），逐 chunk 回调
 */
async function callAIStream(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  aiConfig: AIConfig,
  onChunk: (chunk: string, fullText: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (!aiConfig.apiKey) {
    throw new Error('缺少 AI API Key，请到「系统设置 → AI 模型」配置');
  }

  const endpoint = normalizeChatEndpoint(aiConfig.endpoint);
  const model = aiConfig.model || 'deepseek-chat';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${aiConfig.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      temperature: 0.7,
    }),
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI 调用失败: HTTP ${response.status} - ${errorText}`);
  }

  if (!response.body) {
    throw new Error('AI 响应体为空');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data:')) continue;

      const data = trimmed.slice(5).trim();
      if (data === '[DONE]') {
        return fullText;
      }

      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) {
          fullText += content;
          onChunk(content, fullText);
        }
      } catch {
        // 忽略无法解析的行
      }
    }
  }

  return fullText;
}

// ─── 辅助函数 ───────────────────────────────────────────────────

/**
 * 从 AI 返回的文本中解析选题标题和描述
 *
 * 期望格式：
 * # 标题
 * 描述...
 */
function parseTopicFromAI(text: string): { title: string; description: string } {
  const lines = text.split('\n').filter((l) => l.trim());

  // 找第一个 # 开头的行作为标题
  const titleLine = lines.find((l) => l.startsWith('#'));
  const title = titleLine
    ? titleLine.replace(/^#+\s*/, '').trim()
    : lines[0]?.trim() || '未命名选题';

  // 其余行作为描述
  const descLines = lines.filter((l) => !l.startsWith('#'));
  const description = descLines.join(' ').trim() || title;

  return { title, description };
}

// ─── 导出辅助（供 UI 层使用） ──────────────────────────────────

export { getHotTopicById, getTopicById };
export type { Topic, HotTopic };
