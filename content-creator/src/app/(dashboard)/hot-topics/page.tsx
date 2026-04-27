"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { seedData } from "@/lib/store/seed";
import { useHotTopics } from "@/lib/hooks/use-hot-topics";
import { createTopic } from "@/lib/store/topics";
import { TopicStatus, Priority } from "@/lib/constants/status";
import { getPlatformByCode } from "@/lib/constants/platforms";
import { TopicFilter } from "@/components/hot-topics/topic-filter";
import { TopicList } from "@/components/hot-topics/topic-list";
import { GenerateTopicBtn } from "@/components/hot-topics/generate-topic-btn";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Flame, Sparkles, RefreshCw } from "lucide-react";
import type { HotTopic } from "@/lib/types";
import { refreshHotTopicsFromAI } from "@/lib/store/hot-topics";

/** 根据热点话题生成选题预览 */
function generateTopicPreview(hotTopic: HotTopic) {
  const platform = getPlatformByCode(hotTopic.platform);
  return {
    title: `${hotTopic.title} -- 深度解读与创作思路`,
    description: `基于热点「${hotTopic.title}」生成选题。来源：${hotTopic.source}，热度：${hotTopic.heat.toLocaleString()}。`,
    platform: hotTopic.platform,
    platformName: platform?.name ?? hotTopic.platform,
    tags: hotTopic.tags,
    hotTopicId: hotTopic.id,
  };
}

export default function HotTopicsPage() {
  // 筛选状态
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("全部");
  const [platform, setPlatform] = useState("全部");
  const [sort, setSort] = useState("heat_desc");

  // 选择状态
  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(new Set());
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  // 初始化种子数据
  useEffect(() => {
    seedData();
  }, []);

  // 获取热点数据
  const filters = useMemo(
    () => ({
      query: search || undefined,
      category: category !== "全部" ? category : undefined,
      platform: platform !== "全部" ? platform : undefined,
    }),
    [search, category, platform]
  );

  const { topics, isLoading, mutate } = useHotTopics(filters);

  // 排序
  const sortedTopics = useMemo(() => {
    const sorted = [...topics];
    if (sort === "heat_desc") {
      sorted.sort((a, b) => b.heat - a.heat);
    } else if (sort === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return sorted;
  }, [topics, sort]);

  // 选择/取消选择
  const handleToggleSelect = useCallback((id: string) => {
    setSelectedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // 全选/取消全选
  const handleSelectAll = useCallback(() => {
    setSelectedTopics((prev) => {
      const allSelected = sortedTopics.every((t) => prev.has(t.id));
      if (allSelected) {
        return new Set();
      }
      return new Set(sortedTopics.map((t) => t.id));
    });
  }, [sortedTopics]);

  // 生成选题预览数据
  const selectedHotTopics = useMemo(
    () => topics.filter((t) => selectedTopics.has(t.id)),
    [topics, selectedTopics]
  );

  const topicPreviews = useMemo(
    () => selectedHotTopics.map(generateTopicPreview),
    [selectedHotTopics]
  );

  // 确认生成选题
  const handleConfirmGenerate = useCallback(() => {
    for (const preview of topicPreviews) {
      createTopic({
        title: preview.title,
        description: preview.description,
        status: TopicStatus.Idea,
        priority: Priority.High,
        platform: preview.platform,
        tags: preview.tags,
        hotTopicId: preview.hotTopicId,
        content: "",
      });
    }
    setSelectedTopics(new Set());
    setShowGenerateDialog(false);
  }, [topicPreviews]);

  // 打开生成对话框
  const handleOpenGenerateDialog = useCallback(() => {
    if (selectedTopics.size > 0) {
      setShowGenerateDialog(true);
    }
  }, [selectedTopics]);

  // AI 刷新热点
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setRefreshError(null);
    try {
      await refreshHotTopicsFromAI();
      mutate();
    } catch (err) {
      setRefreshError(err instanceof Error ? err.message : "刷新热点失败");
    } finally {
      setRefreshing(false);
    }
  }, [mutate]);

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <div className="flex items-center gap-2">
          <Flame className="size-5 text-orange-500" />
          <h1 className="text-xl font-semibold">热点追踪</h1>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          实时追踪各平台热点话题
        </p>
      </div>

      {/* 操作栏 */}
      <div className="flex items-center justify-between">
        <div />
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`size-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? '刷新中...' : '刷新热点'}
        </Button>
      </div>
      {refreshError && (
        <div className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">
          {refreshError}
        </div>
      )}

      {/* 筛选栏 */}
      <TopicFilter
        search={search}
        onSearchChange={setSearch}
        category={category}
        onCategoryChange={setCategory}
        platform={platform}
        onPlatformChange={setPlatform}
        sort={sort}
        onSortChange={setSort}
      />

      {/* 话题列表 */}
      <TopicList
        topics={sortedTopics}
        selectedIds={selectedTopics}
        onToggleSelect={handleToggleSelect}
        onSelectAll={handleSelectAll}
        loading={isLoading}
      />

      {/* 浮动生成按钮 */}
      <GenerateTopicBtn
        count={selectedTopics.size}
        onGenerate={handleOpenGenerateDialog}
      />

      {/* 生成选题对话框 */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              生成选题
            </DialogTitle>
            <DialogDescription>
              已选择 {topicPreviews.length} 个热点，将基于这些热点生成选题创意
            </DialogDescription>
          </DialogHeader>

          {/* 预览列表 */}
          <div className="space-y-3 py-2">
            {topicPreviews.map((preview, index) => (
              <div
                key={index}
                className="rounded-lg border p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-medium leading-snug">
                    {preview.title}
                  </h4>
                  <span className="shrink-0 text-[10px] text-muted-foreground bg-muted rounded px-1.5 py-0.5">
                    {preview.platformName}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {preview.description}
                </p>
                <div className="flex flex-wrap gap-1">
                  {preview.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] text-muted-foreground bg-muted rounded px-1.5 py-0.5"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>
              取消
            </Button>
            <Button onClick={handleConfirmGenerate}>
              <Sparkles className="size-4" />
              确认生成 {topicPreviews.length} 个选题
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
