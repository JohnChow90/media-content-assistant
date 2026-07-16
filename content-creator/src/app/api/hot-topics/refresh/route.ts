/**
 * 热点数据刷新 API
 *
 * POST 请求触发全平台热点爬取，返回实时热点数据。
 * 服务端端运行（非 Edge），支持完整 Node.js 环境。
 */

import { NextRequest, NextResponse } from 'next/server';
import { scrapeAll, type ScrapeResult } from '@/lib/scraper/engine';
import { requireAuth } from '@/lib/api/auth';

// 不使用 Edge Runtime — 爬虫需要完整 Node.js 环境
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // B4: 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    const results: ScrapeResult[] = await scrapeAll();

    const totalTopics = results.reduce((sum, r) => sum + r.topics.length, 0);
    const errors = results.filter(r => r.error).map(r => ({ source: r.source, error: r.error }));

    return NextResponse.json({
      success: true,
      total: totalTopics,
      sources: results.map(r => ({
        source: r.source,
        platform: r.platform,
        count: r.topics.length,
        error: r.error || null,
      })),
      results,
      errors: errors.length > 0 ? errors : undefined,
      cached: false,
    });
  } catch (error) {
    console.error('[HotTopics API] 刷新失败:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '刷新失败',
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    const results = await scrapeAll();
    const allTopics = results.flatMap(r => r.topics);
    return NextResponse.json({
      success: true,
      total: allTopics.length,
      topics: allTopics,
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取失败',
    }, { status: 500 });
  }
}
