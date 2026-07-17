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
  // A2 修复：原实现对 secFetchSite === null 直接放行，导致非浏览器客户端（curl/Python 等）
  // 可以绕过鉴权。现在：
  // 1. secFetchSite === 'same-origin' 或 'none'（浏览器直接操作）才放行
  // 2. secFetchSite 为 null（非浏览器客户端）时，要求 host 为 localhost/127.0.0.1
  //    或配置了共享密钥 LOCAL_API_TOKEN
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  const secFetchSite = request.headers.get('sec-fetch-site');

  // 浏览器同源请求或用户直接键入地址 → 放行
  if (secFetchSite === 'same-origin' || secFetchSite === 'none') {
    return null;
  }

  // 校验 Origin 与 Host 一致（浏览器跨站请求场景）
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

  // A2: 非浏览器客户端（secFetchSite === null）
  // 仅在 localhost/127.0.0.1 或配置了 LOCAL_API_TOKEN 时放行
  if (secFetchSite === null) {
    // 本地开发环境：host 是 localhost 或 127.0.0.1
    if (host && (host.startsWith('localhost:') || host.startsWith('127.0.0.1:'))) {
      return null;
    }
    // 共享密钥：请求头 x-api-token 与 process.env.LOCAL_API_TOKEN 一致
    const localToken = process.env.LOCAL_API_TOKEN;
    if (localToken) {
      const requestToken = request.headers.get('x-api-token');
      if (requestToken && requestToken === localToken) {
        return null;
      }
    }
  }

  return NextResponse.json(
    { success: false, code: 'FORBIDDEN', message: '跨站请求被拒绝' },
    { status: 403 },
  );
}
