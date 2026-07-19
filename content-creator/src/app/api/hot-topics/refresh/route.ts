/**
 * 热点数据刷新 API
 *
 * POST 请求触发全平台热点爬取，返回实时热点数据。
 * 服务端端运行（非 Edge），支持完整 Node.js 环境。
 *
 * B10 修复：POST 和 GET 都加 checkRateLimit（爬虫是高成本操作，每分钟 3 次）
 */

import { NextRequest, NextResponse } from 'next/server';
import { scrapeAll, type ScrapeResult } from '@/lib/scraper/engine';
import { requireAuth } from '@/lib/api/auth';
import { checkRateLimit, createRateLimitResponse } from '@/lib/api/rate-limit';

// 不使用 Edge Runtime — 爬虫需要完整 Node.js 环境
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    // B10：速率限制（爬虫是高成本操作，每分钟 3 次）
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rateLimitResult = checkRateLimit(`hot-topics-refresh:${ip}`, { windowMs: 60_000, maxRequests: 3 });
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult);
    }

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
      // B11：上游错误不回传原文，给通用提示
      error: error instanceof Error ? `热点刷新失败: ${error.message.split('\n')[0]}` : '刷新失败',
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // A12 修复：GET 方法也需鉴权
    const authError = await requireAuth(request);
    if (authError) return authError;

    // B10：GET 也加速率限制（每分钟 5 次，查询比刷新轻）
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rateLimitResult = checkRateLimit(`hot-topics-list:${ip}`, { windowMs: 60_000, maxRequests: 5 });
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult);
    }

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
      error: error instanceof Error ? `获取失败: ${error.message.split('\n')[0]}` : '获取失败',
    }, { status: 500 });
  }
}
