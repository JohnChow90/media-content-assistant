'use client';

import { PLATFORMS } from '@/lib/constants/platforms';
import { cn } from '@/lib/utils';

interface PlatformTabProps {
  selected: string | null;
  onChange: (platform: string | null) => void;
}

export function PlatformTab({ selected, onChange }: PlatformTabProps) {
  return (
    <div className="flex gap-2">
      <button
        onClick={() => onChange(null)}
        className={cn(
          'relative px-3 py-1.5 text-sm font-medium transition-colors rounded-md',
          selected === null
            ? 'text-foreground bg-muted'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
        )}
      >
        全部
        {selected === null && (
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-4 rounded-full bg-foreground" />
        )}
      </button>
      {PLATFORMS.map((platform) => (
        <button
          key={platform.code}
          onClick={() => onChange(platform.code)}
          className={cn(
            'relative px-3 py-1.5 text-sm font-medium transition-colors rounded-md',
            selected === platform.code
              ? 'text-foreground bg-muted'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
          )}
        >
          <span className="flex items-center gap-1.5">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: platform.color }}
            />
            {platform.name}
          </span>
          {selected === platform.code && (
            <span
              className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-4 rounded-full"
              style={{ backgroundColor: platform.color }}
            />
          )}
        </button>
      ))}
    </div>
  );
}
