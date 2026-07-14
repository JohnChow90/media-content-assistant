'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { usePublishReminder } from '@/lib/hooks/use-publish-reminder';
import { Bell, BellRing, ChevronRight, X } from 'lucide-react';

/**
 * 发布提醒通知器
 *
 * 挂在草稿箱页面，会：
 * 1. 引导用户授权浏览器通知
 * 2. 实时展示即将到期的排期草稿
 * 3. 到排期时间时弹出浏览器通知
 *
 * 此组件不渲染任何业务页面内容，只在顶部展示提示条。
 */
export function PublishReminderNotifier() {
  const router = useRouter();
  const { permission, requestPermission, pendingReminders } = usePublishReminder();
  const [dismissed, setDismissed] = useState(false);

  // 不支持的浏览器：完全不渲染
  if (permission === 'unsupported') return null;

  // 权限未授权：展示授权引导条
  if (permission === 'default' && !dismissed) {
    return (
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex items-center gap-3 py-3">
          <Bell className="size-4 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground">
              开启浏览器通知，到排期时间会提醒你发布
            </p>
            <p className="text-xs text-muted-foreground">
              草稿箱页面打开时才会触发提醒
            </p>
          </div>
          <Button
            size="sm"
            variant="default"
            onClick={() => requestPermission()}
          >
            开启通知
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setDismissed(true)}
            title="稍后再说"
          >
            <X className="size-4" />
          </Button>
        </CardContent>
      </Card>
    );
  }

  // 权限被拒绝：不渲染（避免反复打扰）
  if (permission === 'denied') return null;

  // 权限已授权：展示即将到期的排期列表
  if (pendingReminders.length === 0) return null;

  const overdueCount = pendingReminders.filter((r) => r.overdue).length;

  return (
    <Card className={cn(overdueCount > 0 ? 'border-warning/40 bg-warning/5' : 'border-border')}>
      <CardContent className="py-3 space-y-2">
        <div className="flex items-center gap-2">
          <BellRing
            className={cn(
              'size-4 shrink-0',
              overdueCount > 0 ? 'text-warning' : 'text-primary',
            )}
          />
          <p className="text-sm font-medium text-foreground">
            {overdueCount > 0
              ? `${overdueCount} 篇草稿已到发布时间`
              : `${pendingReminders.length} 篇草稿即将发布`}
          </p>
        </div>

        {/* 列出最近 3 条 */}
        <div className="space-y-1">
          {pendingReminders.slice(0, 3).map((r) => (
            <button
              key={r.draftId}
              type="button"
              onClick={() => router.push(`/drafts/${r.draftId}/edit`)}
              className={cn(
                'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors',
                'hover:bg-muted',
                r.overdue && 'bg-warning/10',
              )}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground truncate">
                  {r.title}
                </p>
                <p
                  className={cn(
                    'text-xs',
                    r.overdue ? 'text-warning font-medium' : 'text-muted-foreground',
                  )}
                >
                  {r.overdue ? '已到发布时间 · ' : '排期：'}
                  {r.scheduledAt.toLocaleString('zh-CN', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <ChevronRight className="size-4 text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>

        {pendingReminders.length > 3 && (
          <p className="text-xs text-muted-foreground pl-2">
            还有 {pendingReminders.length - 3} 篇...
          </p>
        )}
      </CardContent>
    </Card>
  );
}
