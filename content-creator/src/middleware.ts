import { updateSession } from '@/lib/supabase/middleware';
import { type NextRequest } from 'next/server';

/**
 * Next.js 中间件
 *
 * B3 修复：原文件名为 proxy.ts、导出函数名为 proxy，
 * Next.js 16 不会加载，导致 supabase/middleware.ts 里的路由保护、
 * 会话刷新全部失效。现在改为正确的 middleware.ts + middleware 导出。
 *
 * D6+D7 说明：
 * - matcher 显式排除 /api 路由，因为每个 /api 路由内部已实现 requireAuth + checkRateLimit
 *   （见 src/lib/api/auth.ts 和 src/lib/api/rate-limit.ts）。
 * - 不在 middleware 层重复做认证/限流，原因：
 *   1. middleware 运行在 edge runtime，与 nodejs runtime 的路由内限流共享内存不互通，会导致双重计数。
 *   2. 路由内限流更精细（按 userId+action 组合 key），middleware 层只能做粗粒度 IP 限流，价值有限。
 *   3. 个人订阅号流量小，当前路由内限流已足够。
 * - 未来如需全局限流，建议引入 Redis 等外部存储，在 middleware 和路由内共享计数。
 */
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes (D6: 各 /api 路由内部已实现 requireAuth + checkRateLimit，无需 middleware 层重复)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
