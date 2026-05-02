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

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const pathname = usePathname();
  const [isChatExpanded, setIsChatExpanded] = useState(false);

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-full flex-col bg-sidebar backdrop-blur-xl border-r border-sidebar-border transition-all duration-300 ease-in-out md:flex",
        collapsed ? "w-[72px]" : "w-56",
        "max-md:hidden"
      )}
    >
      <div className="flex h-14 items-center px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold shadow-sm">
            {APP_CONFIG.name.charAt(0)}
          </div>
          <div
            className={cn(
              "flex flex-col overflow-hidden transition-opacity duration-300",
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
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-2">
        {NAV_GROUPS.map((group, groupIndex) => {
          const groupEl = (
            <div key={group.label} className={cn(groupIndex > 0 && "mt-4")}>
              {!collapsed && (
                <div className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                  {group.label}
                </div>
              )}
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isChatItem = item.href === '/chat';
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(item.href + "/")) ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(item.href) &&
                      item.href.split("/").length ===
                        pathname.split("/").length);

                  if (isChatItem && !collapsed) {
                    return (
                      <li key={item.href}>
                        <div>
                          <Link
                            href="/chat"
                            className={cn(
                              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                              isActive || isChatExpanded
                                ? "bg-primary/10 text-primary shadow-sm"
                                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            )}
                            onClick={() => setIsChatExpanded(true)}
                          >
                            <Icon
                              className={cn(
                                "size-[18px] shrink-0 transition-colors",
                                isActive || isChatExpanded ? "text-primary" : "text-muted-foreground"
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
                          <div
                            className={cn(
                              "overflow-hidden transition-all duration-200 space-y-0.5",
                              isChatExpanded ? "max-h-28 opacity-100" : "max-h-0 opacity-0"
                            )}
                          >
                            <Link
                              href="/chat"
                              className={cn(
                                "flex items-center gap-3 rounded-lg pl-8 pr-3 py-2 text-sm transition-all duration-200 relative",
                                pathname === '/chat' && !pathname.startsWith('/chat/history')
                                  ? "bg-primary/10 text-primary shadow-sm"
                                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                              )}
                            >
                              <span className="absolute left-6 w-1 h-4 bg-primary/30 rounded-full" />
                              <MessageCircle className="size-[16px] shrink-0" />
                              <span>聊天</span>
                            </Link>
                            <Link
                              href="/chat/history"
                              className={cn(
                                "flex items-center gap-3 rounded-lg pl-8 pr-3 py-2 text-sm transition-all duration-200 relative",
                                pathname === '/chat/history' || pathname.startsWith('/chat/history')
                                  ? "bg-primary/10 text-primary shadow-sm"
                                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                              )}
                            >
                              <span className="absolute left-6 w-1 h-4 bg-primary/30 rounded-full" />
                              <MessageSquare className="size-[16px] shrink-0" />
                              <span>对话记录</span>
                            </Link>
                          </div>
                        </div>
                      </li>
                    );
                  }

                  const navLink = (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                        isActive
                          ? "bg-primary/10 text-primary shadow-sm"
                          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-[18px] shrink-0 transition-colors",
                          isActive ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span
                        className={cn(
                          "truncate transition-opacity duration-300",
                          collapsed
                            ? "opacity-0 w-0 overflow-hidden"
                            : "opacity-100"
                        )}
                      >
                        {item.label}
                      </span>
                      {!collapsed && item.badge && (
                        <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold text-primary">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );

                  if (collapsed) {
                    return (
                      <li key={item.href}>
                        <Tooltip>
                          <TooltipTrigger render={navLink} />
                          <TooltipContent side="right">
                            {item.label}
                            {item.badge && (
                              <span className="ml-1 text-primary">
                                ({item.badge})
                              </span>
                            )}
                          </TooltipContent>
                        </Tooltip>
                      </li>
                    );
                  }

                  return <li key={item.href}>{navLink}</li>;
                })}
              </ul>
            </div>
          );

          return groupEl;
        })}
      </nav>

      <div className="border-t border-sidebar-border p-2">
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
