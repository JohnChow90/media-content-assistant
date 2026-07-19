'use client';

import { cn } from '@/lib/utils';
import type { WorkflowRun, WorkflowStepType } from '@/lib/types/workflow';
import { WorkflowStepCard } from './workflow-step-card';

export interface WorkflowProgressProps {
  run: WorkflowRun;
  /** 各步骤的流式文本（key 是 stepType） */
  streamingTexts?: Partial<Record<WorkflowStepType, string>>;
  /** 重试回调 */
  onRetry?: (stepType: WorkflowStepType) => void;
}

/** 工作流整体状态徽章 */
function RunStatusBadge({ status }: { status: WorkflowRun['status'] }) {
  const map: Record<
    WorkflowRun['status'],
    { label: string; className: string }
  > = {
    pending: { label: '等待中', className: 'bg-muted text-muted-foreground' },
    running: { label: '运行中', className: 'bg-primary/10 text-primary' },
    completed: { label: '已完成', className: 'bg-success/10 text-success' },
    failed: { label: '失败', className: 'bg-destructive/10 text-destructive' },
    cancelled: { label: '已取消', className: 'bg-muted text-muted-foreground' },
  };
  const info = map[status];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
        info.className,
      )}
    >
      {info.label}
    </span>
  );
}

export function WorkflowProgress({
  run,
  streamingTexts,
  onRetry,
}: WorkflowProgressProps) {
  const completedCount = run.steps.filter((s) => s.status === 'completed').length;
  const totalCount = run.steps.length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* 头部：状态 + 进度 */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <RunStatusBadge status={run.status} />
          <span className="text-sm text-muted-foreground">
            {completedCount} / {totalCount} 步完成
          </span>
        </div>
        {run.error && (
          <span className="text-xs text-destructive truncate max-w-md">
            {run.error}
          </span>
        )}
      </div>

      {/* 进度条 */}
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            run.status === 'failed' ? 'bg-destructive' : 'bg-primary',
          )}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 步骤列表（垂直时间线） */}
      <div className="relative space-y-3">
        {/* 垂直连接线 */}
        <div className="absolute left-[26px] top-4 bottom-4 w-px bg-border" />

        {run.steps.map((step, idx) => (
          <div key={`${step.type}-${idx}`} className="relative pl-0">
            <WorkflowStepCard
              step={step}
              streamingText={streamingTexts?.[step.type]}
              canRetry={(step.status === 'failed' || step.status === 'skipped') && !!onRetry}
              onRetry={() => onRetry?.(step.type)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
