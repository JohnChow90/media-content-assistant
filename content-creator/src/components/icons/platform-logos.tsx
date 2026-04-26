import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
  style?: React.CSSProperties;
}

// 微信公众号 Logo - 绿色气泡图标
export function WechatIcon({ className, size = 20, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" style={style}>
      <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05a6.127 6.127 0 0 1-.253-1.795c0-3.8 3.503-6.874 7.82-6.874.276 0 .543.027.811.05C16.86 4.53 13.142 2.188 8.691 2.188zm-2.6 4.17a1.115 1.115 0 1 1 0 2.23 1.115 1.115 0 0 1 0-2.23zm5.2 0a1.115 1.115 0 1 1 0 2.23 1.115 1.115 0 0 1 0-2.23z"/>
      <path d="M23.503 14.184c0-3.38-3.235-6.12-7.228-6.12-3.992 0-7.228 2.74-7.228 6.12 0 3.38 3.236 6.12 7.228 6.12.856 0 1.68-.126 2.452-.354a.724.724 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.047c.134 0 .24-.11.24-.245 0-.06-.024-.118-.04-.177l-.325-1.233a.49.49 0 0 1 .178-.554C22.503 17.707 23.503 16.04 23.503 14.184zm-9.6-1.03a.93.93 0 1 1 0-1.86.93.93 0 0 1 0 1.86zm4.744 0a.93.93 0 1 1 0-1.86.93.93 0 0 1 0 1.86z"/>
    </svg>
  );
}

// 今日头条 Logo - 红色图标
export function ToutiaoIcon({ className, size = 20, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" style={style}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 13.2h-2.4V8.4h2.4v6.8zm-3.6 0h-2.4V6h2.4v9.2zm-3.6 0H6.68V10.4h2.76v4.8z"/>
    </svg>
  );
}

// 百家号 Logo - 蓝色图标
export function BaijiahaoIcon({ className, size = 20, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" style={style}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.82v-1.91c-3.18-.36-5.59-2.14-5.59-4.34h3.18c.15 1.04 1.14 1.86 2.41 1.86s2.26-.82 2.41-1.86h3.18c0 2.2-2.41 3.98-5.59 4.34h2.82zm-1.41-4.34c-1.33 0-2.41-.72-2.41-1.6h4.82c0 .88-1.08 1.6-2.41 1.6zm4.5-2.75H7.5V8.5h9v2.5z"/>
    </svg>
  );
}

// 企鹅号 Logo - 橙色图标
export function PengpaiIcon({ className, size = 20, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" style={style}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14c-2.76 0-5-2.24-5-5h10c0 2.76-2.24 5-5 5z"/>
    </svg>
  );
}

// 平台 Logo 映射
export const PLATFORM_LOGO_MAP: Record<string, React.FC<IconProps>> = {
  wechat: WechatIcon,
  toutiao: ToutiaoIcon,
  baijiahao: BaijiahaoIcon,
  pengpai: PengpaiIcon,
};

// 获取平台 Logo 组件
export function getPlatformLogo(code: string): React.FC<IconProps> {
  return PLATFORM_LOGO_MAP[code] || WechatIcon;
}
