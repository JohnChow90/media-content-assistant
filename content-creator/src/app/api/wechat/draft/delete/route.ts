/**
 * 微信草稿删除 API
 *
 * POST 请求，body: { mediaId: string }，删除指定草稿。
 *
 * 返回：{ success: true } 或 { success: false, error }
 */

import { NextRequest, NextResponse } from 'next/server';
import { deleteDraft } from '@/lib/services/wechat-server';
import { requireAuth } from '@/lib/api/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface DeleteDraftRequestBody {
  mediaId: string;
}

export async function POST(request: NextRequest) {
  try {
    // B4: 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    const body = (await request.json()) as DeleteDraftRequestBody;

    if (!body.mediaId) {
      return NextResponse.json(
        { success: false, error: '缺少 mediaId' },
        { status: 400 }
      );
    }

    await deleteDraft(body.mediaId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[WeChat Draft Delete] 失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '删除草稿失败',
      },
      { status: 500 }
    );
  }
}
