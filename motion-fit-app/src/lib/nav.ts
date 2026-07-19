import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Flame,
  Lightbulb,
  FileText,
  Calendar,
  BookOpen,
  ClipboardList,
  Bot,
  Settings,
} from "lucide-react";

export interface NavItem {
  key: string;
  label: string;
  path: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { key: "dashboard", label: "仪表盘", path: "/dashboard", icon: LayoutDashboard },
  { key: "hot-topics", label: "热点追踪", path: "/hot-topics", icon: Flame },
  { key: "topics", label: "选题规划", path: "/topics", icon: Lightbulb },
  { key: "wechat-drafts", label: "微信草稿箱", path: "/wechat-drafts", icon: FileText },
  { key: "calendar", label: "排期日历", path: "/calendar", icon: Calendar },
  { key: "knowledge", label: "运营宝典", path: "/knowledge", icon: BookOpen },
  { key: "platform-rules", label: "平台规则", path: "/platform-rules", icon: ClipboardList },
  { key: "chat", label: "智能助手", path: "/chat", icon: Bot },
  { key: "settings", label: "系统设置", path: "/settings", icon: Settings },
];

/** 面包屑名映射（首页 > 当前页） */
export const breadcrumbMap: Record<string, string> = Object.fromEntries(
  navItems.map((n) => [n.key, n.label])
);
