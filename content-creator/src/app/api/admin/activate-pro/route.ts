/**
 * 管理端接口：通过邮箱为用户开通 Pro
 *
 * POST /api/admin/activate-pro
 * Body: { email: string }
 *
 * 鉴权方式（二选一）：
 * 1. 本地环境（localhost）：直接放行
 * 2. 配置了 LOCAL_API_TOKEN：请求头携带 x-api-token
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
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** 检查请求是否来自被允许的管理来源 */
function checkAdminAuth(request: NextRequest): NextResponse | null {
  const host = request.headers.get('host');
  const requestToken = request.headers.get('x-api-token');

  // 1. 本地开发环境放行
  if (host && (host.startsWith('localhost:') || host.startsWith('127.0.0.1:'))) {
    return null;
  }

  // 2. 配置了 LOCAL_API_TOKEN 且请求头匹配
  const localToken = process.env.LOCAL_API_TOKEN;
  if (localToken && requestToken && requestToken === localToken) {
    return null;
  }

  // 3. 拒绝
  return NextResponse.json(
    { success: false, error: '无权限。本地开发请从 localhost 访问，远程部署请配置 LOCAL_API_TOKEN 并携带 x-api-token 请求头' },
    { status: 403 },
  );
}

export async function POST(request: NextRequest) {
  // 1. 管理端鉴权
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  // 2. 解析请求体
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
    // 简单的邮箱格式校验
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

  // 3. 检查 Supabase 配置（该接口只在 Supabase 模式下可用）
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { success: false, error: '未配置 Supabase，该接口仅 Supabase 模式可用' },
      { status: 501 },
    );
  }

  // 4. 用 service_role key 创建管理端客户端（绕过 RLS）
  try {
    const supabase = createServerClient(supabaseUrl, serviceRoleKey, {
      cookies: { getAll: () => [], setAll: () => {} },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // 先通过 email 查找用户
    const { data: users, error: lookupError } = await supabase
      .from('profiles')
      .select('id, email, is_pro')
      .eq('email', email);

    if (lookupError) {
      return NextResponse.json(
        { success: false, error: `查询用户失败: ${lookupError.message}` },
        { status: 500 },
      );
    }

    if (!users || users.length === 0) {
      return NextResponse.json(
        { success: false, error: `未找到邮箱为 ${email} 的用户，请先注册` },
        { status: 404 },
      );
    }

    // 更新 is_pro
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ is_pro: true })
      .eq('email', email);

    if (updateError) {
      return NextResponse.json(
        { success: false, error: `开通 Pro 失败: ${updateError.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: `已为 ${email} 开通 Pro`,
      user: {
        id: users[0].id,
        email: users[0].email,
        isPro: true,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { success: false, error: `服务器错误: ${msg}` },
      { status: 500 },
    );
  }
}
