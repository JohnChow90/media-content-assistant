'use client';

import { cn } from '@/lib/utils';
import { FolderOpen } from 'lucide-react';

interface CategoryTreeProps {
  categories: string[];
  selected: string | null;
  onSelect: (category: string | null) => void;
  counts?: Record<string, number>;
}

export function CategoryTree({
  categories,
  selected,
  onSelect,
  counts,
}: CategoryTreeProps) {
  const totalCount = Object.values(counts ?? {}).reduce((sum, n) => sum + n, 0);

  return (
    <div className="flex flex-col gap-1">
      <div className="mb-2 flex items-center gap-2 px-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <FolderOpen className="size-3.5" />
        分类
      </div>

      {/* 全部选项 */}
      <button
        onClick={() => onSelect(null)}
        className={cn(
          'flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
          selected === null
            ? 'bg-primary text-primary-foreground'
            : 'hover:bg-muted text-foreground'
        )}
      >
        <span>全部</span>
        <span
          className={cn(
            'text-xs tabular-nums',
            selected === null
              ? 'text-primary-foreground/70'
              : 'text-muted-foreground'
          )}
        >
          {totalCount}
        </span>
      </button>

      {/* 各分类 */}
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => onSelect(category)}
          className={cn(
            'flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
            selected === category
              ? 'bg-primary text-primary-foreground'
              : 'hover:bg-muted text-foreground'
          )}
        >
          <span className="truncate">{category}</span>
          <span
            className={cn(
              'ml-2 shrink-0 text-xs tabular-nums',
              selected === category
                ? 'text-primary-foreground/70'
                : 'text-muted-foreground'
            )}
          >
            {counts?.[category] ?? 0}
          </span>
        </button>
      ))}
    </div>
  );
}
