import type { Platform } from '../types';

export const PLATFORMS: Platform[] = [
  {
    code: 'wechat',
    name: '微信公众号',
    color: '#07C160',
    icon: 'MessageCircle',
    description: '微信公众号内容创作与发布平台',
    enabled: true,
  },
  {
    code: 'toutiao',
    name: '今日头条',
    color: '#FF0000',
    icon: 'Newspaper',
    description: '今日头条资讯内容分发平台',
    enabled: true,
  },
  {
    code: 'baijiahao',
    name: '百家号',
    color: '#2932E1',
    icon: 'PenTool',
    description: '百度百家号内容创作平台',
    enabled: true,
  },
  {
    code: 'pengpai',
    name: '企鹅号',
    color: '#FF6A00',
    icon: 'Bird',
    description: '腾讯企鹅号内容分发平台',
    enabled: true,
  },
];

export function getPlatformByCode(code: string): Platform | undefined {
  return PLATFORMS.find((p) => p.code === code);
}
