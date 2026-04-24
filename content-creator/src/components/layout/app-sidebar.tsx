"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-full flex-col bg-slate-900 text-slate-300 transition-all duration-300 ease-in-out md:flex",
        collapsed ? "w-16" : "w-60",
        "max-md:hidden"
      )}
    >
      {/* 品牌区域 */}
      <div className="flex h-14 items-center border-b border-slate-700/50 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
            {APP_CONFIG.name.charAt(0)}
          </div>
          <div
            className={cn(
              "flex flex-col overflow-hidden transition-opacity duration-300",
              collapsed ? "opacity-0 w-0" : "opacity-100"
            )}
          >
            <h1 className="truncate text-sm font-semibold text-white">
              {APP_CONFIG.name}
            </h1>
            <p className="truncate text-xs text-slate-400">
              {APP_CONFIG.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* 导航菜单 */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));

            const navLink = (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className="size-5 shrink-0" />
                <span
                  className={cn(
                    "truncate transition-opacity duration-300",
                    collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
                  )}
                >
                  {item.label}
                </span>
                {!collapsed && item.badge && (
                  <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-primary/20 px-1.5 text-xs text-primary">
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
                        <span className="ml-1 text-primary">({item.badge})</span>
                      )}
                    </TooltipContent>
                  </Tooltip>
                </li>
              );
            }

            return <li key={item.href}>{navLink}</li>;
          })}
        </ul>
      </nav>

      {/* 折叠切换按钮 */}
      <div className="border-t border-slate-700/50 p-2">
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          onClick={onToggle}
          className={cn(
            "w-full text-slate-400 hover:bg-white/5 hover:text-white",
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
