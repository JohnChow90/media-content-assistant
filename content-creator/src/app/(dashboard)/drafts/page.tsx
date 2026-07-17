'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { ExportDialog } from '@/components/drafts/export-dialog';
import { PublishReminderNotifier } from '@/components/drafts/publish-reminder-notifier';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  getDrafts,
  getDraftsWithResolvedImages,
  deleteDraft,
  createDraft,
  countWords,
} from '@/lib/store/drafts';
import { useMounted } from '@/lib/hooks/use-mounted';
import type { Draft, DraftStatus } from '@/lib/types/workflow';
import {
  Search,
  Trash2,
  Pencil,
  Download,
  Plus,
  FilePlus,
  FileText,
  AlertCircle,
} from 'lucide-react';

type StatusFilter = 'all' | DraftStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'draft', label: '草稿' },
  { value: 'scheduled', label: '已排期' },
  { value: 'published', label: '已发布' },
];

const STATUS_BADGE: Record<
  DraftStatus,
  { variant: 'secondary' | 'brand' | 'success'; label: string }
> = {
  draft: { variant: 'secondary', label: '草稿' },
  scheduled: { variant: 'brand', label: '已排期' },
  published: { variant: 'success', label: '已发布' },
};

/** 格式化 ISO 时间 */
function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** 截断文本 */
function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

function DraftsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mounted = useMounted();

  const statusFilter = (searchParams.get('status') || 'all') as StatusFilter;
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);

  // 导出弹窗
  const [exportDraft, setExportDraft] = useState<Draft | null>(null);
  const [showExport, setShowExport] = useState(false);

  // 删除确认
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // 操作反馈
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3000);
  };

  const loadDrafts = useCallback(() => {
    // B1: 图片 url 可能是 idb:// 引用，用解析版本获取 base64 用于显示
    getDraftsWithResolvedImages().then(setDrafts).catch(() => setDrafts(getDrafts()));
  }, []);

  useEffect(() => {
    if (!mounted) return;
    queueMicrotask(() => {
      getDraftsWithResolvedImages()
        .then(setDrafts)
        .catch(() => setDrafts(getDrafts()));
    });
  }, [mounted]);

  // 过滤后的草稿
  const filteredDrafts = drafts.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusChange = (value: StatusFilter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === 'all') {
      params.delete('status');
    } else {
      params.set('status', value);
    }
    const queryString = params.toString();
    router.replace(queryString ? `/drafts?${queryString}` : '/drafts');
  };

  const handleNewDraft = async () => {
    const newDraft = await createDraft({
      title: '',
      content: '',
      images: [],
      status: 'draft',
      platform: 'wechat',
      tags: [],
      wordCount: 0,
    });
    router.push(`/drafts/${newDraft.id}/edit`);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteDraft(deleteId);
    loadDrafts();
    showFeedback('success', '草稿已删除');
    setShowDeleteConfirm(false);
    setDeleteId(null);
  };

  const handleExport = (draft: Draft) => {
    setExportDraft(draft);
    setShowExport(true);
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="草稿箱"
        description="管理文章草稿，编辑后可导出或同步至微信"
      >
        <Button onClick={handleNewDraft} size="sm">
          <Plus className="size-4" />
          新建草稿
        </Button>
      </PageHeader>

      {/* Pro 升级版：到点发布提醒 */}
      <PublishReminderNotifier />

      {/* 状态筛选 */}
      <div className="flex items-center gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => handleStatusChange(f.value)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              statusFilter === f.value
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted text-muted-foreground hover:text-foreground',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 搜索框 + 统计 */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="搜索草稿标题或内容..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>
            共 <strong className="text-foreground">{drafts.length}</strong> 个草稿
          </span>
          {search && (
            <span>
              过滤后显示{' '}
              <strong className="text-foreground">{filteredDrafts.length}</strong> 个
            </span>
          )}
        </div>
      </div>

      {/* 反馈提示 */}
      {feedback && (
        <div
          className={cn(
            'flex items-center gap-3 rounded-lg border px-4 py-3 text-sm',
            feedback.type === 'error'
              ? 'border-destructive/50 bg-destructive/5 text-destructive'
              : 'border-success/30 bg-success/10 text-success',
          )}
        >
          <AlertCircle className="size-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* 草稿列表 */}
      {filteredDrafts.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={FilePlus}
              title={search ? '没有找到匹配的草稿' : '草稿箱为空'}
              description={
                search
                  ? '试试其他关键词'
                  : '点击「新建草稿」开始你的第一篇文章'
              }
              action={
                !search
                  ? { label: '新建草稿', onClick: handleNewDraft }
                  : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrafts.map((draft) => {
            const badge = STATUS_BADGE[draft.status];
            const wordCount = countWords(draft.content);

            return (
              <Card key={draft.id} className="flex flex-col">
                {/* 封面图或占位色块 */}
                {draft.coverImage ? (
                  // C28: coverImage 是 base64 data URL（IndexedDB 解析后），next/image 对 base64 不优化且要求 width/height 必填，保留 <img>
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={draft.coverImage}
                    alt=""
                    className="w-full h-32 object-cover"
                  />
                ) : (
                  <div className="w-full h-32 bg-brand-50 flex items-center justify-center">
                    <FileText className="size-8 text-primary/30" />
                  </div>
                )}

                <CardContent className="flex flex-col flex-1 gap-3">
                  {/* 标题 */}
                  <h3 className="font-display font-medium leading-snug text-foreground line-clamp-2">
                    {draft.title || '未命名草稿'}
                  </h3>

                  {/* 摘要 */}
                  <p className="text-sm text-muted-foreground line-clamp-2 flex-1">
                    {draft.summary || truncate(draft.content.replace(/[#*`~>\-]/g, ''), 80) || '暂无内容'}
                  </p>

                  {/* 状态 + 字数 + 时间 */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <span>{wordCount} 字</span>
                    <span>{formatDate(draft.updatedAt)}</span>
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex items-center gap-2 pt-2 border-t border-border/40">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1"
                      onClick={() => router.push(`/drafts/${draft.id}/edit`)}
                    >
                      <Pencil className="size-3.5" />
                      编辑
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="导出"
                      onClick={() => handleExport(draft)}
                    >
                      <Download className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      title="删除"
                      onClick={() => {
                        setDeleteId(draft.id);
                        setShowDeleteConfirm(true);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* 导出弹窗 */}
      {exportDraft && (
        <ExportDialog
          draft={exportDraft}
          open={showExport}
          onOpenChange={setShowExport}
        />
      )}

      {/* 删除确认弹窗 */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              删除后无法恢复，确定要删除这篇草稿吗？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function DraftsPage() {
  return (
    <Suspense fallback={null}>
      <DraftsContent />
    </Suspense>
  );
}
