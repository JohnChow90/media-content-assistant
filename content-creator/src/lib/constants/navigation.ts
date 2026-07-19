import {
  LayoutDashboard,
  Flame,
  Lightbulb,
  Calendar,
  BookOpen,
  ClipboardList,
  Settings,
  FileText,
  Bot,
  Zap,
  FolderOpen,
  Share2,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: '仪表盘',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: '热点追踪',
    href: '/hot-topics',
    icon: Flame,
  },
  {
    label: '选题规划',
    href: '/topics',
    icon: Lightbulb,
  },
  {
    label: '微信草稿箱',
    href: '/wechat-drafts',
    icon: FileText,
  },
  {
    label: '排期日历',
    href: '/calendar',
    icon: Calendar,
  },
  {
    label: '运营宝典',
    href: '/knowledge',
    icon: BookOpen,
  },
  {
    label: '平台规则',
    href: '/platform-rules',
    icon: ClipboardList,
  },
  {
    label: '智能助手',
    href: '/chat',
    icon: Bot,
  },
  {
    label: '系统设置',
    href: '/settings',
    icon: Settings,
  },
];

/**
 * Pro 升级版导航项（独立分组，不影响基础版导航）
 */
export const PRO_NAV_ITEMS: NavItem[] = [
  {
    label: '自动化工作流',
    href: '/workflow',
    icon: Zap,
    badge: 'Pro',
  },
  {
    label: '多渠道分发',
    href: '/distribution',
    icon: Share2,
    badge: 'Pro',
  },
  {
    label: '草稿箱',
    href: '/drafts',
    icon: FolderOpen,
  },
];
