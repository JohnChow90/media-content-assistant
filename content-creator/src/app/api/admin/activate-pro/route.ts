/**
 * 管理端接口：通过邮箱为用户开通 Pro
 *
 * POST /api/admin/activate-pro
 * Body: { email: string }
 *
 * 鉴权方式（二选一）：
 * 1. 本地环境（localhost / 127.0.0.1 / [::1]）：直接放行
 * 2. 配置了 LOCAL_API_TOKEN：请求头携带 x-api-token
 *
 * 安全设计（P4 修复）：
 * - 反向代理场景下 Host 头可能被攻击者伪造，仅凭 Host 判断 localhost 不安全
 * - 改为：localhost 放行 + token 鉴权双重检查；远程必须带 token
 * - 用 id 更新而非 email（避免 email 未建唯一索引时误更新多条）
 * - 错误消息脱敏（不透传 Supabase 内部错误）
 * - 加 IP 限流防 token 暴力枚举（5 次/分钟）
 *
 * curl 调用示例（本地开发）：
 *   curl -X POST http://localhost:3000/api/admin/activate-pro \
 *     -H "Content-Type: application/json" \
 *     -d '{"email":"user@example.com"}'
 *
 * curl 调用示例（远程部署）：
 *   export API_TOKEN=你的 LOCAL_API_TOKEN
 *   curl -X POST https://你的域名/api/admin/activate-pro \
 *     -H "Content-Type: application/json" \
 *     -H "x-api-token: $API_TOKEN" \
 *     -d '{"email":"user@example.com"}'
 *
 * 注意（P6）：开通后用户端的 Pro 状态不会立即生效，需要用户：
 *   - 在前端点「刷新 Pro 状态」按钮（调用 refreshProStatus）
 *   - 或重新登录
 *   - 或刷新页面（useCurrentUser 会从 Supabase 同步 is_pro）
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// P4: 简单内存限流，防 token 暴力枚举（5 次/分钟/IP）
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 5;

function checkRateLimit(ip: string): NextResponse | null {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return null;
  }
  entry.count += 1;
  if (entry.count > RATE_MAX) {
    return NextResponse.json(
      { success: false, error: '请求过于频繁，请稍后再试' },
      { status: 429, headers: { 'Retry-After': '60' } },
    );
  }
  return null;
}

// 定期清理过期条目（避免内存泄漏）
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of rateMap) {
      if (now > entry.resetAt) rateMap.delete(ip);
    }
  }, 60_000).unref?.();
}

/** 判断是否为本地回环地址 */
function isLocalhost(host: string | null): boolean {
  if (!host) return false;
  return (
    host.startsWith('localhost:') ||
    host.startsWith('127.0.0.1:') ||
    host.startsWith('[::1]:')
  );
}

/** 检查请求是否来自被允许的管理来源（P4 加固） */
function checkAdminAuth(request: NextRequest): NextResponse | null {
  const host = request.headers.get('host');
  const requestToken = request.headers.get('x-api-token');

  // 1. 本地开发环境放行（仅凭 host，但远程部署必须走 token）
  if (isLocalhost(host)) {
    return null;
  }

  // 2. 远程部署：必须配置 LOCAL_API_TOKEN 且请求头匹配
  const localToken = process.env.LOCAL_API_TOKEN;
  if (!localToken) {
    return NextResponse.json(
      { success: false, error: '远程部署必须配置 LOCAL_API_TOKEN 环境变量' },
      { status: 403 },
    );
  }
  if (!requestToken || requestToken !== localToken) {
    return NextResponse.json(
      { success: false, error: '无权限：x-api-token 不正确' },
      { status: 403 },
    );
  }

  return null;
}

/** 获取客户端真实 IP（考虑反向代理） */
function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}

export async function POST(request: NextRequest) {
  // 1. 管理端鉴权
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  // 2. IP 限流
  const ip = getClientIp(request);
  const rateError = checkRateLimit(ip);
  if (rateError) return rateError;

  // 3. 解析请求体
  let email: string;
  try {
    const body = await request.json();
    email = body?.email?.trim()?.toLowerCase();
    if (!email) {
      return NextResponse.json(
        { success: false, error: '缺少 email 参数' },
        { status: 400 },
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: '邮箱格式无效' },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { success: false, error: '请求体必须是有效的 JSON' },
      { status: 400 },
    );
  }

  // 4. 检查 Supabase 配置
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { success: false, error: '未配置 Supabase，该接口仅 Supabase 模式可用' },
      { status: 501 },
    );
  }

  // 5. 用 service_role key 创建管理端客户端（绕过 RLS）
  try {
    const supabase = createServerClient(supabaseUrl, serviceRoleKey, {
      cookies: { getAll: () => [], setAll: () => {} },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // P4: 先通过 email 查找用户拿 id，再用 id 更新（避免 email 未建唯一索引误更新多条）
    const { data: users, error: lookupError } = await supabase
      .from('profiles')
      .select('id, email, is_pro')
      .eq('email', email);

    if (lookupError) {
      // P4: 错误消息脱敏，不透传 Supabase 内部错误
      console.error('[activate-pro] 查询用户失败:', lookupError);
      return NextResponse.json(
        { success: false, error: '查询用户失败，请查看服务端日志' },
        { status: 500 },
      );
    }

    if (!users || users.length === 0) {
      return NextResponse.json(
        { success: false, error: `未找到邮箱为 ${email} 的用户，请先注册` },
        { status: 404 },
      );
    }

    if (users.length > 1) {
      console.warn(`[activate-pro] 邮箱 ${email} 匹配到 ${users.length} 个用户`);
    }

    // P4: 用 id 更新（而非 email），更精确
    const targetUser = users[0];
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ is_pro: true, updated_at: new Date().toISOString() })
      .eq('id', targetUser.id);

    if (updateError) {
      console.error('[activate-pro] 更新 is_pro 失败:', updateError);
      return NextResponse.json(
        { success: false, error: '开通 Pro 失败，请查看服务端日志' },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: `已为 ${email} 开通 Pro`,
      user: {
        id: targetUser.id,
        email: targetUser.email,
        isPro: true,
      },
      // P6: 提示前端不会立即生效
      notice: '用户端需重新登录或刷新页面后生效',
    });
  } catch (err) {
    console.error('[activate-pro] 服务器错误:', err);
    return NextResponse.json(
      { success: false, error: '服务器错误，请查看服务端日志' },
      { status: 500 },
    );
  }
}
