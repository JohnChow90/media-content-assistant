"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, RefreshCw, PenLine, Loader2, FileText, FileClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getDraftsWithResolvedImages } from "@/lib/store/drafts";
import type { Draft } from "@/lib/types/workflow";

interface SourceSelectorProps {
  onSelect: (title: string, content: string) => void;
  selected: boolean;
}

export function SourceSelector({ onSelect, selected }: SourceSelectorProps) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [manualTitle, setManualTitle] = useState("");
  const [manualContent, setManualContent] = useState("");
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);

  const loadDrafts = useCallback(async () => {
    setLoading(true);
    try {
      // 读取系统内草稿箱（cc_drafts），解析图片 URL 用于 UI 显示
      const list = await getDraftsWithResolvedImages();
      setDrafts(list);
    } catch {
      setDrafts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // B19: fetch-on-mount 初始化（挂载后加载草稿列表），
  // 不属于 derive state 反模式，加 eslint-disable 规避 react-hooks/set-state-in-effect。
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDrafts();
  }, [loadDrafts]);

  // 监听草稿箱变化（其他页面创建/编辑草稿后能同步）
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'drafts') loadDrafts();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [loadDrafts]);

  const filteredDrafts = drafts.filter((d) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      d.title.toLowerCase().includes(q) ||
      (d.summary || '').toLowerCase().includes(q)
    );
  });

  function handleManualSubmit() {
    if (!manualTitle.trim() || !manualContent.trim()) return;
    onSelect(manualTitle.trim(), manualContent.trim());
  }

  return (
    <div
      className="rounded-2xl p-5 h-full flex flex-col gap-4"
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
      }}
    >
      {/* 标题 */}
      <div>
        <p
          className="eyebrow mb-1"
          style={{ fontFamily: 'var(--font-sans)', fontWeight: 600 }}
        >
          Source
        </p>
        <h3
          className="flex items-center gap-2"
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--foreground)',
          }}
        >
          <FileText size={16} strokeWidth={1.75} />
          选择文章来源
        </h3>
        <p
          className="mt-1"
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 11,
            color: 'var(--muted-foreground)',
          }}
        >
          从系统草稿箱选择已创作的文章，或手动输入内容
        </p>
      </div>

      {/* 草稿箱搜索 */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5"
            style={{ color: 'var(--muted-foreground)' }}
          />
          <Input
            placeholder="搜索草稿..."
            className="pl-8 h-8 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          className="btn-press shrink-0"
          onClick={loadDrafts}
          disabled={loading}
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* 草稿列表 */}
      <div className="flex flex-col gap-1.5 max-h-[280px] overflow-y-auto scrollbar-thin -mr-2 pr-2">
        {loading && drafts.length === 0 ? (
          <div
            className="flex items-center justify-center py-8"
            style={{ color: 'var(--muted-foreground)' }}
          >
            <Loader2 className="size-4 animate-spin mr-2" />
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12 }}>
              加载中...
            </span>
          </div>
        ) : filteredDrafts.length === 0 ? (
          <div
            className="py-6 text-center"
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 12,
              color: 'var(--muted-foreground)',
            }}
          >
            <FileClock className="size-6 mx-auto mb-2 opacity-40" />
            <p>{search ? '没有匹配的草稿' : '草稿箱为空'}</p>
            <p className="mt-1 opacity-70">
              先到「草稿箱」创建文章，或使用下方手动输入
            </p>
          </div>
        ) : (
          filteredDrafts.map((draft) => {
            const isActive = activeDraftId === draft.id;
            return (
              <button
                key={draft.id}
                type="button"
                className="text-left p-3 rounded-lg cursor-pointer btn-press transition-colors"
                style={{
                  background: isActive ? 'var(--brand-50)' : 'var(--background)',
                  border: isActive
                    ? '1px solid var(--primary)'
                    : '1px solid var(--border)',
                }}
                onClick={() => {
                  setActiveDraftId(draft.id);
                  onSelect(draft.title, draft.content);
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p
                    className="truncate flex-1"
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--foreground)',
                    }}
                  >
                    {draft.title}
                  </p>
                  {draft.status === 'published' && (
                    <Badge variant="secondary" className="shrink-0 text-[9px] px-1 py-0">
                      已发布
                    </Badge>
                  )}
                </div>
                <p
                  className="truncate"
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 12,
                    color: 'var(--muted-foreground)',
                  }}
                >
                  {draft.summary || draft.title}
                </p>
                <div
                  className="mt-1 flex items-center gap-2"
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: 10,
                    color: 'var(--muted-foreground)',
                  }}
                >
                  <span>{draft.wordCount} 字</span>
                  <span>·</span>
                  <span>{new Date(draft.updatedAt).toLocaleDateString('zh-CN')}</span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* 分隔 */}
      {!selected && (
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span
              className="w-full border-t"
              style={{ borderColor: 'var(--border)' }}
            />
          </div>
          <div className="relative flex justify-center">
            <span
              className="px-2"
              style={{
                background: 'var(--card)',
                fontFamily: 'var(--font-sans)',
                fontSize: 11,
                color: 'var(--muted-foreground)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              或者手动输入
            </span>
          </div>
        </div>
      )}

      {/* 手动输入 */}
      <div className="flex flex-col gap-2">
        <Input
          placeholder="文章标题"
          value={manualTitle}
          onChange={(e) => setManualTitle(e.target.value)}
          className="h-8 text-xs"
        />
        <textarea
          placeholder="在此粘贴文章内容..."
          value={manualContent}
          onChange={(e) => setManualContent(e.target.value)}
          className="w-full h-[100px] resize-none rounded-lg border bg-transparent px-3 py-2 text-xs leading-relaxed placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-serif"
          style={{
            borderColor: 'var(--border)',
            background: 'var(--background)',
          }}
        />
        <Button
          variant="outline"
          size="sm"
          className="w-full text-xs btn-press"
          onClick={handleManualSubmit}
          disabled={!manualTitle.trim() || !manualContent.trim()}
        >
          <PenLine className="size-3 mr-1" />
          使用手动输入的内容
        </Button>
      </div>
    </div>
  );
}
