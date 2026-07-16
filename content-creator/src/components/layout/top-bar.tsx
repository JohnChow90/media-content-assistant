"use client";

import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";

interface TopBarProps {
  sidebarCollapsed: boolean;
}

export function TopBar({ sidebarCollapsed }: TopBarProps) {
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background px-6 transition-[padding] duration-300",
        sidebarCollapsed ? "md:pl-[88px]" : "md:pl-56"
      )}
    >
      <div className="flex items-center gap-2">
        <BreadcrumbNav pathname={pathname} />
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden sm:block group">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索..."
            className="w-56 pl-8 h-8 rounded-lg bg-muted border-transparent text-sm focus-visible:w-72 focus-visible:border-border focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-ring/20 transition-all duration-200"
          />
        </div>
        <ThemeToggle />
        <div
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold"
          title="个人账户"
        >
          P
        </div>
      </div>
    </header>
  );
}
