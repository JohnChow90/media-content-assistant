"use client";

import { Bot } from "lucide-react";

export function ChatEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-4 py-16">
      <div className="size-16 rounded-2xl bg-brand-50 flex items-center justify-center">
        <Bot className="size-8 text-primary" />
      </div>
      <div className="space-y-2">
        <p className="eyebrow">智能助手</p>
        <p className="font-display text-xl text-foreground">
          有什么可以帮助你的？
        </p>
        <p className="font-serif text-sm text-muted-foreground max-w-[280px] leading-relaxed">
          我是你的内容创作助手，可以帮你选题策划、优化标题、分析数据
        </p>
      </div>
    </div>
  );
}
