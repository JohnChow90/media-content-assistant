"use client";

import { Badge } from "@/components/ui/badge";
import { Flame, ExternalLink, Check } from "lucide-react";
import type { HotTopic } from "@/lib/types";
import { getPlatformByCode } from "@/lib/constants/platforms";
import { cn } from "@/lib/utils";

interface TopicCardProps {
  topic: HotTopic;
  selected: boolean;
  onToggleSelect: (id: string) => void;
}

function getHeatColor(heat: number): string {
  if (heat > 10000) return "text-red-500";
  if (heat > 5000) return "text-orange-500";
  if (heat > 1000) return "text-yellow-500";
  return "text-gray-400";
}

function formatHeat(heat: number): string {
  if (heat >= 10000) {
    return `${(heat / 10000).toFixed(1)}万`;
  }
  return heat.toLocaleString();
}

export function TopicCard({ topic, selected, onToggleSelect }: TopicCardProps) {
  const platform = getPlatformByCode(topic.platform);

  return (
    <div
      className={cn(
        "rounded-xl border p-4 hover:shadow-md transition cursor-pointer relative",
        selected && "ring-2 ring-primary border-primary"
      )}
      onClick={() => onToggleSelect(topic.id)}
    >
      {/* 选中复选框 */}
      <button
        className={cn(
          "absolute top-3 left-3 size-5 rounded border-2 flex items-center justify-center transition-colors",
          selected
            ? "bg-primary border-primary text-primary-foreground"
            : "border-muted-foreground/30 hover:border-primary"
        )}
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect(topic.id);
        }}
        aria-label={selected ? "取消选择" : "选择"}
      >
        {selected && <Check className="size-3" />}
      </button>

      {/* 标题 */}
      <h3 className="font-medium text-sm leading-snug ml-8 mb-2 line-clamp-2">
        {topic.title}
      </h3>

      {/* 摘要 */}
      <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
        {topic.summary}
      </p>

      {/* 底部信息 */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          {/* 热度 */}
          <span
            className={cn("flex items-center gap-1 text-xs font-medium", getHeatColor(topic.heat))}
          >
            <Flame className="size-3.5" />
            {formatHeat(topic.heat)}
          </span>

          {/* 来源 */}
          <span className="text-xs text-muted-foreground">{topic.source}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* 分类标签 */}
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
            {topic.category}
          </Badge>

          {/* 平台标签 */}
          {platform && (
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0"
              style={{ borderColor: platform.color, color: platform.color }}
            >
              {platform.name}
            </Badge>
          )}
        </div>
      </div>

      {/* 标签 */}
      {topic.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {topic.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[10px] text-muted-foreground bg-muted rounded px-1.5 py-0.5"
            >
              {tag}
            </span>
          ))}
          {topic.tags.length > 3 && (
            <span className="text-[10px] text-muted-foreground">
              +{topic.tags.length - 3}
            </span>
          )}
        </div>
      )}

      {/* 查看原文链接 */}
      {topic.url && (
        <a
          href={topic.url}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-3 right-3 text-muted-foreground hover:text-primary transition-colors"
          onClick={(e) => e.stopPropagation()}
          aria-label="查看原文"
        >
          <ExternalLink className="size-3.5" />
        </a>
      )}
    </div>
  );
}
