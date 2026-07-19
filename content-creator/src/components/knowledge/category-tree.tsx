'use client';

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

  const itemStyle = (isActive: boolean): React.CSSProperties => ({
    background: isActive ? 'var(--brand-50)' : 'transparent',
    color: isActive ? 'var(--primary)' : 'var(--muted-foreground)',
    border: 'none',
    fontFamily: 'var(--font-sans)',
    fontSize: 13,
    fontWeight: 500,
  });

  const countStyle = (isActive: boolean): React.CSSProperties => ({
    fontSize: 11,
    color: isActive ? 'var(--primary)' : 'var(--muted-foreground)',
  });

  return (
    <div className="flex flex-col gap-1">
      <p
        className="eyebrow mb-3 flex items-center gap-1.5"
        style={{ fontFamily: 'var(--font-sans)', fontWeight: 600 }}
      >
        <FolderOpen size={13} strokeWidth={1.75} />
        文章分类
      </p>

      <ul className="flex flex-col gap-1">
        {/* 全部 */}
        <li>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer btn-press"
            style={itemStyle(selected === null)}
          >
            <span>全部</span>
            <span className="tabular-nums" style={countStyle(selected === null)}>
              {totalCount}
            </span>
          </button>
        </li>

        {/* 各分类 */}
        {categories.map((category) => {
          const isActive = selected === category;
          return (
            <li key={category}>
              <button
                type="button"
                onClick={() => onSelect(category)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer btn-press"
                style={itemStyle(isActive)}
              >
                <span className="truncate">{category}</span>
                <span
                  className="ml-2 shrink-0 tabular-nums"
                  style={countStyle(isActive)}
                >
                  {counts?.[category] ?? 0}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
