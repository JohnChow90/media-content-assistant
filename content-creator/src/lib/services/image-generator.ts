/**
 * 图片生成服务（升级版新增）
 *
 * 封装图片生成相关能力，支持：
 * - 单张图片生成（DALL-E 3 优先）
 * - 文章配图规划（调 AI 分析需要几张图）
 * - 批量生成文章配图（封面 + 文中插图）
 *
 * 服务端使用，由 API 路由调用。
 */

import type {
  ImageGenerateOptions,
  ImagePlan,
  ImageSize,
  ImageStyle,
} from '@/lib/types/workflow';
import type { DraftImage } from '@/lib/types/workflow';
import {
  getCoverImagePrompt,
  getImageGenerationPrompt,
  getImagePlanPrompt,
} from '@/lib/ai/prompts';

// ─── 常量 ───────────────────────────────────────────────────────

const OPENAI_IMAGE_ENDPOINT = 'https://api.openai.com/v1/images/generations';

/** 实际传给 DALL-E 3 的合法 size（DALL-E 3 只支持三种） */
function toDallESize(size: ImageSize): '1024x1024' | '1792x1024' | '1024x1792' {
  switch (size) {
    case 'landscape_4_3':
    case 'landscape_16_9':
      return '1792x1024';
    case 'portrait_4_3':
      return '1024x1792';
    default:
      return '1024x1024';
  }
}

// ─── 类型 ───────────────────────────────────────────────────────

export interface GenerateImageParams {
  prompt: string;
  size?: ImageSize;
  style?: ImageStyle;
  apiKey: string;
  /** OpenAI 兼容的图片生成端点，默认 OpenAI 官方 */
  endpoint?: string;
  /** 模型名，默认 dall-e-3 */
  model?: string;
}

export interface GenerateImageResult {
  /** base64 图片数据（不含 data:image 前缀） */
  base64?: string;
  /** 图片 URL（如果 API 返回 URL） */
  url?: string;
  /** 修订后的提示词（DALL-E 3 会返回 revised_prompt） */
  revisedPrompt?: string;
}

export interface AnalyzePlanParams {
  topic: string;
  content: string;
  targetCount?: number;
  apiKey: string;
  endpoint?: string;
  /** 文本模型名（用于分析文章），默认 deepseek-chat */
  model?: string;
}

export interface GenerateForArticleParams {
  topic: string;
  content: string;
  apiKey: string;
  imageEndpoint?: string;
  imageModel?: string;
  textEndpoint?: string;
  textModel?: string;
  targetCount?: number;
  style?: ImageStyle;
}

// ─── 服务实现 ───────────────────────────────────────────────────

/**
 * 生成单张图片
 *
 * 调用 OpenAI 兼容的图片生成 API（默认 DALL-E 3）。
 * 失败时抛出 Error，由调用方处理。
 */
export async function generateImage(
  params: GenerateImageParams,
): Promise<GenerateImageResult> {
  const {
    prompt,
    size = 'landscape_4_3',
    apiKey,
    endpoint = OPENAI_IMAGE_ENDPOINT,
    model = 'dall-e-3',
  } = params;

  if (!apiKey) {
    throw new Error('缺少图片生成 API Key');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      prompt,
      n: 1,
      size: toDallESize(size),
      response_format: 'b64_json',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `图片生成失败: HTTP ${response.status} ${response.statusText} - ${errorText}`,
    );
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(`图片生成失败: ${data.error.message || JSON.stringify(data.error)}`);
  }

  const item = data.data?.[0];
  if (!item) {
    throw new Error('图片生成失败: 返回数据为空');
  }

  return {
    base64: item.b64_json,
    url: item.url,
    revisedPrompt: item.revised_prompt,
  };
}

/**
 * 分析文章内容，规划配图位置和提示词
 *
 * 调用文本模型，让 AI 根据文章内容生成 ImagePlan[]。
 * 返回的 plan 中包含每张图的英文提示词、位置、是否封面。
 */
export async function analyzeContentForImages(
  params: AnalyzePlanParams,
): Promise<ImagePlan[]> {
  const {
    topic,
    content,
    targetCount = 3,
    apiKey,
    endpoint,
    model = 'deepseek-chat',
  } = params;

  if (!apiKey) {
    throw new Error('缺少文本模型 API Key');
  }

  const planPrompt = getImagePlanPrompt(topic, content, targetCount);

  // 使用 OpenAI 兼容的 chat completions 接口
  // endpoint 可能是 'https://api.deepseek.com/v1' 或 '.../v1/chat/completions'
  const baseEndpoint =
    endpoint?.trim().replace(/\/+$/, '') || 'https://api.deepseek.com/v1';
  const chatEndpoint = baseEndpoint.endsWith('/chat/completions')
    ? baseEndpoint
    : `${baseEndpoint}/chat/completions`;

  const response = await fetch(chatEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content:
            '你是一个文章配图规划师，只输出 JSON 数组，不要有任何其他文字。',
        },
        { role: 'user', content: planPrompt },
      ],
      stream: false,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `配图规划失败: HTTP ${response.status} ${response.statusText} - ${errorText}`,
    );
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content || '';

  // 从返回文本中提取 JSON 数组（兼容 AI 偶尔包裹 ```json ... ``` 的情况）
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('配图规划失败: AI 返回内容无法解析为 JSON 数组');
  }

  let plans: ImagePlan[];
  try {
    plans = JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error('配图规划失败: JSON 解析失败');
  }

  if (!Array.isArray(plans) || plans.length === 0) {
    throw new Error('配图规划失败: 返回的数组为空');
  }

  return plans;
}

/**
 * 批量生成文章配图
 *
 * 流程：
 * 1. 调 analyzeContentForImages 让 AI 规划图片位置和提示词
 * 2. 逐张调 generateImage 生成图片
 * 3. 返回 DraftImage[]（包含 base64 URL）
 *
 * 注意：单张图片生成失败不影响其他图片，会在结果中标记。
 */
export async function generateForArticle(
  params: GenerateForArticleParams,
): Promise<{
  images: DraftImage[];
  plans: ImagePlan[];
  errors: string[];
}> {
  const {
    topic,
    content,
    apiKey,
    imageEndpoint,
    imageModel,
    textEndpoint,
    textModel,
    targetCount = 3,
    style = 'illustration',
  } = params;

  // 1. 规划配图
  const plans = await analyzeContentForImages({
    topic,
    content,
    targetCount,
    apiKey,
    endpoint: textEndpoint,
    model: textModel,
  });

  // 2. 逐张生成
  const images: DraftImage[] = [];
  const errors: string[] = [];

  for (const plan of plans) {
    try {
      const finalPrompt =
        plan.isCover && !plan.prompt
          ? getCoverImagePrompt(topic, style)
          : plan.prompt || getImageGenerationPrompt(topic, content, style);

      const result = await generateImage({
        prompt: finalPrompt,
        size: plan.isCover ? 'landscape_16_9' : 'landscape_4_3',
        style,
        apiKey,
        endpoint: imageEndpoint,
        model: imageModel,
      });

      // 优先用 base64，否则用 url
      const imageUrl = result.base64
        ? `data:image/png;base64,${result.base64}`
        : result.url || '';

      if (!imageUrl) {
        throw new Error('图片生成返回为空');
      }

      images.push({
        id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        url: imageUrl,
        prompt: finalPrompt,
        position: plan.position,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      errors.push(`位置 ${plan.position} 配图生成失败: ${msg}`);
    }
  }

  return { images, plans, errors };
}

// ─── 兼容类型导出 ──────────────────────────────────────────────

export type { ImageGenerateOptions, ImagePlan, DraftImage };
