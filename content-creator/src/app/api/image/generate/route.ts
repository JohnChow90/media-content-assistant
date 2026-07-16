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
import type { ImageSize, ImageStyle } from '@/lib/types/workflow';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RequestBody {
  prompt: string;
  size?: ImageSize;
  style?: ImageStyle;
  apiKey?: string;
  endpoint?: string;
  model?: string;
}

export async function POST(request: NextRequest) {
  try {
    // B4: 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    const body: RequestBody = await request.json();

    if (!body.prompt || typeof body.prompt !== 'string') {
      return Response.json(
        { success: false, error: 'prompt 不能为空' },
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
