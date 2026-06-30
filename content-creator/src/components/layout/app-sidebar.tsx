"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, MessageSquare, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_CONFIG } from "@/lib/config";
import { NAV_ITEMS } from "@/lib/constants/navigation";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const NAV_GROUPS = [
  { label: "概览", items: NAV_ITEMS.slice(0, 1) },
  { label: "内容", items: NAV_ITEMS.slice(1, 4) },
  { label: "运营", items: NAV_ITEMS.slice(4, 7) },
  { label: "AI", items: NAV_ITEMS.slice(7, 8) },
  { label: "系统", items: NAV_ITEMS.slice(8) },
];

function NavLink({
  href,
  icon: Icon,
  label,
  badge,
  collapsed,
  isActive,
  hasSubmenu,
  onSubmenuToggle,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: string | number;
  collapsed: boolean;
  isActive: boolean;
  hasSubmenu?: boolean;
  onSubmenuToggle?: () => void;
}) {
  const content = (
    <Link
      href={href}
      className={cn(
        "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
        isActive
          ? "text-primary"
          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      {/* Active indicator bar */}
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-full bg-primary shadow-[0_0_8px_0] shadow-primary/50 animate-pulse-soft" />
      )}

      <Icon
        className={cn(
          "size-[18px] shrink-0 transition-all duration-200",
          isActive
            ? "text-primary drop-shadow-[0_0_6px_var(--color-primary)/0.3]"
            : "text-muted-foreground group-hover:text-sidebar-foreground"
        )}
      />
      <span
        className={cn(
          "truncate transition-opacity duration-200",
          collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
        )}
      >
        {label}
      </span>
      {!collapsed && badge && (
        <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-primary/12 px-1.5 text-[10px] font-semibold text-primary">
          {badge}
        </span>
      )}
      {hasSubmenu && !collapsed && (
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onSubmenuToggle?.(); }}
          className="shrink-0 p-0.5 rounded hover:bg-primary/8 transition-colors"
        >
          {false ? (
            <ChevronUp className="size-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-4 text-muted-foreground" />
          )}
        </button>
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <li>
        <Tooltip>
          <TooltipTrigger render={content} />
          <TooltipContent side="right">
            {label}
            {badge && <span className="ml-1 text-primary">({badge})</span>}
          </TooltipContent>
        </Tooltip>
      </li>
    );
  }

  return <li>{content}</li>;
}

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const pathname = usePathname();
  const [isChatExpanded, setIsChatExpanded] = useState(false);

  const isActive = (href: string) =>
    pathname === href ||
    (href !== "/dashboard" && pathname.startsWith(href + "/")) ||
    (href !== "/dashboard" &&
      pathname.startsWith(href) &&
      href.split("/").length === pathname.split("/").length);

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-full flex-col bg-sidebar backdrop-blur-xl border-r border-sidebar-border transition-all duration-350 ease-out md:flex",
        collapsed ? "w-[72px]" : "w-56",
        "max-md:hidden"
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center gap-3 px-4">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold shadow-sm">
          {APP_CONFIG.name.charAt(0)}
        </div>
        <div
          className={cn(
            "flex flex-col overflow-hidden transition-all duration-200",
            collapsed ? "opacity-0 w-0" : "opacity-100"
          )}
        >
          <h1 className="truncate text-sm font-semibold text-sidebar-foreground">
            {APP_CONFIG.name}
          </h1>
          <p className="truncate text-xs text-muted-foreground">
            {APP_CONFIG.subtitle}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 scrollbar-thin">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.label} className={cn(groupIndex > 0 && "mt-4")}>
            {!collapsed && (
              <div className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/50">
                {group.label}
              </div>
            )}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isChatItem = item.href === '/chat';

                if (isChatItem && !collapsed) {
                  const isChatActive = isActive('/chat') || isChatExpanded;
                  return (
                    <li key={item.href}>
                      <div>
                        <Link
                          href="/chat"
                          className={cn(
                            "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                            isChatActive
                              ? "text-primary"
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          )}
                          onClick={() => setIsChatExpanded(true)}
                        >
                          {isChatActive && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-full bg-primary shadow-[0_0_8px_0] shadow-primary/50 animate-pulse-soft" />
                          )}
                          <Icon
                            className={cn(
                              "size-[18px] shrink-0 transition-all duration-200",
                              isChatActive
                                ? "text-primary drop-shadow-[0_0_6px_var(--color-primary)/0.3]"
                                : "text-muted-foreground group-hover:text-sidebar-foreground"
                            )}
                          />
                          <span className="truncate flex-1 text-left">
                            {item.label}
                          </span>
                          <button
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsChatExpanded(!isChatExpanded); }}
                            className="shrink-0 p-0.5 rounded hover:bg-primary/8 transition-colors"
                          >
                            {isChatExpanded ? (
                              <ChevronUp className="size-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="size-4 text-muted-foreground" />
                            )}
                          </button>
                        </Link>

                        {/* Submenu */}
                        <div
                          className={cn(
                            "overflow-hidden transition-all duration-200 space-y-0.5",
                            isChatExpanded ? "max-h-28 opacity-100" : "max-h-0 opacity-0"
                          )}
                        >
                          {[
                            { href: '/chat', label: '聊天', icon: MessageCircle },
                            { href: '/chat/history', label: '对话记录', icon: MessageSquare },
                          ].map((sub) => {
                            const subActive = pathname === sub.href || pathname.startsWith(sub.href + '/');
                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                className={cn(
                                  "group relative flex items-center gap-3 rounded-lg pl-9 pr-3 py-[7px] text-sm transition-all duration-200",
                                  subActive
                                    ? "text-primary bg-primary/6"
                                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                )}
                              >
                                {subActive && (
                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-0.5 rounded-full bg-primary/60" />
                                )}
                                <sub.icon className="size-[15px] shrink-0" />
                                <span>{sub.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </li>
                  );
                }

                return (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    icon={item.icon}
                    label={item.label}
                    badge={item.badge}
                    collapsed={collapsed}
                    isActive={isActive(item.href)}
                  />
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Collapse toggle */}
      <div className="border-t border-sidebar-border/60 p-2">
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          onClick={onToggle}
          className={cn(
            "w-full text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors",
            collapsed ? "justify-center" : "justify-start"
          )}
        >
          {collapsed ? (
            <ChevronRight className="size-4" />
          ) : (
            <>
              <ChevronLeft className="size-4" />
              <span className="truncate">收起侧栏</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
