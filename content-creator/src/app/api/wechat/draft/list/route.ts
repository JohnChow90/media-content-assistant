/**
 * 微信草稿列表 API
 *
 * GET 请求，返回微信草稿箱中的草稿列表。
 * 支持 query 参数：offset（默认 0）、count（默认 20）。
 *
 * 返回：{ success: true, data } 或 { success: false, error }
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDraftList } from '@/lib/services/wechat-server';
import { requireAuth } from '@/lib/api/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // B4: 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    // B4: 校验并 clamp 分页参数
    const offset = Math.max(0, Math.floor(Number(searchParams.get('offset') || '0') || 0));
    const count = Math.min(20, Math.max(1, Math.floor(Number(searchParams.get('count') || '20') || 20)));

    const data = await getDraftList(offset, count);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('[WeChat Draft List] 失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取草稿列表失败',
      },
      { status: 500 }
    );
  }
}
