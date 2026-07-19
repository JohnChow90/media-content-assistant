"use client";

import { Sparkles } from "lucide-react";

interface GenerateTopicBtnProps {
  count: number;
  onGenerate: () => void;
}

export function GenerateTopicBtn({ count, onGenerate }: GenerateTopicBtnProps) {
  if (count === 0) return null;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-foreground text-background px-6 py-3 rounded-full shadow-float flex items-center gap-3 z-20">
      <span className="text-sm">已选择 {count} 个热点</span>
      <button
        onClick={onGenerate}
        className="btn-press flex items-center gap-1.5 bg-primary-foreground text-primary px-4 py-1.5 rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
      >
        <Sparkles className="size-4" />
        生成选题
      </button>
    </div>
  );
}
