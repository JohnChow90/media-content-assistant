/**
 * 微信草稿列表 API
 *
 * GET 请求，返回微信草稿箱中的草稿列表。
 * 支持 query 参数：offset（默认 0）、count（默认 20）。
 *
 * 返回：{ success: true, data } 或 { success: false, error }
 *
 * B7/B8/B10 修复：
 * - 加 checkRateLimit（每分钟 10 次）
 * - 错误信息用 formatWeChatError 转换
 * - 40164 IP 白名单错误返回明确指引
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDraftList } from '@/lib/services/wechat-server';
import { requireAuth } from '@/lib/api/auth';
import { checkRateLimit, createRateLimitResponse } from '@/lib/api/rate-limit';
import { formatWeChatError, isIpWhitelistError } from '@/lib/api/wechat-errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    // B10：速率限制（列表查询是低成本操作，放宽到每分钟 10 次）
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rateLimitResult = checkRateLimit(`wechat-list:${ip}`, { windowMs: 60_000, maxRequests: 10 });
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult);
    }

    const { searchParams } = new URL(request.url);
    // 校验并 clamp 分页参数
    const offset = Math.max(0, Math.floor(Number(searchParams.get('offset') || '0') || 0));
    const count = Math.min(20, Math.max(1, Math.floor(Number(searchParams.get('count') || '20') || 20)));

    const data = await getDraftList(offset, count);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    // 服务端日志保留完整 error 对象
    console.error('[WeChat Draft List] 失败:', error);

    // B8：IP 白名单错误
    if (isIpWhitelistError(error)) {
      return NextResponse.json(
        { success: false, error: formatWeChatError(error) },
        { status: 403 },
      );
    }

    // B7：其他微信错误统一转换
    return NextResponse.json(
      { success: false, error: formatWeChatError(error) },
      { status: 500 },
    );
  }
}
