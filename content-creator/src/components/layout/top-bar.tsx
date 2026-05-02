"use client";

import { usePathname } from "next/navigation";
import { Bot, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";

interface TopBarProps {
  onToggleAI: () => void;
  sidebarCollapsed: boolean;
  aiPanelOpen: boolean;
}

export function TopBar({ onToggleAI, sidebarCollapsed, aiPanelOpen }: TopBarProps) {
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/60 bg-background/80 backdrop-blur-xl px-6 transition-[padding] duration-300",
        sidebarCollapsed ? "md:pl-[88px]" : "md:pl-56"
      )}
    >
      <div className="flex items-center gap-2">
        <BreadcrumbNav pathname={pathname} />
      </div>

      <div className="flex items-center gap-2">
        <div className="relative hidden sm:block">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索..."
            className="w-56 pl-8 bg-muted/50 border-transparent focus-visible:border-border focus-visible:bg-background transition-colors"
          />
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleAI}
          className={cn(
            "transition-all duration-200",
            aiPanelOpen
              ? "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
              : "text-muted-foreground hover:text-primary hover:bg-primary/8"
          )}
        >
          <Bot className="size-5" />
          <span className="sr-only">AI 助手</span>
        </Button>
      </div>
    </header>
  );
}
