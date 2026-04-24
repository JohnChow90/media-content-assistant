import { PLATFORMS } from '@/lib/constants/platforms';
import { cn } from '@/lib/utils';

interface PlatformIconProps {
  platform: string;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

const sizeMap = {
  sm: 'size-4 text-[10px]',
  md: 'size-5 text-xs',
  lg: 'size-6 text-sm',
} as const;

const sizePxMap = {
  sm: 16,
  md: 20,
  lg: 24,
} as const;

export function PlatformIcon({
  platform,
  size = 'md',
  showName = false,
}: PlatformIconProps) {
  const config = PLATFORMS.find((p) => p.code === platform);

  const color = config?.color ?? '#6B7280';
  const name = config?.name ?? platform;
  const initial = name.charAt(0);

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-full text-white font-medium shrink-0',
          sizeMap[size]
        )}
        style={{
          backgroundColor: color,
          width: sizePxMap[size],
          height: sizePxMap[size],
          fontSize: sizePxMap[size] * 0.5,
        }}
      >
        {initial}
      </span>
      {showName && (
        <span className="text-sm text-foreground">{name}</span>
      )}
    </span>
  );
}
