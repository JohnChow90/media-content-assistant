"use client";

import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMemo } from "react";

interface QuickAction {
  label: string;
  prompt: string;
}

interface QuickActionsProps {
  onAction: (prompt: string) => void;
  disabled?: boolean;
}

/** 根据当前页面返回对应的快捷操作列表 */
function getActionsForPage(pathname: string): QuickAction[] {
  const common: QuickAction[] = [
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
  ];

  const pageSpecific: Record<string, QuickAction[]> = {
    "/hot-topics": [
      {
        label: "分析热点",
        prompt:
          "请分析当前热点话题的趋势，给出哪些值得深入解读的方向，以及适合哪些平台发布。",
      },
      {
        label: "生成选题",
        prompt:
          "请根据当前页面展示的热点话题，生成 5 个适合不同平台的内容选题，每个选题附上创作方向和目标受众。",
      },
    ],
    "/topics": [
      {
        label: "优化选题",
        prompt:
          "请帮我优化已有的选题，给出更具吸引力的标题和内容方向建议。",
      },
      {
        label: "内容建议",
        prompt:
          "请根据我的选题列表，给出本周的内容创作建议，包括选题优先级排序和发布时间策略。",
      },
    ],
    "/calendar": [
      {
        label: "排期建议",
        prompt:
          "请根据当前排期情况，给出最佳发布时间建议，分析各平台不同时间段的流量特点。",
      },
    ],
    "/platform-rules": [
      {
        label: "规则解读",
        prompt:
          "请帮我解读当前展示的平台运营规则，总结关键要点和常见违规风险。",
      },
    ],
    "/knowledge": [
      {
        label: "学习建议",
        prompt:
          "请根据我当前浏览的知识库内容，推荐进一步学习的方向和实践建议。",
      },
    ],
  };

  const specific = pageSpecific[pathname] || [];
  return [...common, ...specific];
}

export function QuickActions({ onAction, disabled = false }: QuickActionsProps) {
  const pathname = usePathname();
  const actions = useMemo(() => getActionsForPage(pathname), [pathname]);

  if (actions.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
      <Sparkles className="size-3.5 text-muted-foreground shrink-0" />
      {actions.map((action, index) => (
        <TooltipProvider key={`${action.label}-${index}`} delay={300}>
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
