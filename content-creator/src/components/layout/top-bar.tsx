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
}

export function TopBar({ onToggleAI, sidebarCollapsed }: TopBarProps) {
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/[0.06] bg-white/80 backdrop-blur-xl px-4 transition-all duration-300",
        sidebarCollapsed ? "md:pl-[88px]" : "md:pl-56"
      )}
    >
      {/* 左侧：面包屑导航 */}
      <div className="flex items-center gap-2">
        <BreadcrumbNav pathname={pathname} />
      </div>

      {/* 右侧：搜索 + AI 助手 */}
      <div className="flex items-center gap-2">
        <div className="relative hidden sm:block">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索..."
            className="w-56 pl-8"
          />
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleAI}
          className="text-muted-foreground hover:text-foreground"
        >
          <Bot className="size-5" />
          <span className="sr-only">AI 助手</span>
        </Button>
      </div>
    </header>
  );
}
