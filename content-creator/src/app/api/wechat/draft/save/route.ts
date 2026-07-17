/**
 * 微信草稿保存 API
 *
 * POST 请求，接收文章内容（HTML）+ 可选封面图（base64），
 * 上传封面素材并保存为微信草稿。
 *
 * 返回：{ success: true, mediaId } 或 { success: false, error }
 *
 * B7/B8/B10/B12 修复：
 * - 用 Zod schema 校验请求体（替代手写 interface + 长度判断）
 * - 加 checkRateLimit（每分钟 5 次，草稿保存是高成本操作）
 * - 错误信息用 formatWeChatError 转换，避免泄漏 errcode/appid/IP
 * - 40164 IP 白名单错误返回明确指引
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAccessToken, uploadImage, saveDraft } from '@/lib/services/wechat-server';
import { requireAuth } from '@/lib/api/auth';
import { checkRateLimit, createRateLimitResponse } from '@/lib/api/rate-limit';
import { WeChatDraftSaveSchema } from '@/lib/api/schemas';
import { formatWeChatError, isIpWhitelistError } from '@/lib/api/wechat-errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    // B10：速率限制（草稿保存是高成本操作：上传素材 + 创建草稿）
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rateLimitResult = checkRateLimit(`wechat-save:${ip}`, { windowMs: 60_000, maxRequests: 5 });
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult);
    }

    // B12：用 Zod schema 校验请求体（替代手写 interface + 长度判断）
    const body = WeChatDraftSaveSchema.parse(await request.json());

    // 1. 获取 access_token（同时校验环境变量是否配置）
    await getAccessToken();

    // 2. 上传封面图（如果有），拿到 thumb_media_id
    let thumbMediaId = '';
    if (body.coverImage) {
      // C19 修复：原实现用 split(',').slice(1).join(',') 处理 data URL，
      // 但若 base64 内容本身不含逗号时 slice(1) 会丢数据；多个逗号时也脆弱。
      // 改用正则匹配 data URL 前缀（data:image/png;base64,），只剥一次前缀。
      // 无 data URL 前缀时（纯 base64 字符串）直接使用。
      const dataUrlMatch = body.coverImage.match(/^data:[^,]+;base64,/);
      const base64Data = dataUrlMatch
        ? body.coverImage.slice(dataUrlMatch[0].length)
        : body.coverImage;
      // 校验 base64 合法性（只允许 base64 字符 + = 填充）
      if (!/^[A-Za-z0-9+/=]*$/.test(base64Data) || base64Data.length === 0) {
        return NextResponse.json(
          { success: false, error: 'coverImage 不是合法的 base64 数据' },
          { status: 400 },
        );
      }
      const imageBuffer = Buffer.from(base64Data, 'base64');
      thumbMediaId = await uploadImage(imageBuffer, 'cover.png');
    }

    // 3. 保存草稿
    const mediaId = await saveDraft({
      title: body.title,
      content: body.content,
      digest: body.digest || '',
      thumbMediaId,
    });

    return NextResponse.json({ success: true, mediaId });
  } catch (error) {
    // 服务端日志保留完整 error 对象用于排查
    console.error('[WeChat Draft Save] 失败:', error);

    // B8：IP 白名单错误返回明确指引 + 特定状态码
    if (isIpWhitelistError(error)) {
      return NextResponse.json(
        { success: false, error: formatWeChatError(error) },
        { status: 403 },
      );
    }

    // B7：其他微信错误统一用 formatWeChatError 转换，避免泄漏 errcode/appid/IP
    const isZodError = error instanceof Error && error.name === 'ZodError';
    return NextResponse.json(
      {
        success: false,
        // ZodError 的 message 含字段校验详情，可对用户可见
        // 其他错误统一用 formatWeChatError 转换
        error: isZodError
          ? (error as Error).message
          : formatWeChatError(error),
      },
      { status: isZodError ? 400 : 500 },
    );
  }
}
