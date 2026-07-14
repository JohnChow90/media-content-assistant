'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { WorkflowStarter } from '@/components/workflow/workflow-starter';
import { getWorkflowRuns, deleteWorkflowRun } from '@/lib/store/workflows';
import { getHotTopicById } from '@/lib/store/hot-topics';
import { useMounted } from '@/lib/hooks/use-mounted';
import type { WorkflowRun } from '@/lib/types/workflow';
import { Trash2, ChevronRight, Zap, Clock, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

/** 格式化时间 */
function formatTime(iso: string): string {
  const date = new Date(iso);
  const now = Date.now();
  const diff = now - date.getTime();
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** 状态徽章 */
function StatusBadge({ status }: { status: WorkflowRun['status'] }) {
  const map: Record<WorkflowRun['status'], { variant: 'secondary' | 'brand' | 'success' | 'destructive'; label: string }> = {
    pending: { variant: 'secondary', label: '等待中' },
    running: { variant: 'brand', label: '运行中' },
    completed: { variant: 'success', label: '已完成' },
    failed: { variant: 'destructive', label: '失败' },
    cancelled: { variant: 'secondary', label: '已取消' },
  };
  const info = map[status];
  return <Badge variant={info.variant}>{info.label}</Badge>;
}

export default function WorkflowPage() {
  const router = useRouter();
  const mounted = useMounted();
  const [runs, setRuns] = useState<WorkflowRun[]>([]);

  const loadRuns = useCallback(() => {
    setRuns(getWorkflowRuns());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    queueMicrotask(loadRuns);
  }, [mounted, loadRuns]);

  const handleDelete = (id: string) => {
    deleteWorkflowRun(id);
    loadRuns();
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="自动化工作流"
        description="从热点到发布，一键自动完成内容生产全流程"
      />

      {/* 启动面板 */}
      <WorkflowStarter />

      {/* 历史工作流 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">历史工作流</h2>
          {runs.length > 0 && (
            <span className="text-xs text-muted-foreground">共 {runs.length} 条</span>
          )}
        </div>

        {runs.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                icon={Zap}
                title="还没有工作流记录"
                description="选择上方热点，点击「一键生成」开始你的第一次自动化内容生产"
              />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {runs.map((run) => {
              const hotTopic = run.hotTopicId ? getHotTopicById(run.hotTopicId) : null;
              const completedCount = run.steps.filter((s) => s.status === 'completed').length;
              const progressPercent = run.steps.length > 0
                ? (completedCount / run.steps.length) * 100
                : 0;

              return (
                <Card
                  key={run.id}
                  className="cursor-pointer transition-all hover:border-primary/40 hover:shadow-sm"
                  onClick={() => router.push(`/workflow/${run.id}`)}
                >
                  <CardContent className="flex items-center gap-4 py-4">
                    {/* 状态图标 */}
                    <div
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-lg',
                        run.status === 'running' && 'bg-primary/10',
                        run.status === 'completed' && 'bg-success/10',
                        run.status === 'failed' && 'bg-destructive/10',
                        (run.status === 'pending' || run.status === 'cancelled') && 'bg-muted',
                      )}
                    >
                      {run.status === 'running' ? (
                        <Zap className="size-4 text-primary animate-pulse" />
                      ) : run.status === 'completed' ? (
                        <Zap className="size-4 text-success" />
                      ) : (
                        <Zap className="size-4 text-muted-foreground" />
                      )}
                    </div>

                    {/* 主要信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={run.status} />
                        {hotTopic && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground truncate">
                            <Flame className="size-3" />
                            <span className="truncate">{hotTopic.title}</span>
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />
                          {formatTime(run.createdAt)}
                        </span>
                        <span>
                          {completedCount} / {run.steps.length} 步
                        </span>
                        {run.enableImages && <span>· 生图</span>}
                        {run.enableDeAI && <span>· 去AI味</span>}
                      </div>
                      {/* 迷你进度条 */}
                      <div className="mt-2 h-1 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            run.status === 'failed' ? 'bg-destructive' : 'bg-primary',
                          )}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* 操作 */}
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(run.id);
                        }}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
