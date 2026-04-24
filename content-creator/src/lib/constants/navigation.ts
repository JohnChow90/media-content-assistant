import {
  LayoutDashboard,
  Flame,
  Lightbulb,
  Calendar,
  BookOpen,
  ClipboardList,
  Settings,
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
    href: '/dashboard/hot-topics',
    icon: Flame,
  },
  {
    label: '选题规划',
    href: '/dashboard/topics',
    icon: Lightbulb,
  },
  {
    label: '排期日历',
    href: '/dashboard/calendar',
    icon: Calendar,
  },
  {
    label: '运营宝典',
    href: '/dashboard/knowledge',
    icon: BookOpen,
  },
  {
    label: '平台规则',
    href: '/dashboard/platform-rules',
    icon: ClipboardList,
  },
  {
    label: '系统设置',
    href: '/dashboard/settings',
    icon: Settings,
  },
];
