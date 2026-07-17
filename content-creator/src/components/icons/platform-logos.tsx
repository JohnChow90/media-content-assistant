import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
  style?: React.CSSProperties;
}

const LOGO_PATHS: Record<string, string> = {
  wechat: '/logos/wechat.svg',
};

function LogoImg({ code, ...props }: IconProps & { code: string }) {
  const src = LOGO_PATHS[code] || LOGO_PATHS.wechat;
  // C28: 本地 SVG 矢量图，next/image 对 SVG 不做位图优化（需 dangerouslyAllowSVG），保留 <img>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={props.size || 20} height={props.size || 20} {...props} />;
}

export function WechatIcon(props: IconProps) { return <LogoImg code="wechat" {...props} />; }

export const PLATFORM_LOGO_MAP: Record<string, React.FC<IconProps>> = {
  wechat: WechatIcon,
};

export function getPlatformLogo(code: string): React.FC<IconProps> {
  return PLATFORM_LOGO_MAP[code] || WechatIcon;
}
