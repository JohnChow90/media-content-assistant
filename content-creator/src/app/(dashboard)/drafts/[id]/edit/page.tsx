'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { DraftEditor } from '@/components/drafts/draft-editor';
import { ExportDialog } from '@/components/drafts/export-dialog';
import { getDraftById, getDraftByIdWithResolvedImages, updateDraft } from '@/lib/store/drafts';
import { useMounted } from '@/lib/hooks/use-mounted';
import type { Draft } from '@/lib/types/workflow';
import { ArrowLeft, Download, FileText } from 'lucide-react';

export default function EditDraftPage() {
  const params = useParams();
  const router = useRouter();
  const mounted = useMounted();
  const id = params.id as string;

  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [showExport, setShowExport] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    // B1: 图片 url 可能是 idb:// 引用，用解析版本获取 base64 用于显示
    getDraftByIdWithResolvedImages(id)
      .then((d) => {
        setDraft(d || null);
        setLoading(false);
      })
      .catch(() => {
        setDraft(getDraftById(id) || null);
        setLoading(false);
      });
  }, [mounted, id]);

  const handleSave = useCallback(
    async (updates: Partial<Draft>) => {
      const updated = await updateDraft(id, updates);
      if (updated) {
        setDraft(updated);
      }
    },
    [id],
  );

  if (!mounted || loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <FileText className="size-10 animate-pulse" />
        <p className="text-sm">加载中...</p>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-muted-foreground">
        <FileText className="size-10" />
        <p className="text-sm">草稿不存在或已被删除</p>
        <Button variant="outline" onClick={() => router.push('/drafts')}>
          <ArrowLeft className="size-4" />
          返回草稿箱
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/drafts')}
        >
          <ArrowLeft className="size-4" />
          返回草稿箱
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowExport(true)}
        >
          <Download className="size-4" />
          导出
        </Button>
      </div>

      {/* 编辑器 */}
      <DraftEditor draft={draft} onSave={handleSave} />

      {/* 导出弹窗 */}
      <ExportDialog
        draft={draft}
        open={showExport}
        onOpenChange={setShowExport}
      />
    </div>
  );
}
