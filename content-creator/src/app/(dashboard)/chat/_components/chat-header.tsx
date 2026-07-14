"use client";

import { Bot, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModelSelector } from "@/components/ai/model-selector";
import type { AIModel } from "@/lib/types";

interface ChatHeaderProps {
  activeModelId: string;
  models: AIModel[];
  isStreaming: boolean;
  hasMessages: boolean;
  onModelChange: (modelId: string) => void;
  onClearMessages: () => void;
}

export function ChatHeader({
  activeModelId,
  models,
  isStreaming,
  hasMessages,
  onModelChange,
  onClearMessages,
}: ChatHeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-3 md:px-8 lg:px-10 border-b border-border/60 shrink-0 bg-background/80 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div className="flex size-8 items-center justify-center rounded-lg bg-brand-50">
          <Bot className="size-4 text-primary" />
        </div>
        <div className="flex flex-col">
          <span className="eyebrow">AI Chat</span>
          <h1 className="font-display text-base font-medium leading-tight text-foreground">
            智能助手
          </h1>
        </div>
        {isStreaming && (
          <Loader2 className="size-3.5 text-primary animate-spin" />
        )}
        <ModelSelector
          selected={activeModelId}
          onChange={onModelChange}
          models={models}
        />
      </div>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onClearMessages}
        disabled={!hasMessages || isStreaming}
        aria-label="清空对话"
      >
        <Trash2 className="size-3.5" />
      </Button>
    </header>
  );
}
