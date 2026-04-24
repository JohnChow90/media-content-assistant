"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp } from "lucide-react";
import type { HotTopic } from "@/lib/types";
import { TopicCard } from "./topic-card";

interface TopicListProps {
  topics: HotTopic[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  loading: boolean;
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-xl border p-4 space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-12 rounded-full" />
          </div>
          <div className="flex gap-1">
            <Skeleton className="h-4 w-10 rounded" />
            <Skeleton className="h-4 w-10 rounded" />
            <Skeleton className="h-4 w-10 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <TrendingUp className="size-12 mb-4 opacity-30" />
      <p className="text-sm font-medium">暂无热点数据</p>
      <p className="text-xs mt-1">试试调整筛选条件，或稍后再来查看</p>
    </div>
  );
}

export function TopicList({
  topics,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  loading,
}: TopicListProps) {
  if (loading) {
    return <LoadingSkeleton />;
  }

  if (topics.length === 0) {
    return <EmptyState />;
  }

  const allSelected = topics.length > 0 && topics.every((t) => selectedIds.has(t.id));

  return (
    <div className="space-y-3">
      {/* 全选按钮 */}
      <div className="flex items-center gap-2">
        <button
          className="text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-2 hover:underline"
          onClick={onSelectAll}
        >
          {allSelected ? "取消全选" : "全选"}
        </button>
        <span className="text-xs text-muted-foreground">
          共 {topics.length} 条热点
        </span>
      </div>

      {/* 卡片网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {topics.map((topic) => (
          <TopicCard
            key={topic.id}
            topic={topic}
            selected={selectedIds.has(topic.id)}
            onToggleSelect={onToggleSelect}
          />
        ))}
      </div>
    </div>
  );
}
