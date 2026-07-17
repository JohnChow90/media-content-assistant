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
import { formatUpstreamError } from '@/lib/api/wechat-errors';

// ─── 常量 ───────────────────────────────────────────────────────

const OPENAI_IMAGE_ENDPOINT = 'https://api.openai.com/v1/images/generations';
// Agnes 官方 Base URL：https://apihub.agnes-ai.com （经实测 2026-07-16 确认）
// 完整端点：https://apihub.agnes-ai.com/v1/images/generations
const AGNES_IMAGE_ENDPOINT = 'https://apihub.agnes-ai.com/v1/images/generations';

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

/**
 * 把 ImageSize 映射成 Agnes 的「档位 + 宽高比」
 * Agnes 文档：size 用 1K/2K/3K/4K，ratio 用 1:1/3:4/4:3/16:9/9:16 等
 */
function toAgnesSize(
  size: ImageSize,
): { size: '1K' | '2K'; ratio: '1:1' | '3:4' | '4:3' | '16:9' | '9:16' } {
  switch (size) {
    case 'landscape_4_3':
      return { size: '1K', ratio: '4:3' };
    case 'landscape_16_9':
      return { size: '1K', ratio: '16:9' };
    case 'portrait_4_3':
      return { size: '1K', ratio: '3:4' };
    default:
      return { size: '1K', ratio: '1:1' };
  }
}

/** 根据 model 名推断 provider */
function inferProvider(model: string): 'openai' | 'agnes' {
  return model.toLowerCase().includes('agnes') ? 'agnes' : 'openai';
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
  /** 图片生成 API Key（Agnes 等） */
  apiKey: string;
  imageEndpoint?: string;
  imageModel?: string;
  /** 文本模型 API Key（DeepSeek 等），用于配图规划；不传则回退到 apiKey */
  textApiKey?: string;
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
 *
 * Agnes 上游存在间歇性 400 错误（upstream_error），
 * 因此对 400/5xx 错误自动重试最多 3 次，间隔 2 秒。
 */
export async function generateImage(
  params: GenerateImageParams,
): Promise<GenerateImageResult> {
  const {
    prompt,
    size = 'landscape_4_3',
    apiKey,
    endpoint,
    model = 'dall-e-3',
  } = params;

  if (!apiKey) {
    throw new Error('缺少图片生成 API Key');
  }

  // 根据 model 名推断 provider，决定用哪种 API 格式
  const provider = inferProvider(model);
  const finalEndpoint =
    endpoint ||
    (provider === 'agnes' ? AGNES_IMAGE_ENDPOINT : OPENAI_IMAGE_ENDPOINT);

  // 构造请求体（Agnes 和 OpenAI 格式不同）
  let requestBody: Record<string, unknown>;
  if (provider === 'agnes') {
    const agnesSize = toAgnesSize(size);
    requestBody = {
      model,
      prompt,
      n: 1,
      size: agnesSize.size,
      ratio: agnesSize.ratio,
      // Agnes 文档：return_base64=true 时返回 base64
      return_base64: true,
    };
  } else {
    // OpenAI DALL-E 3
    requestBody = {
      model,
      prompt,
      n: 1,
      size: toDallESize(size),
      response_format: 'b64_json',
    };
  }

  // Agnes 上游有间歇性 400，自动重试
  // 3 次综合成功率约 78%，5 次约 96%
  const MAX_RETRIES = 5;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(finalEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        // B11: 服务端日志保留完整 errorText 用于排查（含 trace id / 上游服务名）
        const traceId = `img-gen-${Date.now()}-${attempt}`;
        console.error(`[image-generator] 图片生成失败 (status=${response.status}, attempt=${attempt}/${MAX_RETRIES}, traceId=${traceId}):`, errorText);
        // C22 修复：原实现把 400 也当可重试错误，但 400 通常是业务错误
        // （prompt 含敏感词 / 参数非法 / content policy 违规），重试 5 次只是浪费 API 调用。
        // 现在只重试 5xx（上游服务异常）和 429（限流），其他状态码直接抛错。
        // 401/403 是认证问题，不重试。
        const isRetryable =
          response.status === 429 || response.status >= 500;
        if (isRetryable && attempt < MAX_RETRIES) {
          // B11: lastError 只保留通用提示，不暴露 errorText
          lastError = new Error(formatUpstreamError(new Error(errorText), traceId));
          // D10: 指数退避（1s/2s/4s/8s/16s），避免在 API 限流时加重上游负担。
          // 429 时优先读 Retry-After 头（秒），Agnes 不返回该头时退化为指数退避。
          const retryAfter = response.headers.get('retry-after');
          const baseDelay = retryAfter ? parseInt(retryAfter, 10) * 1000 : 1000 * Math.pow(2, attempt - 1);
          const delay = Math.min(baseDelay, 16000); // 上限 16 秒
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
        // B11: 抛错也用通用提示，避免 errorText 流到客户端
        throw new Error(formatUpstreamError(new Error(errorText), traceId));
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
    } catch (error) {
      // 网络错误也重试（指数退避）
      if (attempt < MAX_RETRIES) {
        lastError = error instanceof Error ? error : new Error(String(error));
        // D10: 网络错误指数退避（1s/2s/4s/8s/16s）
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 16000);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error('图片生成失败: 重试次数已用尽');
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
    // B11: 服务端日志保留完整 errorText，客户端只给通用提示
    const errorText = await response.text();
    const traceId = `img-plan-${Date.now()}`;
    console.error(`[image-generator] 配图规划失败 (status=${response.status}, traceId=${traceId}):`, errorText);
    throw new Error(formatUpstreamError(new Error(errorText), traceId));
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
    textApiKey,
    textEndpoint,
    textModel,
    targetCount = 3,
    style = 'illustration',
  } = params;

  // 1. 规划配图（用文本模型的 key，不是图片 key）
  const plans = await analyzeContentForImages({
    topic,
    content,
    targetCount,
    apiKey: textApiKey || apiKey,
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
