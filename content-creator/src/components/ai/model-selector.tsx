"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  const handleClose = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const enabledModels = models.filter((m) => m.enabled);

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="ghost"
        size="xs"
        className="gap-1 text-muted-foreground hover:text-foreground"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="max-w-[100px] truncate text-xs">
          {selectedModel?.name || "选择模型"}
        </span>
        <ChevronDown
          className={cn(
            "size-3 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </Button>

      {open && (
        <div
          className="absolute top-full right-0 mt-1 w-52 rounded-xl border border-border/60 bg-popover p-1 shadow-float z-[60] animate-in-scale"
          role="listbox"
          aria-activedescendant={selected}
        >
          <div className="max-h-[200px] overflow-y-auto">
            {enabledModels.length === 0 ? (
              <div className="px-3 py-2 text-xs text-muted-foreground">
                暂无可用模型，请在设置中启用
              </div>
            ) : (
              enabledModels.map((model) => (
                <button
                  key={model.id}
                  role="option"
                  aria-selected={model.id === selected}
                  onClick={() => {
                    onChange(model.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                    "hover:bg-accent hover:text-accent-foreground",
                    model.id === selected && "bg-primary/8 text-primary font-medium"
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
        </div>
      )}
    </div>
  );
}
