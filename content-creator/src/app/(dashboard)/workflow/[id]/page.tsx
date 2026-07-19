'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { WorkflowProgress } from '@/components/workflow/workflow-progress';
import { getWorkflowRunById } from '@/lib/store/workflows';
import { getHotTopicById } from '@/lib/store/hot-topics';
import { executeNextStep, retryStep, retryEntireWorkflow, cancelWorkflow } from '@/lib/workflow/engine';
import { useMounted } from '@/lib/hooks/use-mounted';
import type { WorkflowRun, WorkflowStepType } from '@/lib/types/workflow';
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  FileText,
  RotateCcw,
} from 'lucide-react';

export default function WorkflowDetailPage() {
  const params = useParams();
  const router = useRouter();
  const mounted = useMounted();
  const runId = params.id as string;

  const [run, setRun] = useState<WorkflowRun | null>(null);
  const [streamingTexts, setStreamingTexts] = useState<
    Partial<Record<WorkflowStepType, string>>
  >({});
  const [executing, setExecuting] = useState(false);
  const executingRef = useRef(false);

  const loadRun = useCallback(() => {
    const current = getWorkflowRunById(runId);
    setRun(current || null);
    return current;
  }, [runId]);

  // 初次加载
  useEffect(() => {
    if (!mounted) return;
    queueMicrotask(loadRun);
  }, [mounted, loadRun]);

  // 监听 store 变化（workflows store emit change）
  useEffect(() => {
    if (!mounted) return;
    const handler = () => loadRun();
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mounted, loadRun]);

  // 自动推进工作流
  const autoAdvance = useCallback(async () => {
    if (executingRef.current) return;
    const current = getWorkflowRunById(runId);
    if (!current) return;
    if (current.status === 'completed' || current.status === 'failed' || current.status === 'cancelled') {
      return;
    }

    executingRef.current = true;
    setExecuting(true);

    try {
      await executeNextStep(runId, (event) => {
        // 流式输出更新
        if (event.fullText !== undefined && (event.stepType === 'generate_content' || event.stepType === 'de_ai')) {
          setStreamingTexts((prev) => ({
            ...prev,
            [event.stepType]: event.fullText,
          }));
        }
        // 每个 chunk 也实时更新（更流畅）
        if (event.chunk && event.fullText !== undefined && (event.stepType === 'generate_content' || event.stepType === 'de_ai')) {
          setStreamingTexts((prev) => ({
            ...prev,
            [event.stepType]: event.fullText!,
          }));
        }
      });
    } catch (err) {
      console.error('[workflow] 执行失败:', err);
    } finally {
      executingRef.current = false;
      setExecuting(false);
      loadRun();
    }
  }, [runId, loadRun]);

  // 页面加载后自动启动（如果工作流未完成）
  useEffect(() => {
    if (!mounted) return;
    const current = getWorkflowRunById(runId);
    if (!current) return;
    if (current.status === 'pending' || current.status === 'running') {
      // 延迟一点避免和初次渲染冲突
      const timer = setTimeout(autoAdvance, 300);
      return () => clearTimeout(timer);
    }
  }, [mounted, runId, autoAdvance]);

  const handleRetry = async (stepType: WorkflowStepType) => {
    if (executingRef.current) return;
    executingRef.current = true;
    setExecuting(true);
    try {
      await retryStep(runId, stepType, (event) => {
        if (event.fullText !== undefined && (event.stepType === 'generate_content' || event.stepType === 'de_ai')) {
          setStreamingTexts((prev) => ({
            ...prev,
            [event.stepType]: event.fullText,
          }));
        }
      });
    } catch (err) {
      console.error('[workflow] 重试失败:', err);
    } finally {
      executingRef.current = false;
      setExecuting(false);
      loadRun();
    }
  };

  const handleCancel = () => {
    cancelWorkflow(runId);
    loadRun();
  };

  // 全流程重试：重置所有步骤，从头开始
  const handleRetryEntire = async () => {
    if (executingRef.current) return;
    executingRef.current = true;
    setExecuting(true);
    // 清空流式文本
    setStreamingTexts({});
    try {
      await retryEntireWorkflow(runId, (event) => {
        if (event.fullText !== undefined && (event.stepType === 'generate_content' || event.stepType === 'de_ai')) {
          setStreamingTexts((prev) => ({
            ...prev,
            [event.stepType]: event.fullText,
          }));
        }
      });
    } catch (err) {
      console.error('[workflow] 全流程重试失败:', err);
    } finally {
      executingRef.current = false;
      setExecuting(false);
      loadRun();
    }
  };

  if (!mounted) return null;

  if (!run) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => router.push('/workflow')}>
          <ArrowLeft className="size-4" />
          返回列表
        </Button>
        <Card>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="size-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">
                工作流不存在或已被删除
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => router.push('/workflow')}
              >
                返回工作流列表
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hotTopic = run.hotTopicId ? getHotTopicById(run.hotTopicId) : null;
  const isCompleted = run.status === 'completed';
  const isFailed = run.status === 'failed';
  const isRunning = run.status === 'running';

  return (
    <div className="space-y-6">
      {/* 顶部：返回 + 标题 */}
      <div className="flex items-center justify-between gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push('/workflow')}>
          <ArrowLeft className="size-4" />
          返回列表
        </Button>
        {isRunning && (
          <Button variant="outline" size="sm" onClick={handleCancel}>
            <XCircle className="size-3.5" />
            取消工作流
          </Button>
        )}
      </div>

      <PageHeader
        title={hotTopic ? hotTopic.title : '工作流详情'}
        description={
          hotTopic
            ? `来源：${hotTopic.source} · 热度 ${hotTopic.heat}`
            : `工作流 ID: ${run.id}`
        }
      />

      {/* 状态横幅 */}
      {isCompleted && (
        <Card className="border-success/30 bg-success/5">
          <CardContent className="flex items-center gap-3 py-4">
            <CheckCircle2 className="size-5 text-success shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-success">工作流已完成</p>
              <p className="text-xs text-muted-foreground">
                文章已保存到草稿箱，排期已创建。到时间会提醒你发布。
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetryEntire}
              disabled={executing}
            >
              <RotateCcw className="size-3.5" />
              重新生成
            </Button>
            {run.draftId && (
              <Button
                size="sm"
                onClick={() => router.push(`/drafts/${run.draftId}/edit`)}
              >
                <FileText className="size-3.5" />
                查看草稿
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {isFailed && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertCircle className="size-5 text-destructive shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-destructive">工作流执行失败</p>
              <p className="text-xs text-muted-foreground">
                {run.error || '请重试失败步骤，或检查 AI 配置'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetryEntire}
              disabled={executing}
            >
              <RotateCcw className="size-3.5" />
              全流程重试
            </Button>
          </CardContent>
        </Card>
      )}

      {isRunning && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-center gap-3 py-4">
            <Loader2 className="size-5 text-primary shrink-0 animate-spin" />
            <div className="flex-1">
              <p className="text-sm font-medium text-primary">工作流执行中...</p>
              <p className="text-xs text-muted-foreground">
                请保持页面打开，正在自动完成各步骤
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 进度追踪 */}
      <WorkflowProgress
        run={run}
        streamingTexts={streamingTexts}
        onRetry={handleRetry}
      />

      {/* 完成后的操作 */}
      {isCompleted && run.draftId && (
        <Card>
          <CardContent className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium">下一步</p>
              <p className="text-xs text-muted-foreground">
                编辑草稿，或到排期日历查看发布计划
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/calendar')}
              >
                查看排期
              </Button>
              <Button
                size="sm"
                onClick={() => router.push(`/drafts/${run.draftId}/edit`)}
              >
                <FileText className="size-3.5" />
                编辑草稿
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
