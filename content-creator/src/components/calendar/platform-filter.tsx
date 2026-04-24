'use client';

import { cn } from '@/lib/utils';
import { PLATFORMS } from '@/lib/constants/platforms';

interface PlatformFilterProps {
  selected: string | null;
  onChange: (platform: string | null) => void;
}

export function PlatformFilter({ selected, onChange }: PlatformFilterProps) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* 全部按钮 */}
      <button
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition-colors border',
          selected === null
            ? 'bg-primary text-primary-foreground border-primary'
            : 'bg-background text-foreground border-border hover:bg-muted'
        )}
        onClick={() => onChange(null)}
      >
        全部
      </button>

      {/* 各平台按钮 */}
      {PLATFORMS.map((platform) => {
        const isActive = selected === platform.code;
        return (
          <button
            key={platform.code}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition-colors border',
              isActive
                ? 'text-white border-transparent'
                : 'bg-background text-foreground border-border hover:bg-muted'
            )}
            style={
              isActive
                ? { backgroundColor: platform.color, borderColor: platform.color }
                : undefined
            }
            onClick={() => onChange(isActive ? null : platform.code)}
          >
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: isActive ? '#ffffff' : platform.color }}
            />
            {platform.name}
          </button>
        );
      })}
    </div>
  );
}
