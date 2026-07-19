/**
 * 图片生成 API 路由（升级版新增）
 *
 * 接收前端请求，调用图片生成服务，返回 base64 图片。
 *
 * 请求体：
 *   - prompt: 提示词（必填）
 *   - size: 图片尺寸（默认 landscape_4_3）
 *   - style: 图片风格（默认 illustration）
 *   - apiKey: OpenAI API Key（客户端传入，避免服务端配置依赖）
 *   - endpoint: 自定义图片生成端点（可选）
 *   - model: 模型名（默认 dall-e-3）
 *
 * 返回：
 *   - { success: true, imageUrl, revisedPrompt }
 *   - { success: false, error }
 */

import { NextRequest } from 'next/server';
import { generateImage } from '@/lib/services/image-generator';
import { requireAuth } from '@/lib/api/auth';
import { checkRateLimit, createRateLimitResponse } from '@/lib/api/rate-limit';
import { ImageGenerateSchema, validateEndpoint } from '@/lib/api/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // B4: 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    // B3: 速率限制（图片生成是高成本接口，更严格限流）
    // A1 修复：原代码 `if (rateLimitError) return rateLimitError` 逻辑错误——
    // checkRateLimit 总是返回对象（永不为 falsy），应检查 allowed 字段，
    // 并用 createRateLimitResponse 转成标准 429 Response。
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rateLimitResult = checkRateLimit(ip, { windowMs: 60_000, maxRequests: 5 });
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult);
    }

    const body = ImageGenerateSchema.parse(await request.json());

    // A1: endpoint 白名单校验（防 SSRF）
    if (body.endpoint && !validateEndpoint(body.endpoint)) {
      return Response.json(
        { success: false, error: '图片生成 endpoint 不在允许的服务商白名单内' },
        { status: 400 },
      );
    }

    // API Key 优先从请求体取，其次从环境变量取
    const apiKey = body.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Response.json(
        {
          success: false,
          error:
            '缺少 API Key。请在 AI 设置中配置 OpenAI API Key，或设置环境变量 OPENAI_API_KEY。',
        },
        { status: 400 },
      );
    }

    const result = await generateImage({
      prompt: body.prompt,
      size: body.size,
      style: body.style,
      apiKey,
      endpoint: body.endpoint,
      model: body.model,
    });

    const imageUrl = result.base64
      ? `data:image/png;base64,${result.base64}`
      : result.url || '';

    if (!imageUrl) {
      return Response.json(
        { success: false, error: '图片生成返回为空' },
        { status: 500 },
      );
    }

    return Response.json({
      success: true,
      imageUrl,
      revisedPrompt: result.revisedPrompt,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '服务器内部错误';
    return Response.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}
