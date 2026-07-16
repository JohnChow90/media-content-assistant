/**
 * API 鉴权工具
 *
 * B4 修复：所有 API 路由统一接入鉴权。
 *
 * 两种模式：
 * 1. Supabase 模式（配置了 NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY）：
 *    校验用户 session，未登录返回 401。
 * 2. 本地单用户模式（未配置 Supabase）：
 *    校验同源请求（Origin/Sec-Fetch-Site），防止跨站 CSRF。
 *    本地模式无安全边界，不应公网部署。
 *
 * 用法：
 *   import { requireAuth } from '@/lib/api/auth';
 *   export async function POST(request: NextRequest) {
 *     const authError = await requireAuth(request);
 *     if (authError) return authError;
 *     // ... 业务逻辑
 *   }
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * 检查是否配置了 Supabase
 */
function hasSupabaseConfig(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/**
 * 校验请求是否已认证
 *
 * - Supabase 模式：校验 session
 * - 本地模式：校验同源（防 CSRF）
 *
 * 返回 null 表示通过，返回 NextResponse 表示拒绝。
 */
export async function requireAuth(
  request: NextRequest,
): Promise<NextResponse | null> {
  // Supabase 模式：校验用户 session
  if (hasSupabaseConfig()) {
    try {
      const { createClient } = await import('@/lib/supabase/server');
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json(
          { success: false, code: 'UNAUTHORIZED', message: '未登录' },
          { status: 401 },
        );
      }
      return null;
    } catch {
      // Supabase 校验异常时降级到同源校验
    }
  }

  // 本地模式：校验同源（防 CSRF）
  // 允许：同源请求、Sec-Fetch-Site 为 same-origin 或 none（用户直接操作）
  // 拒绝：跨站请求
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  const secFetchSite = request.headers.get('sec-fetch-site');

  // same-origin 或 none（浏览器直接发起）都允许
  if (secFetchSite === 'same-origin' || secFetchSite === 'none' || secFetchSite === null) {
    return null;
  }

  // 校验 Origin 与 Host 一致
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return null;
      }
    } catch {
      // Origin 解析失败
    }
  }

  return NextResponse.json(
    { success: false, code: 'FORBIDDEN', message: '跨站请求被拒绝' },
    { status: 403 },
  );
}
