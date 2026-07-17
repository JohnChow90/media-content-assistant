/**
 * 仪表盘 404 页面
 *
 * 当用户访问 (dashboard) 路由组下不存在的路径时显示。
 * 与 Next.js 默认 404 页面相比，这里保持 dashboard 布局一致性
 * （侧边栏/顶部导航仍可见），并提供返回入口。
 */

import Link from 'next/link';
import { Compass, Home } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';

export default function NotFound() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="页面不存在"
        description="你访问的页面可能已被删除、重命名，或从未存在。"
      />

      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Compass className="h-7 w-7 text-muted-foreground" />
        </div>

        <h2 className="text-2xl font-semibold text-foreground mb-2">404</h2>
        <p className="text-sm text-muted-foreground max-w-sm mb-6">
          没找到你想要的页面。检查一下地址是否拼对了，或者从下面入口回到正轨。
        </p>

        <div className="flex gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 h-9 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Home className="h-4 w-4" />
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
