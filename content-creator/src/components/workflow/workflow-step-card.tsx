'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { WorkflowStep, WorkflowStepType } from '@/lib/types/workflow';
import {
  Loader2,
  Check,
  X,
  Circle,
  RotateCcw,
  Lightbulb,
  PenLine,
  Image as ImageIcon,
  Wand2,
  Save,
  Calendar,
  Bell,
} from 'lucide-react';

// ─── 步骤元数据 ─────────────────────────────────────────────────

interface StepMeta {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STEP_META: Record<WorkflowStepType, StepMeta> = {
  generate_topic: {
    label: '生成选题',
    description: '根据热点话题，AI 生成有吸引力的选题',
    icon: Lightbulb,
  },
  generate_content: {
    label: '生成文章内容',
    description: 'AI 流式生成完整文章，实时显示',
    icon: PenLine,
  },
  generate_images: {
    label: '生成配图',
    description: '根据文章内容自动生成封面和插图',
    icon: ImageIcon,
  },
  de_ai: {
    label: '去 AI 味',
    description: '把文章改写得更像真人写的',
    icon: Wand2,
  },
  save_draft: {
    label: '保存草稿',
    description: '保存到内部草稿箱',
    icon: Save,
  },
  create_schedule: {
    label: '创建排期',
    description: '自动创建发布排期',
    icon: Calendar,
  },
  notify_publish: {
    label: '发布提醒',
    description: '到排期时间提醒发布',
    icon: Bell,
  },
};

// ─── 状态图标 ───────────────────────────────────────────────────

function StatusIcon({ status }: { status: WorkflowStep['status'] }) {
  switch (status) {
    case 'running':
      return <Loader2 className="size-4 animate-spin text-primary" />;
    case 'completed':
      return <Check className="size-4 text-success" />;
    case 'failed':
      return <X className="size-4 text-destructive" />;
    case 'skipped':
      return <span className="text-xs text-muted-foreground">—</span>;
    case 'cancelled':
      // B15：取消步骤显示叉号 + muted 色，区别于失败的红色
      return <X className="size-4 text-muted-foreground" />;
    default:
      return <Circle className="size-4 text-muted-foreground/40" />;
  }
}

// ─── 耗时计算 ───────────────────────────────────────────────────

function formatDuration(startedAt?: string, completedAt?: string): string {
  if (!startedAt) return '';
  const start = new Date(startedAt).getTime();
  const end = completedAt ? new Date(completedAt).getTime() : Date.now();
  const ms = end - start;
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m${Math.floor((ms % 60000) / 1000)}s`;
}

// ─── 步骤卡片组件 ───────────────────────────────────────────────

export interface WorkflowStepCardProps {
  step: WorkflowStep;
  /** 流式输出的当前文本（Step 2/4 用） */
  streamingText?: string;
  /** 是否可重试（失败状态时） */
  canRetry?: boolean;
  onRetry?: () => void;
}

export function WorkflowStepCard({
  step,
  streamingText,
  canRetry,
  onRetry,
}: WorkflowStepCardProps) {
  const meta = STEP_META[step.type];
  const Icon = meta.icon;
  const isActive = step.status === 'running';
  const isFailed = step.status === 'failed';

  return (
    <div
      className={cn(
        'relative rounded-xl border p-4 transition-all',
        isActive && 'border-primary/40 bg-primary/5 shadow-sm',
        isFailed && 'border-destructive/40 bg-destructive/5',
        !isActive && !isFailed && 'border-border bg-card',
      )}
    >
      {/* 头部：图标 + 标题 + 状态 */}
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            isActive && 'bg-primary/10',
            step.status === 'completed' && 'bg-success/10',
            isFailed && 'bg-destructive/10',
            step.status === 'pending' && 'bg-muted',
          )}
        >
          <Icon
            className={cn(
              'size-4',
              isActive && 'text-primary',
              step.status === 'completed' && 'text-success',
              isFailed && 'text-destructive',
              step.status === 'pending' && 'text-muted-foreground',
            )}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-foreground">
              {meta.label}
            </h4>
            <StatusIcon status={step.status} />
            {step.startedAt && (
              <span className="text-xs text-muted-foreground">
                {formatDuration(step.startedAt, step.completedAt)}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {meta.description}
          </p>
        </div>
      </div>

      {/* 流式文本展示区（Step 2 生成内容 / Step 4 去AI味） */}
      {(step.type === 'generate_content' || step.type === 'de_ai') &&
        (streamingText || isActive) && (
          <div className="mt-3 rounded-lg border border-border/60 bg-background/60 p-3 max-h-64 overflow-y-auto">
            <pre className="whitespace-pre-wrap text-xs text-foreground/80 font-sans leading-relaxed">
              {streamingText || '准备中...'}
              {isActive && (
                <span className="ml-0.5 inline-block w-1.5 h-3 bg-primary animate-pulse align-text-bottom" />
              )}
            </pre>
          </div>
        )}

      {/* 图片缩略图（Step 3 生图） */}
      {step.type === 'generate_images' && <ImageGrid step={step} />}

      {/* 失败错误信息 */}
      {isFailed && step.error && (
        <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <p className="text-xs text-destructive">{step.error}</p>
          {canRetry && onRetry && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={onRetry}
            >
              <RotateCcw className="size-3.5" />
              重试此步骤
            </Button>
          )}
        </div>
      )}

      {/* 跳过提示（生图等可选步骤失败时自动跳过） */}
      {step.status === 'skipped' && step.error && (
        <div className="mt-3 rounded-lg border border-warning/30 bg-warning/5 p-3">
          <p className="text-xs text-warning">
            已跳过此步骤：{step.error}
          </p>
          {step.type === 'generate_images' && (
            <p className="mt-1 text-xs text-muted-foreground">
              提示：生图需要单独配置文生图服务（推荐 Agnes Image 2.1 Flash，当前免费期）。
              请到「系统设置 → 图片生成」配置 API Key 和端点，
              或在工作流启动时关闭「生成配图」。
            </p>
          )}
          {canRetry && onRetry && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={onRetry}
            >
              <RotateCcw className="size-3.5" />
              重试此步骤
            </Button>
          )}
        </div>
      )}

      {/* B15：取消提示（cancelWorkflow 把 running 步骤置 cancelled） */}
      {step.status === 'cancelled' && (
        <div className="mt-3 rounded-lg border border-muted-foreground/20 bg-muted/30 p-3">
          <p className="text-xs text-muted-foreground">
            {step.error || '已取消'}
          </p>
        </div>
      )}

      {/* 步骤产出摘要 */}
      {step.status === 'completed' && !!step.result && !streamingText && (
        <StepResultSummary stepType={step.type} result={step.result} />
      )}
    </div>
  );
}

// ─── 图片网格（Step 3 专用） ─────────────────────────────────────

interface ImageGridResult {
  images?: Array<{ url: string; prompt: string }>;
  errors?: string[];
}

function ImageGrid({ step }: { step: WorkflowStep }) {
  const r = step.result as ImageGridResult | undefined;
  if (!r?.images || r.images.length === 0) return null;

  return (
    <>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {r.images.map((img, idx) => (
          <div
            key={idx}
            className="aspect-video rounded-lg overflow-hidden border border-border/60 bg-muted"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.url}
              alt={`配图 ${idx + 1}`}
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>
      {r.errors && r.errors.length > 0 && (
        <div className="mt-2 text-xs text-warning">
          {r.errors.length} 张图片生成失败
        </div>
      )}
    </>
  );
}

// ─── 步骤产出摘要 ───────────────────────────────────────────────

function StepResultSummary({
  stepType,
  result,
}: {
  stepType: WorkflowStepType;
  result: unknown;
}) {
  const r = result as Record<string, unknown>;

  switch (stepType) {
    case 'generate_topic': {
      return (
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="brand">选题</Badge>
          <span className="truncate">{String(r.title || '')}</span>
        </div>
      );
    }
    case 'generate_content':
    case 'de_ai': {
      const len = Number(r.contentLength || 0);
      return (
        <div className="mt-2 text-xs text-muted-foreground">
          生成 {len} 字
        </div>
      );
    }
    case 'generate_images': {
      const count = Number(r.imageCount || 0);
      return (
        <div className="mt-2 text-xs text-muted-foreground">
          生成 {count} 张配图
        </div>
      );
    }
    case 'save_draft': {
      return (
        <div className="mt-2 text-xs text-muted-foreground">
          草稿 ID: <code className="text-foreground">{String(r.draftId || '')}</code>
        </div>
      );
    }
    case 'create_schedule': {
      return (
        <div className="mt-2 text-xs text-muted-foreground">
          排期 ID: <code className="text-foreground">{String(r.scheduleId || '')}</code>
        </div>
      );
    }
    default:
      return null;
  }
}
