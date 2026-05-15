"use client";

import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

interface TopBarProps {
  sidebarCollapsed: boolean;
}

export function TopBar({ sidebarCollapsed }: TopBarProps) {
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/40 bg-background/80 backdrop-blur-xl px-6 shadow-[0_1px_0_0_oklch(0.3_0.03_265/0.02)] transition-[padding] duration-300",
        sidebarCollapsed ? "md:pl-[88px]" : "md:pl-56"
      )}
    >
      <div className="flex items-center gap-2">
        <BreadcrumbNav pathname={pathname} />
      </div>

      <div className="flex items-center gap-2">
        <div className="relative hidden sm:block group">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索..."
            className="w-56 pl-8 h-8 bg-muted/50 border-transparent focus-visible:w-72 focus-visible:border-border/80 focus-visible:bg-background focus-visible:shadow-sm transition-all duration-200"
          />
        </div>
      </div>
    </header>
  );
}
