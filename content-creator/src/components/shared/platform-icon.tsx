import { PLATFORMS } from '@/lib/constants/platforms';
import { WechatIcon, ToutiaoIcon, BaijiahaoIcon, PengpaiIcon } from '@/components/icons/platform-logos';
import type { ComponentType } from 'react';

interface PlatformIconProps {
  platform: string;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
}

const sizePxMap = {
  sm: 14,
  md: 18,
  lg: 22,
} as const;

const PLATFORM_LOGO_COMPONENTS: Record<string, ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>> = {
  wechat: WechatIcon,
  toutiao: ToutiaoIcon,
  baijiahao: BaijiahaoIcon,
  pengpai: PengpaiIcon,
};

export function PlatformIcon({
  platform,
  size = 'md',
  showName = false,
}: PlatformIconProps) {
  const config = PLATFORMS.find((p) => p.code === platform);
  const color = config?.color ?? '#6B7280';
  const name = config?.name ?? platform;
  const LogoComponent = PLATFORM_LOGO_COMPONENTS[platform];

  return (
    <span className="inline-flex items-center gap-1.5">
      {LogoComponent ? (
        <LogoComponent
          size={sizePxMap[size]}
          className="shrink-0"
          style={{ color }}
        />
      ) : (
        <span
          className="inline-flex items-center justify-center rounded-full text-white font-medium shrink-0"
          style={{
            backgroundColor: color,
            width: sizePxMap[size],
            height: sizePxMap[size],
            fontSize: sizePxMap[size] * 0.5,
          }}
        >
          {name.charAt(0)}
        </span>
      )}
      {showName && (
        <span className="text-sm text-foreground">{name}</span>
      )}
    </span>
  );
}
