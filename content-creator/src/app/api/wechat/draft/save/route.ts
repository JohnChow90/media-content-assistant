/**
 * 微信草稿保存 API
 *
 * POST 请求，接收文章内容（HTML）+ 可选封面图（base64），
 * 上传封面素材并保存为微信草稿。
 *
 * 返回：{ success: true, mediaId } 或 { success: false, error }
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAccessToken, uploadImage, saveDraft } from '@/lib/services/wechat-server';
import { requireAuth } from '@/lib/api/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface SaveDraftRequestBody {
  title: string;
  content: string;
  digest: string;
  coverImage?: string;
}

export async function POST(request: NextRequest) {
  try {
    // B4: 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    const body = (await request.json()) as SaveDraftRequestBody;

    // B4: 内容长度限制（防 OOM）
    if (body.content.length > 1_000_000) {
      return NextResponse.json(
        { success: false, error: 'content 过长（超过 1MB）' },
        { status: 413 },
      );
    }
    if (body.coverImage && body.coverImage.length > 5_000_000) {
      return NextResponse.json(
        { success: false, error: 'coverImage 过大（超过 5MB）' },
        { status: 413 },
      );
    }

    if (!body.title || !body.content) {
      return NextResponse.json(
        { success: false, error: '缺少 title 或 content' },
        { status: 400 }
      );
    }

    // 1. 获取 access_token（同时校验环境变量是否配置）
    await getAccessToken();

    // 2. 上传封面图（如果有），拿到 thumb_media_id
    let thumbMediaId = '';
    if (body.coverImage) {
      const base64Data = body.coverImage.includes(',')
        ? body.coverImage.split(',')[1]
        : body.coverImage;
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
    console.error('[WeChat Draft Save] 失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '保存草稿失败',
      },
      { status: 500 }
    );
  }
}
