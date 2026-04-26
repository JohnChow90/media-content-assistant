"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface QuickAction {
  label: string;
  prompt: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "生成选题",
    prompt:
      "请帮我根据当前热门趋势生成 5 个内容选题，要求覆盖不同平台和受众群体。",
  },
  {
    label: "优化标题",
    prompt:
      "请帮我优化以下标题，生成 5 个不同风格的备选标题（疑问式、数字式、对比式、故事式、悬念式）。",
  },
  {
    label: "内容建议",
    prompt:
      "请根据我的内容定位，给出本周的内容创作建议，包括选题方向、发布时间和互动策略。",
  },
  {
    label: "数据分析",
    prompt:
      "请帮我分析近期的内容运营数据，找出表现最好和最差的内容类型，并给出优化建议。",
  },
];

interface QuickActionsProps {
  onAction: (prompt: string) => void;
  disabled?: boolean;
}

export function QuickActions({ onAction, disabled = false }: QuickActionsProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
      <Sparkles className="size-3.5 text-muted-foreground shrink-0" />
      {QUICK_ACTIONS.map((action) => (
        <TooltipProvider key={action.label} delay={300}>
          <Tooltip>
            <TooltipTrigger
              render={<div className="inline-flex" />}
              onClick={() => onAction(action.prompt)}
            >
              <Button
                variant="outline"
                size="xs"
                disabled={disabled}
                className="shrink-0 text-xs whitespace-nowrap"
              >
                {action.label}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              {action.label}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ))}
    </div>
  );
}
