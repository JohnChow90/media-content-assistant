'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { getHotTopics } from '@/lib/store/hot-topics';
import { getTopics } from '@/lib/store/topics';
import { useMounted } from '@/lib/hooks/use-mounted';
import { startWorkflow, executeNextStep } from '@/lib/workflow/engine';
import { TopicStatus } from '@/lib/constants/status';
import type { HotTopic, Topic } from '@/lib/types';
import { Zap, Loader2, AlertCircle, Flame, FileText } from 'lucide-react';

type StartMode = 'hot' | 'topic';

export function WorkflowStarter() {
  const router = useRouter();
  const mounted = useMounted();

  const [mode, setMode] = useState<StartMode>('hot');
  const [hotTopics, setHotTopics] = useState<HotTopic[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedHotTopicId, setSelectedHotTopicId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [enableImages, setEnableImages] = useState(true);
  const [enableDeAI, setEnableDeAI] = useState(true);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHotTopics = useCallback(() => {
    const list = getHotTopics();
    setHotTopics(list);
    if (list.length > 0 && !selectedHotTopicId) {
      setSelectedHotTopicId(list[0].id);
    }
  }, [selectedHotTopicId]);

  const loadTopics = useCallback(() => {
    // 只列出「还没生成过正文内容」的选题：
    // - 工作流跑过的选题会被 Step 2 填入完整 content（通常 >200 字）
    // - 用户手动创建的选题 content 通常为空或只有简短描述
    // - 已发布的不列
    const list = getTopics().filter(
      (t) =>
        t.status !== TopicStatus.Published &&
        (!t.content || t.content.trim().length < 200),
    );
    setTopics(list);
    if (list.length > 0 && !selectedTopicId) {
      setSelectedTopicId(list[0].id);
    }
  }, [selectedTopicId]);

  useEffect(() => {
    if (!mounted) return;
    queueMicrotask(() => {
      loadHotTopics();
      loadTopics();
    });
  }, [mounted, loadHotTopics, loadTopics]);

  // 默认日期：明天
  // B19: SSR-safe 客户端默认值初始化（避免服务端/客户端日期不一致的 hydration mismatch），加 eslint-disable
  useEffect(() => {
    if (!scheduleDate) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setScheduleDate(tomorrow.toISOString().slice(0, 10));
    }
  }, [scheduleDate]);

  const handleStart = async () => {
    setError(null);

    if (mode === 'hot' && !selectedHotTopicId) {
      setError('请先选择一个热点话题');
      return;
    }
    if (mode === 'topic' && !selectedTopicId) {
      setError('请先选择一个选题');
      return;
    }

    if (!scheduleDate || !scheduleTime) {
      setError('请选择排期日期和时间');
      return;
    }

    setStarting(true);
    try {
      const runId = startWorkflow({
        hotTopicId: mode === 'hot' ? selectedHotTopicId : undefined,
        topicId: mode === 'topic' ? selectedTopicId : undefined,
        enableImages,
        enableDeAI,
        scheduleDate,
        scheduleTime,
        aiConfig: { apiKey: '' }, // engine 会从 localStorage 读取
      });

      // 跳转到详情页，详情页会自动推进工作流
      router.push(`/workflow/${runId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(`启动失败: ${msg}`);
    } finally {
      // D16: 无论成功/失败都重置 starting，避免按钮一直 loading
      // （成功跳转后组件卸载，setStarting 无副作用；失败时恢复按钮可点击）
      setStarting(false);
    }
  };

  if (!mounted) return null;

  return (
    <Card>
      <CardContent className="space-y-5">
        {/* 头部 */}
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
            <Zap className="size-4 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">一键生成内容</h3>
            <p className="text-xs text-muted-foreground">
              从热点或已有选题启动，自动完成写文 → 配图 → 去AI味 → 草稿 → 排期
            </p>
          </div>
        </div>

        {/* 启动模式切换 */}
        <Tabs value={mode} onValueChange={(v) => setMode(v as StartMode)}>
          <TabsList className="w-full">
            <TabsTrigger value="hot" className="flex-1">
              <Flame className="size-3.5" />
              从热点启动
            </TabsTrigger>
            <TabsTrigger value="topic" className="flex-1">
              <FileText className="size-3.5" />
              从选题启动
            </TabsTrigger>
          </TabsList>

          {/* 热点选择 */}
          {mode === 'hot' && (
            <div className="mt-4 space-y-2">
              <Label className="text-xs font-medium">选择热点话题</Label>
              {hotTopics.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                  <AlertCircle className="size-3.5" />
                  <span>暂无热点数据，请先到「热点追踪」页面获取</span>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {hotTopics.slice(0, 10).map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedHotTopicId(topic.id)}
                      className={cn(
                        'flex w-full items-start gap-2 rounded-lg border p-2.5 text-left text-xs transition-all',
                        selectedHotTopicId === topic.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/40 hover:bg-muted/50',
                      )}
                    >
                      <Flame
                        className={cn(
                          'size-3.5 shrink-0 mt-0.5',
                          selectedHotTopicId === topic.id
                            ? 'text-primary'
                            : 'text-muted-foreground',
                        )}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-foreground line-clamp-1">
                          {topic.title}
                        </div>
                        <div className="text-muted-foreground mt-0.5">
                          热度 {topic.heat} · {topic.source}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 选题选择 */}
          {mode === 'topic' && (
            <div className="mt-4 space-y-2">
              <Label className="text-xs font-medium">选择已有选题</Label>
              {topics.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                  <AlertCircle className="size-3.5" />
                  <span>暂无可用选题，请先到「选题规划」页面创建</span>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {topics.slice(0, 10).map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedTopicId(topic.id)}
                      className={cn(
                        'flex w-full items-start gap-2 rounded-lg border p-2.5 text-left text-xs transition-all',
                        selectedTopicId === topic.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/40 hover:bg-muted/50',
                      )}
                    >
                      <FileText
                        className={cn(
                          'size-3.5 shrink-0 mt-0.5',
                          selectedTopicId === topic.id
                            ? 'text-primary'
                            : 'text-muted-foreground',
                        )}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-foreground line-clamp-1">
                          {topic.title}
                        </div>
                        <div className="text-muted-foreground mt-0.5">
                          {topic.description
                            ? topic.description.slice(0, 40)
                            : '暂无描述'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </Tabs>

        {/* 开关选项 */}
        <div className="grid grid-cols-2 gap-4">
          <label className="flex items-center justify-between gap-2 rounded-lg border border-border p-3">
            <div>
              <div className="text-xs font-medium">生成配图</div>
              <div className="text-[10px] text-muted-foreground">自动生成封面和插图</div>
            </div>
            <Switch checked={enableImages} onCheckedChange={setEnableImages} />
          </label>
          <label className="flex items-center justify-between gap-2 rounded-lg border border-border p-3">
            <div>
              <div className="text-xs font-medium">去 AI 味</div>
              <div className="text-[10px] text-muted-foreground">让内容更像真人写的</div>
            </div>
            <Switch checked={enableDeAI} onCheckedChange={setEnableDeAI} />
          </label>
        </div>

        {/* 排期 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">发布日期</Label>
            <Input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">发布时间</Label>
            <Input
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="text-sm"
            />
          </div>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
            <AlertCircle className="size-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 启动按钮 */}
        <Button
          onClick={handleStart}
          disabled={
            starting ||
            (mode === 'hot' ? !selectedHotTopicId : !selectedTopicId)
          }
          className="w-full"
          size="lg"
        >
          {starting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              启动中...
            </>
          ) : (
            <>
              <Zap className="size-4" />
              一键生成
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
