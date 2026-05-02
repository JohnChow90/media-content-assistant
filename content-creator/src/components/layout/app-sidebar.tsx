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

const NAV_GROUPS = [
  { label: "概览", items: NAV_ITEMS.slice(0, 1) },
  { label: "内容", items: NAV_ITEMS.slice(1, 4) },
  { label: "运营", items: NAV_ITEMS.slice(4, 7) },
  { label: "系统", items: NAV_ITEMS.slice(7) },
];

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const pathname = usePathname();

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
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(item.href + "/")) ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(item.href) &&
                      item.href.split("/").length ===
                        pathname.split("/").length);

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
