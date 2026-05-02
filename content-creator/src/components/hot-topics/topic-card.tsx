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
  if (heat > 10000) return 'text-chart-5';
  if (heat > 5000) return 'text-warning';
  if (heat > 1000) return 'text-chart-4';
  return 'text-muted-foreground';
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
        'rounded-2xl border border-border/60 p-5 transition-all duration-200 cursor-pointer relative group shadow-card hover:shadow-card-hover',
        selected
          ? 'border-primary/30 bg-primary/[0.03] ring-1 ring-primary/20'
          : 'hover:bg-muted/20'
      )}
      onClick={() => onToggleSelect(topic.id)}
    >
      <button
        className={cn(
          'absolute top-3 right-3 size-5 rounded-full flex items-center justify-center transition-all duration-200 opacity-0 group-hover:opacity-100',
          selected
            ? 'opacity-100 bg-primary text-primary-foreground shadow-sm'
            : 'border border-border hover:border-primary bg-card'
        )}
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect(topic.id);
        }}
        aria-label={selected ? '取消选择' : '选择'}
      >
        {selected && <Check className="size-3" />}
      </button>

      <h3 className="text-[15px] font-medium leading-snug mb-1.5 line-clamp-2">
        {topic.title}
      </h3>

      <p className="text-xs text-muted-foreground line-clamp-1 mb-3">
        {topic.summary}
      </p>

      <div className="flex items-center gap-2.5 text-xs text-muted-foreground flex-wrap">
        <span
          className={cn('flex items-center gap-1 font-medium', getHeatColor(topic.heat))}
        >
          <Flame className="size-3.5" />
          {formatHeat(topic.heat)}
        </span>

        <span className="text-border">·</span>

        <span>{topic.source}</span>

        <span className="text-border">·</span>

        {platform && (
          <PlatformIcon platform={topic.platform} size="sm" />
        )}

        <span className="text-border">·</span>

        <span>{topic.category}</span>

        {topic.url && isValidUrl(topic.url) && (
          <>
            <span className="text-border">·</span>
            <a
              href={topic.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline inline-flex items-center gap-0.5 font-medium"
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
