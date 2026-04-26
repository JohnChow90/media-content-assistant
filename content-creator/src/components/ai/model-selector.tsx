"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { AIModel } from "@/lib/types";

interface ModelSelectorProps {
  selected: string;
  onChange: (modelId: string) => void;
  models: AIModel[];
}

export function ModelSelector({
  selected,
  onChange,
  models,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedModel = models.find((m) => m.id === selected);

  // 点击外部关闭下拉菜单
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  const enabledModels = models.filter((m) => m.enabled);

  return (
    <div ref={containerRef} className="relative">
      <TooltipProvider delay={300}>
        <Tooltip>
          <TooltipTrigger
            render={<div className="inline-flex" />}
            onClick={() => setOpen(!open)}
          >
            <Button
              variant="ghost"
              size="xs"
              className="gap-1 text-muted-foreground hover:text-foreground"
            >
              <span className="max-w-[100px] truncate text-xs">
                {selectedModel?.name || "选择模型"}
              </span>
              <ChevronDown
                className={cn(
                  "size-3 transition-transform",
                  open && "rotate-180"
                )}
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            切换 AI 模型
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* 下拉菜单 */}
      {open && (
        <div className="absolute bottom-full left-0 mb-1 w-52 rounded-lg border bg-popover p-1 shadow-md z-50">
          {enabledModels.length === 0 ? (
            <div className="px-3 py-2 text-xs text-muted-foreground">
              暂无可用模型，请在设置中启用
            </div>
          ) : (
            enabledModels.map((model) => (
              <button
                key={model.id}
                onClick={() => {
                  onChange(model.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                  "hover:bg-accent hover:text-accent-foreground",
                  model.id === selected && "bg-accent text-accent-foreground"
                )}
              >
                <span className="flex-1 text-left truncate">
                  {model.name}
                </span>
                <span className="text-[11px] text-muted-foreground capitalize">
                  {model.provider}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
