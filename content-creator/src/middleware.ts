import { updateSession } from '@/lib/supabase/middleware';
import { type NextRequest } from 'next/server';

/**
 * Next.js 中间件
 *
 * B3 修复：原文件名为 proxy.ts、导出函数名为 proxy，
 * Next.js 16 不会加载，导致 supabase/middleware.ts 里的路由保护、
 * 会话刷新全部失效。现在改为正确的 middleware.ts + middleware 导出。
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
     * - api routes (handled separately)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
