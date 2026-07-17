'use client';

/**
 * 仪表盘路由级错误边界
 *
 * 捕获 (dashboard) 路由组下任何页面/组件抛出的错误。
 * 触发后用户仍能看到侧边栏和顶部导航（root layout 仍渲染），
 * 仅内容区显示错误提示并提供"重试"按钮。
 */

import { useEffect } from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[DashboardError]', error);
  }, [error]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="页面出错了"
        description="该页面执行时遇到错误，可以尝试重试或返回其他页面。"
      />

      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="h-7 w-7 text-destructive" />
        </div>

        <h2 className="text-lg font-semibold text-foreground mb-2">
          {error.name || 'Error'}
        </h2>
        <p className="text-sm text-muted-foreground max-w-md mb-1 break-words">
          {error.message || '未知错误'}
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground mb-6">
            错误编号：<code className="px-1.5 py-0.5 rounded bg-muted">{error.digest}</code>
          </p>
        )}

        <div className="flex gap-3">
          <Button onClick={() => reset()} variant="default">
            <RefreshCw className="h-4 w-4 mr-2" />
            重试
          </Button>
          <Button
            onClick={() => (window.location.href = '/dashboard')}
            variant="outline"
          >
            <Home className="h-4 w-4 mr-2" />
            返回首页
          </Button>
        </div>
      </div>
    </div>
  );
}
