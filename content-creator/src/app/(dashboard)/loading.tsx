/**
 * 仪表盘加载骨架屏
 *
 * 在 (dashboard) 路由组下任何页面切换/首次加载时显示。
 * Next.js App Router 会在 page.tsx 异步加载时自动渲染 loading.tsx，
 * 避免白屏，给用户即时反馈。
 *
 * 这里用骨架屏（skeleton）而非 spinner，更接近最终页面布局，
 * 减少加载完成时的布局跳动。
 */

import { PageHeader } from '@/components/shared/page-header';

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      {/* 标题骨架 */}
      <PageHeader title="加载中..." description="正在拉取页面数据" />

      {/* 卡片骨架（4 个统计卡片） */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border bg-card p-5 space-y-3 animate-pulse"
          >
            <div className="h-3 w-20 bg-muted rounded" />
            <div className="h-7 w-32 bg-muted rounded" />
            <div className="h-3 w-16 bg-muted/70 rounded" />
          </div>
        ))}
      </div>

      {/* 内容区骨架（左侧图表 + 右侧列表） */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border bg-card p-5 space-y-4 animate-pulse">
          <div className="h-4 w-32 bg-muted rounded" />
          <div className="h-48 w-full bg-muted/50 rounded" />
        </div>
        <div className="rounded-lg border bg-card p-5 space-y-3 animate-pulse">
          <div className="h-4 w-24 bg-muted rounded" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-8 w-8 rounded bg-muted" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-3/4 bg-muted rounded" />
                <div className="h-2.5 w-1/2 bg-muted/70 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
