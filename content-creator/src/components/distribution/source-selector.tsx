"use client";

import { useState, useEffect, useCallback } from "react";
import { FileText, Search, RefreshCw, PenLine, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { getWeChatDraftList, type WeChatDraft } from "@/lib/services/wechat-api";
import { stripHtml } from "@/lib/utils/html";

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

  useEffect(() => {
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
    <div className="space-y-4">
      <h3 className="text-sm font-medium flex items-center gap-2">
        <FileText className="size-4" />
        选择文章来源
      </h3>

      {/* 草稿箱列表 */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              placeholder="搜索草稿..."
              className="pl-8 h-8 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button variant="ghost" size="icon-xs" onClick={loadDrafts} disabled={loading}>
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        <div className="space-y-1 max-h-[280px] overflow-y-auto">
          {loading && drafts.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="size-4 animate-spin mr-2" />
              <span className="text-xs">加载中...</span>
            </div>
          ) : filteredDrafts.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              {search ? "没有匹配的草稿" : "暂无草稿，请先配置微信公众号或手动输入"}
            </p>
          ) : (
            filteredDrafts.map((draft) => {
              const first = draft.content.news_item[0];
              return (
                <Card
                  key={draft.media_id}
                  className="cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => {
                    onSelect(first.title, first.content);
                  }}
                >
                  <CardContent className="p-2.5">
                    <p className="text-xs font-medium truncate">{first.title}</p>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {first.digest || first.title}
                    </p>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* 分隔 */}
      {!selected && (
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">或者手动输入</span>
          </div>
        </div>
      )}

      {/* 手动输入 */}
      <div className="space-y-2">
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
          className="w-full h-[120px] resize-none rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <Button
          variant="outline"
          size="sm"
          className="w-full text-xs"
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

/**
 * 格式化时间戳
 */
