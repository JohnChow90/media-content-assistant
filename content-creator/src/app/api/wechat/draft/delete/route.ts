/**
 * 微信草稿删除 API
 *
 * POST 请求，body: { mediaId: string }，删除指定草稿。
 *
 * 返回：{ success: true } 或 { success: false, error }
 *
 * B7/B8/B10/B12 修复：
 * - 用 Zod schema 校验请求体（替代手写 interface）
 * - 加 checkRateLimit（每分钟 10 次，删除是低成本操作）
 * - 错误信息用 formatWeChatError 转换，避免泄漏 errcode/appid/IP
 * - 40164 IP 白名单错误返回明确指引
 */

import { NextRequest, NextResponse } from 'next/server';
import { deleteDraft } from '@/lib/services/wechat-server';
import { requireAuth } from '@/lib/api/auth';
import { checkRateLimit, createRateLimitResponse } from '@/lib/api/rate-limit';
import { WeChatDraftDeleteSchema } from '@/lib/api/schemas';
import { formatWeChatError, isIpWhitelistError } from '@/lib/api/wechat-errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    // B10：速率限制（删除是低成本操作，每分钟 10 次）
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rateLimitResult = checkRateLimit(`wechat-delete:${ip}`, { windowMs: 60_000, maxRequests: 10 });
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult);
    }

    // B12：用 Zod schema 校验请求体
    const body = WeChatDraftDeleteSchema.parse(await request.json());

    await deleteDraft(body.mediaId);

    return NextResponse.json({ success: true });
  } catch (error) {
    // 服务端日志保留完整 error 对象用于排查
    console.error('[WeChat Draft Delete] 失败:', error);

    // B8：IP 白名单错误返回明确指引 + 特定状态码
    if (isIpWhitelistError(error)) {
      return NextResponse.json(
        { success: false, error: formatWeChatError(error) },
        { status: 403 },
      );
    }

    // B7：ZodError 可见，其他微信错误统一转换
    const isZodError = error instanceof Error && error.name === 'ZodError';
    return NextResponse.json(
      {
        success: false,
        error: isZodError
          ? (error as Error).message
          : formatWeChatError(error),
      },
      { status: isZodError ? 400 : 500 },
    );
  }
}
