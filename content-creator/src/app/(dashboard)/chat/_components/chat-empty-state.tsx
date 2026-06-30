"use client";

import { Bot } from "lucide-react";

export function ChatEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-4">
      <div className="size-14 rounded-2xl bg-primary/8 flex items-center justify-center">
        <Bot className="size-7 text-primary/60" />
      </div>
      <div>
        <p className="text-sm font-medium text-foreground">
          有什么可以帮助你的？
        </p>
        <p className="text-xs text-muted-foreground mt-1.5 max-w-[240px]">
          我是你的内容创作助手，可以帮你选题策划、优化标题、分析数据
        </p>
      </div>
    </div>
  );
}
