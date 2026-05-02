import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
  style?: React.CSSProperties;
}

const LOGO_PATHS: Record<string, string> = {
  wechat: '/logos/wechat.svg',
  toutiao: '/logos/toutiao.svg',
  baijiahao: '/logos/baijiahao.svg',
  pengpai: '/logos/pengpai.svg',
};

function LogoImg({ code, ...props }: IconProps & { code: string }) {
  const src = LOGO_PATHS[code] || LOGO_PATHS.wechat;
  return <img src={src} alt="" width={props.size || 20} height={props.size || 20} {...props} />;
}

export function WechatIcon(props: IconProps) { return <LogoImg code="wechat" {...props} />; }
export function ToutiaoIcon(props: IconProps) { return <LogoImg code="toutiao" {...props} />; }
export function BaijiahaoIcon(props: IconProps) { return <LogoImg code="baijiahao" {...props} />; }
export function PengpaiIcon(props: IconProps) { return <LogoImg code="pengpai" {...props} />; }

export const PLATFORM_LOGO_MAP: Record<string, React.FC<IconProps>> = {
  wechat: WechatIcon,
  toutiao: ToutiaoIcon,
  baijiahao: BaijiahaoIcon,
  pengpai: PengpaiIcon,
};

export function getPlatformLogo(code: string): React.FC<IconProps> {
  return PLATFORM_LOGO_MAP[code] || WechatIcon;
}
