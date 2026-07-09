import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Flame,
  CalendarRange,
  FileEdit,
  Share2,
  CalendarDays,
  BookOpen,
  ShieldCheck,
  Bot,
  MessageSquareText,
  Settings,
} from "lucide-react";

export type NavItem = {
  key: string;
  label: string;
  to: string;
  icon: LucideIcon;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "概览",
    items: [
      { key: "dashboard", label: "仪表盘", to: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "内容",
    items: [
      { key: "hot-topics", label: "热点追踪", to: "/hot-topics", icon: Flame },
      { key: "topics", label: "选题规划", to: "/topics", icon: CalendarRange },
      { key: "wechat-drafts", label: "微信草稿箱", to: "/wechat-drafts", icon: FileEdit },
    ],
  },
  {
    label: "运营",
    items: [
      { key: "distribution", label: "多平台分发", to: "/distribution", icon: Share2 },
      { key: "calendar", label: "排期日历", to: "/calendar", icon: CalendarDays },
      { key: "knowledge", label: "运营宝典", to: "/knowledge", icon: BookOpen },
      { key: "platform-rules", label: "平台规则", to: "/platform-rules", icon: ShieldCheck },
    ],
  },
  {
    label: "AI",
    items: [
      { key: "chat", label: "智能助手", to: "/chat", icon: Bot },
      { key: "chat-history", label: "对话记录", to: "/chat-history", icon: MessageSquareText },
    ],
  },
  {
    label: "系统",
    items: [
      { key: "settings", label: "系统设置", to: "/settings", icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function findNavItem(pathname: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find((i) => pathname.startsWith(i.to));
}
