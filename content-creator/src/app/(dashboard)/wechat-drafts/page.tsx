"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getWeChatDraftList,
  deleteWeChatDraft,
  publishWeChatDraft,
  type WeChatDraft,
} from "@/lib/services/wechat-api";
import { useMounted } from "@/lib/hooks/use-mounted";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FileText,
  Search,
  Trash2,
  Send,
  Eye,
  AlertCircle,
  RefreshCw,
  FilePlus,
} from "lucide-react";

/** 格式化时间戳 */
function formatTimestamp(ts: number): string {
  const date = new Date(ts * 1000);
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 截断文本 */
function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

export default function WeChatDraftsPage() {
  const mounted = useMounted();
  const [drafts, setDrafts] = useState<WeChatDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [totalCount, setTotalCount] = useState(0);
  const [offset, setOffset] = useState(0);
  const [pageSize] = useState(20);

  // 预览对话框
  const [previewDraft, setPreviewDraft] = useState<WeChatDraft | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // 删除确认
  const [deleteDraftId, setDeleteDraftId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // 发布确认
  const [publishDraftId, setPublishDraftId] = useState<string | null>(null);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);

  // 操作反馈
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  /** 显示反馈 */
  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3000);
  };

  /** 加载草稿列表 */
  const loadDrafts = useCallback(async (newOffset: number = 0) => {
    setLoading(true);
    try {
      const result = await getWeChatDraftList(newOffset, pageSize);
      setDrafts(result.item || []);
      setTotalCount(result.total_count || 0);
      setOffset(newOffset);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "获取草稿列表失败";
      showFeedback("error", msg);
    } finally {
      setLoading(false);
    }
  }, [pageSize]);

  // 初始加载 - inline data fetching to avoid set-state-in-effect warning
  useEffect(() => {
    if (!mounted) return;
    (async () => {
      setLoading(true);
      try {
        const result = await getWeChatDraftList(0, pageSize);
        setDrafts(result.item || []);
        setTotalCount(result.total_count || 0);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "获取草稿列表失败";
        setFeedback({ type: "error", message: msg });
        setTimeout(() => setFeedback(null), 3000);
      } finally {
        setLoading(false);
      }
    })();
  }, [mounted, pageSize]);

  /** 刷新草稿列表 */
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const result = await getWeChatDraftList(offset, pageSize);
      setDrafts(result.item || []);
      setTotalCount(result.total_count || 0);
      showFeedback("success", "草稿列表已刷新");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "刷新失败";
      showFeedback("error", msg);
    } finally {
      setRefreshing(false);
    }
  };

  /** 删除草稿 */
  const handleDelete = async () => {
    if (!deleteDraftId) return;
    try {
      await deleteWeChatDraft(deleteDraftId);
      showFeedback("success", "草稿已删除");
      loadDrafts(offset);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "删除失败";
      showFeedback("error", msg);
    } finally {
      setShowDeleteConfirm(false);
      setDeleteDraftId(null);
    }
  };

  /** 发布草稿 */
  const handlePublish = async () => {
    if (!publishDraftId) return;
    try {
      await publishWeChatDraft(publishDraftId);
      showFeedback("success", "发布成功！");
      loadDrafts(offset);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "发布失败";
      showFeedback("error", msg);
    } finally {
      setShowPublishConfirm(false);
      setPublishDraftId(null);
    }
  };

  /** 上一页 */
  const handlePrevPage = () => {
    const newOffset = Math.max(0, offset - pageSize);
    loadDrafts(newOffset);
  };

  /** 下一页 */
  const handleNextPage = () => {
    if (offset + pageSize < totalCount) {
      loadDrafts(offset + pageSize);
    }
  };

  // 过滤后的草稿
  const filteredDrafts = drafts.filter((draft) => {
    if (!search) return true;
    const keyword = search.toLowerCase();
    return draft.content.news_item.some(
      (item) =>
        item.title.toLowerCase().includes(keyword) ||
        item.digest.toLowerCase().includes(keyword) ||
        item.author.toLowerCase().includes(keyword)
    );
  });

  if (!mounted) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <div className="flex items-center gap-2">
          <FileText className="size-5 text-green-600" />
          <h1 className="text-xl font-semibold">微信草稿箱</h1>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          管理微信公众号草稿内容
        </p>
      </div>

      {/* 操作栏 */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="搜索草稿标题..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`size-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "刷新中..." : "刷新"}
          </Button>
        </div>
      </div>

      {/* 统计信息 */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span>
          共 <strong className="text-foreground">{totalCount}</strong> 个草稿
        </span>
        {search && (
          <span>
            过滤后显示 <strong className="text-foreground">{filteredDrafts.length}</strong> 个
          </span>
        )}
      </div>

      {/* 反馈提示 */}
      {feedback && (
        <div
          className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-destructive/50 bg-destructive/5 text-destructive"
              : "border-green-200 bg-green-50 text-green-700"
          }`}
        >
          <AlertCircle className="size-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* 错误提示（加载失败时） */}
      {loading && totalCount === 0 && drafts.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="size-12 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <FileText className="size-6 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">正在加载草稿列表...</p>
          </CardContent>
        </Card>
      )}

      {/* 草稿列表 */}
      {!loading && filteredDrafts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FilePlus className="size-12 text-muted-foreground/50 mx-auto mb-4" />
            <p className="text-muted-foreground">
              {search ? "没有找到匹配的草稿" : "暂无草稿"}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              请先在内容创作页面编辑文章，然后保存到微信草稿箱
            </p>
            {!search && (
              <div className="mt-4 text-xs text-muted-foreground">
                如果已配置微信公众号，请确保 AppID 和 AppSecret 正确
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        !loading && (
          <div className="space-y-3">
            {filteredDrafts.map((draft) => {
              const firstItem = draft.content.news_item[0];
              const articleCount = draft.content.news_item.length;

              return (
                <Card key={draft.media_id} className="hover:shadow-md transition-shadow">
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        {/* 标题 */}
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-sm font-medium truncate">
                            {firstItem?.title || "未命名草稿"}
                          </h3>
                          {articleCount > 1 && (
                            <Badge variant="secondary" className="text-[10px]">
                              {articleCount} 篇
                            </Badge>
                          )}
                        </div>

                        {/* 摘要 */}
                        {firstItem?.digest && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                            {firstItem.digest}
                          </p>
                        )}

                        {/* 作者和时间 */}
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {firstItem?.author && (
                            <span>作者：{firstItem.author}</span>
                          )}
                          <span>更新于 {formatTimestamp(draft.update_time)}</span>
                        </div>

                        {/* 多图文预览 */}
                        {articleCount > 1 && (
                          <div className="mt-2 pt-2 border-t space-y-1">
                            {draft.content.news_item.slice(1).map((item, idx) => (
                              <p key={idx} className="text-xs text-muted-foreground">
                                ├ {truncate(item.title, 50)}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 操作按钮 */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => {
                            setPreviewDraft(draft);
                            setShowPreview(true);
                          }}
                          title="预览"
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => {
                            setPublishDraftId(draft.media_id);
                            setShowPublishConfirm(true);
                          }}
                          title="发布"
                        >
                          <Send className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            setDeleteDraftId(draft.media_id);
                            setShowDeleteConfirm(true);
                          }}
                          title="删除"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      )}

      {/* 分页 */}
      {!loading && totalCount > pageSize && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            显示 {offset + 1}-{Math.min(offset + filteredDrafts.length, totalCount)} / {totalCount}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevPage}
              disabled={offset === 0}
            >
              上一页
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNextPage}
              disabled={offset + pageSize >= totalCount}
            >
              下一页
            </Button>
          </div>
        </div>
      )}

      {/* 预览对话框 */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>草稿预览</DialogTitle>
            <DialogDescription>
              {previewDraft?.content.news_item.length || 0} 篇文章
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {previewDraft?.content.news_item.map((item, idx) => (
              <div key={idx} className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{idx + 1}</Badge>
                  <h4 className="text-sm font-medium">{item.title}</h4>
                </div>
                {item.author && (
                  <p className="text-xs text-muted-foreground">作者：{item.author}</p>
                )}
                {item.digest && (
                  <p className="text-xs text-muted-foreground">{item.digest}</p>
                )}
                {item.content_source_url && (
                  <p className="text-xs text-muted-foreground">
                    原文链接：{item.content_source_url}
                  </p>
                )}
                {item.content && (
                  <div
                    className="text-sm mt-2 prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: item.content }}
                  />
                )}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPreview(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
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
            <Button
              variant="destructive"
              onClick={handleDelete}
            >
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 发布确认对话框 */}
      <Dialog open={showPublishConfirm} onOpenChange={setShowPublishConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>确认发布</DialogTitle>
            <DialogDescription>
              发布后将推送给所有订阅用户，确定要发布这篇草稿吗？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPublishConfirm(false)}>
              取消
            </Button>
            <Button onClick={handlePublish}>
              确认发布
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
