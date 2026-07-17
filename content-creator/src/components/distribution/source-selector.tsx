"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, RefreshCw, PenLine, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getWeChatDraftList, type WeChatDraft } from "@/lib/services/wechat-client";

interface SourceSelectorProps {
  onSelect: (title: string, content: string) => void;
  selected: boolean;
}

export function SourceSelector({ onSelect, selected }: SourceSelectorProps) {
  const [drafts, setDrafts] = useState<WeChatDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [manualTitle, setManualTitle] = useState("");
  const [manualContent, setManualContent] = useState("");
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);

  const loadDrafts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getWeChatDraftList(0, 20);
      setDrafts(result?.item || []);
    } catch {
      // 微信 API 未配置时静默失败
      setDrafts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // B19: 这是 fetch-on-mount 初始化（挂载后加载草稿列表），
  // 不属于 derive state 反模式，加 eslint-disable 规避 react-hooks/set-state-in-effect。
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDrafts();
  }, [loadDrafts]);

  const filteredDrafts = drafts.filter((d) => {
    if (!search) return true;
    const first = d.content.news_item[0];
    if (!first) return false;
    const q = search.toLowerCase();
    return (
      first.title.toLowerCase().includes(q) ||
      first.digest.toLowerCase().includes(q)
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
          <p
            className="py-6 text-center"
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 12,
              color: 'var(--muted-foreground)',
            }}
          >
            {search ? '没有匹配的草稿' : '暂无草稿，请先配置微信公众号或手动输入'}
          </p>
        ) : (
          filteredDrafts.map((draft) => {
            const first = draft.content.news_item[0];
            const isActive = activeDraftId === draft.media_id;
            return (
              <button
                key={draft.media_id}
                type="button"
                className="text-left p-3 rounded-lg cursor-pointer btn-press transition-colors"
                style={{
                  background: isActive ? 'var(--brand-50)' : 'var(--background)',
                  border: isActive
                    ? '1px solid var(--primary)'
                    : '1px solid var(--border)',
                }}
                onClick={() => {
                  setActiveDraftId(draft.media_id);
                  onSelect(first.title, first.content);
                }}
              >
                <p
                  className="truncate"
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--foreground)',
                  }}
                >
                  {first.title}
                </p>
                <p
                  className="mt-0.5 truncate"
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 12,
                    color: 'var(--muted-foreground)',
                  }}
                >
                  {first.digest || first.title}
                </p>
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
