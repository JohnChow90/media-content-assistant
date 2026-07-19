"use client";

import { usePathname } from "next/navigation";
import { Sparkles, Wand2 } from "lucide-react";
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
  /**
   * send：直接发送给 AI（默认）
   * enhance：提示词增强，把输入框当前内容扩写后回填，不直接发送
   */
  mode?: "send" | "enhance";
}

interface QuickActionsProps {
  /**
   * 点击快捷操作时的回调
   * @param prompt 该 action 的 prompt（enhance 模式下为空字符串，实际取输入框值）
   * @param mode 执行模式，默认 'send'
   */
  onAction: (prompt: string, mode?: "send" | "enhance") => void;
  disabled?: boolean;
}

/** 根据当前页面返回对应的快捷操作列表 */
function getActionsForPage(pathname: string): QuickAction[] {
  const common: QuickAction[] = [
    {
      label: "优化提问",
      // enhance 模式下 prompt 不用，实际取输入框当前值
      prompt: "",
      mode: "enhance",
    },
    {
      label: "生成选题",
      prompt:
        "请调用 getHotTopics 工具获取当前热点，然后根据热点趋势调用 createTopics 工具生成 5 个内容选题，覆盖不同受众群体。每个选题需要包含标题、描述和平台。",
    },
    {
      label: "优化标题",
      prompt:
        "请先调用 getTopics 工具查看我当前的选题，然后为每个选题优化标题，给出 5 个不同风格的备选标题（疑问式、数字式、对比式、故事式、悬念式）。",
    },
  ];

  const pageSpecific: Record<string, QuickAction[]> = {
    "/hot-topics": [
      {
        label: "分析热点",
        prompt:
          "请调用 getHotTopics 工具获取当前热点话题数据，分析趋势，给出哪些值得深入解读的方向，以及适合哪些平台发布。",
      },
      {
        label: "热点转选题",
        prompt:
          "请调用 getHotTopics 工具获取当前热点，然后调用 createTopics 工具将最有价值的热点转化为 5 个内容选题，每个选题附上创作方向和目标受众。",
      },
    ],
    "/topics": [
      {
        label: "选题分析",
        prompt:
          "请调用 getTopics 工具获取我的选题列表，分析选题质量和覆盖面，给出优化建议和本周创作优先级排序。",
      },
      {
        label: "排期规划",
        prompt:
          "请调用 getTopics 工具获取待发布的选题，然后调用 createSchedule 工具为高优先级选题安排本周的发布排期。",
      },
    ],
    "/calendar": [
      {
        label: "排期分析",
        prompt:
          "请调用 getSchedules 工具获取当前排期数据，分析排期密度和时间分布，给出最佳发布时间建议。",
      },
    ],
    "/platform-rules": [
      {
        label: "规则解读",
        prompt:
          "请调用 getPlatformRules 工具获取平台运营规则，帮我总结关键要点和常见违规风险。",
      },
    ],
    "/knowledge": [
      {
        label: "学习建议",
        prompt:
          "请调用 getKnowledge 工具获取知识库文章列表，根据内容推荐进一步学习的方向和实践建议。",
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
      {actions.map((action, index) => {
        const isEnhance = action.mode === "enhance";
        return (
          <TooltipProvider key={`${action.label}-${index}`} delay={300}>
            <Tooltip>
              <TooltipTrigger
                render={<div className="inline-flex" />}
                onClick={() => onAction(action.prompt, action.mode)}
              >
                <Button
                  variant={isEnhance ? "secondary" : "outline"}
                  size="xs"
                  disabled={disabled}
                  className="shrink-0 text-xs whitespace-nowrap"
                >
                  {isEnhance && <Wand2 className="size-3 mr-1" />}
                  {action.label}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                {isEnhance ? "把输入框的提问扩写得更具体清晰" : action.label}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })}
    </div>
  );
}
