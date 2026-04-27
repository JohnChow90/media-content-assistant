'use client';

import { Flame, Check, ExternalLink } from 'lucide-react';
import type { HotTopic } from '@/lib/types';
import { getPlatformByCode } from '@/lib/constants/platforms';
import { PlatformIcon } from '@/components/shared/platform-icon';
import { cn } from '@/lib/utils';

interface TopicCardProps {
  topic: HotTopic;
  selected: boolean;
  onToggleSelect: (id: string) => void;
}

function getHeatColor(heat: number): string {
  if (heat > 10000) return 'text-red-500';
  if (heat > 5000) return 'text-orange-500';
  if (heat > 1000) return 'text-yellow-500';
  return 'text-gray-400';
}

function formatHeat(heat: number): string {
  if (heat >= 10000) {
    return `${(heat / 10000).toFixed(1)}万`;
  }
  return heat.toLocaleString();
}

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function TopicCard({ topic, selected, onToggleSelect }: TopicCardProps) {
  const platform = getPlatformByCode(topic.platform);

  return (
    <div
      className={cn(
        'rounded-2xl border border-black/[0.06] p-5 hover:bg-black/[0.02] transition-colors cursor-pointer relative group',
        selected && 'border-l-[3px] border-l-primary bg-primary/[0.03]'
      )}
      onClick={() => onToggleSelect(topic.id)}
    >
      {/* 选中勾选圆圈 - hover 时显示 */}
      <button
        className={cn(
          'absolute top-3 right-3 size-5 rounded-full flex items-center justify-center transition-all opacity-0 group-hover:opacity-100',
          selected
            ? 'opacity-100 bg-primary text-primary-foreground'
            : 'border border-muted-foreground/30 hover:border-primary bg-white'
        )}
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect(topic.id);
        }}
        aria-label={selected ? '取消选择' : '选择'}
      >
        {selected && <Check className="size-3" />}
      </button>

      {/* 标题 */}
      <h3 className="text-[15px] font-medium leading-snug mb-1.5 line-clamp-2">
        {topic.title}
      </h3>

      {/* 摘要 */}
      <p className="text-xs text-muted-foreground line-clamp-1 mb-3">
        {topic.summary}
      </p>

      {/* 底部元信息 - 一行 */}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {/* 热度 */}
        <span
          className={cn('flex items-center gap-1 font-medium', getHeatColor(topic.heat))}
        >
          <Flame className="size-3.5" />
          {formatHeat(topic.heat)}
        </span>

        {/* 分隔符 */}
        <span className="text-black/[0.08]">|</span>

        {/* 来源 */}
        <span>{topic.source}</span>

        {/* 分隔符 */}
        <span className="text-black/[0.08]">|</span>

        {/* 平台图标 */}
        {platform && (
          <PlatformIcon platform={topic.platform} size="sm" />
        )}

        {/* 分隔符 */}
        <span className="text-black/[0.08]">|</span>

        {/* 分类 */}
        <span>{topic.category}</span>

        {/* 原文链接 */}
        {topic.url && isValidUrl(topic.url) && (
          <>
            <span className="text-black/[0.08]">|</span>
            <a
              href={topic.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline inline-flex items-center gap-0.5"
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink className="size-3" />
              原文
            </a>
          </>
        )}
      </div>
    </div>
  );
}
