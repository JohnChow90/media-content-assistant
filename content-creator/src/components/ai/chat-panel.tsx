"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { X, Trash2, Loader2, Bot, Check, XCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { getAISettings, setActiveModel } from "@/lib/store/ai-settings";
import type { AIChatMessage, AIModel } from "@/lib/types";
import { ChatMessage } from "./chat-message";
import { ChatInput } from "./chat-input";
import { ModelSelector } from "./model-selector";
import { QuickActions } from "./quick-actions";
import { getPageContextData } from "@/lib/ai/page-context";
import {
  confirmAndExecute,
  isWriteTool,
} from "@/lib/ai/tools";

interface ChatPanelProps {
  open: boolean;
  onClose: () => void;
}

interface ToolCallInfo {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: "pending" | "executing" | "confirmed" | "rejected" | "done";
  requiresConfirmation: boolean;
  result?: string;
}

interface ConfirmationDialog {
  toolCall: ToolCallInfo;
  onConfirm: () => void;
  onReject: () => void;
}

export function ChatPanel({ open, onClose }: ChatPanelProps) {
  const pathname = usePathname();
  const initialSettings = getAISettings();
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModelId, setActiveModelId] = useState<string>(initialSettings.activeModelId);
  const [models, setModels] = useState<AIModel[]>(initialSettings.models);
  const [pendingConfirmation, setPendingConfirmation] = useState<ConfirmationDialog | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, pendingConfirmation]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleModelChange = useCallback((modelId: string) => {
    setActiveModelId(modelId);
    try {
      setActiveModel(modelId);
      const settings = getAISettings();
      setModels(settings.models);
    } catch {
      // 静默处理
    }
  }, []);

  /**
   * 工具调用主循环：
   * 1. 调用 API（非流式，启用 tools）
   * 2. 如果返回 tool_calls，展示并处理（读工具直接执行，写工具弹确认框）
   * 3. 把工具结果传回 API
   * 4. 重复直到模型返回纯文本回复
   */
  async function processToolCallLoop(
    chatMessages: { role: string; content: string }[],
    modelId: string,
    providerName: string,
    currentModel: AIModel | undefined,
    pageContextStr: string | undefined,
    assistantId: string,
    abortController: AbortController,
  ) {
    let currentMessages = [...chatMessages];
    const maxRounds = 10;
    let round = 0;

    while (round < maxRounds) {
      round++;

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: currentMessages,
          model: modelId,
          provider: providerName,
          apiKey: currentModel?.apiKey,
          endpoint: currentModel?.endpoint,
          toolsEnabled: true,
          pageContext: pageContextStr,
          toolResults: (currentMessages as unknown[]).some((m: unknown) =>
            typeof m === 'object' && m !== null && 'role' in m && (m as { role: string }).role === 'tool'
          )
            ? (currentMessages as unknown[]).filter(
                (m: unknown): m is { role: 'tool'; tool_call_id: string; name: string; content: string } =>
                  typeof m === 'object' && m !== null && 'role' in m && (m as { role: string }).role === 'tool'
              )
            : undefined,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: `[请求失败] API 返回错误 (${response.status})，请检查网络连接和 API 配置。`,
                }
              : m
          )
        );
        return;
      }

      const data = await response.json();

      if (data.type === "content") {
        // 模型直接返回文本回复
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: data.content } : m
          )
        );
        return;
      }

      if (data.type === "tool_calls") {
        const toolCalls = data.tool_calls;
        const toolResults: { tool_call_id: string; name: string; result: string }[] = [];

        for (const tc of toolCalls) {
          abortController.signal.throwIfAborted();

          const toolName = tc.function.name;
          let toolArgs: Record<string, unknown>;
          try {
            toolArgs = JSON.parse(tc.function.arguments);
          } catch {
            toolArgs = {};
          }

          const requiresConfirmation = isWriteTool(toolName);
          const toolCallInfo: ToolCallInfo = {
            id: tc.id,
            name: toolName,
            args: toolArgs,
            status: "pending",
            requiresConfirmation,
          };

          // 展示工具调用
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: m.content, toolCalls: [...(m.toolCalls || []), toolCallInfo] }
                : m
            )
          );

          if (requiresConfirmation) {
            // 写工具：弹出确认框
            const confirmed = await showConfirmationDialog(toolCallInfo);
            if (!confirmed) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, toolCalls: (m.toolCalls || []).map((t) => (t.id === toolCallInfo.id ? { ...t, status: "rejected" } : t)) }
                    : m
                )
              );
              toolResults.push({
                tool_call_id: tc.id,
                name: toolName,
                result: "用户取消了此操作",
              });
              continue;
            }
          }

          // 执行工具（客户端）
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, toolCalls: (m.toolCalls || []).map((t) => (t.id === toolCallInfo.id ? { ...t, status: "executing" } : t)) }
                : m
            )
          );

          const { executeTool } = await import("@/lib/ai/tools");
          const result = await executeTool(toolName, toolArgs);

          if (result.success) {
            // 如果是需要确认的工具且已确认，执行实际写入
            if (requiresConfirmation && result.requiresConfirmation && result.pendingData) {
              const writeResult = confirmAndExecute(result.pendingData as Record<string, unknown> & { type: string });
              toolResults.push({
                tool_call_id: tc.id,
                name: toolName,
                result: writeResult.success
                  ? JSON.stringify(writeResult.data)
                  : writeResult.error || "操作失败",
              });
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, toolCalls: (m.toolCalls || []).map((t) => (t.id === toolCallInfo.id ? { ...t, status: writeResult.success ? "done" : "rejected" } : t)) }
                    : m
                )
              );
            } else {
              toolResults.push({
                tool_call_id: tc.id,
                name: toolName,
                result: JSON.stringify(result.data),
              });
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, toolCalls: (m.toolCalls || []).map((t) => (t.id === toolCallInfo.id ? { ...t, status: "done" } : t)) }
                    : m
                )
              );
            }
          } else {
            toolResults.push({
              tool_call_id: tc.id,
              name: toolName,
              result: result.error || "工具执行失败",
            });
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, toolCalls: (m.toolCalls || []).map((t) => (t.id === toolCallInfo.id ? { ...t, status: "rejected" } : t)) }
                  : m
              )
            );
          }
        }

        // 把工具结果附加到消息中，继续下一轮
        currentMessages = [
          ...currentMessages,
          { role: "assistant" as const, content: `[调用了 ${toolResults.length} 个工具]` },
        ];
        // 注意：toolResults 会由下一轮 API 的 toolResults 参数传递
        // 我们需要修改 API 调用方式，改为带 toolResults 的格式
        currentMessages = [
          ...chatMessages,
          ...toolResults.map((r) => ({
            role: "tool" as const,
            tool_call_id: r.tool_call_id,
            name: r.name,
            content: r.result,
          })),
        ];
        continue;
      }

      // 未知响应类型
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `[未知响应类型]` }
            : m
        )
      );
      return;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === assistantId
          ? { ...m, content: m.content || "[工具调用轮数过多，已停止]" }
          : m
      )
    );
  }

  /**
   * 显示确认对话框，返回用户是否确认
   */
  function showConfirmationDialog(toolCall: ToolCallInfo): Promise<boolean> {
    return new Promise((resolve) => {
      setPendingConfirmation({
        toolCall,
        onConfirm: () => {
          setPendingConfirmation(null);
          resolve(true);
        },
        onReject: () => {
          setPendingConfirmation(null);
          resolve(false);
        },
      });
    });
  }

  async function sendMessage(content: string) {
    if (!content.trim() || isStreaming) return;

    const userMessage: AIChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      role: "user",
      content: content.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsStreaming(true);

    const assistantId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const assistantMessage: AIChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
      model: activeModelId,
    };
    setMessages((prev) => [...prev, assistantMessage]);

    const currentModel = models.find((m) => m.id === activeModelId);
    const providerName = currentModel?.provider || "qwen";

    const chatMessages = [...messages, userMessage]
      .filter((m) => m.role !== "system" && m.content.trim())
      .map((m) => ({ role: m.role, content: m.content }));

    const pageContextStr = getPageContextData(pathname);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      await processToolCallLoop(
        chatMessages,
        currentModel?.modelCode || activeModelId,
        providerName,
        currentModel,
        pageContextStr,
        assistantId,
        abortController,
      );
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content + "\n\n[已取消]" }
              : m
          )
        );
      } else {
        const errorMessage =
          error instanceof Error ? error.message : "未知错误";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `[请求异常] ${errorMessage}` }
              : m
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }

  const handleClearMessages = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setIsStreaming(false);
    setPendingConfirmation(null);
  }, []);

  function handleQuickAction(prompt: string) {
    sendMessage(prompt);
  }

  return (
    <div
      className={cn(
        "fixed right-0 top-0 h-full w-[400px] border-l bg-background z-30 flex flex-col transition-transform duration-300 ease-in-out",
        open ? "translate-x-0" : "translate-x-full",
      )}
    >
      {/* 头部 */}
      <div className="flex items-center justify-between border-b px-4 h-14 shrink-0">
        <div className="flex items-center gap-2">
          <Bot className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">AI 助手</h2>
          {isStreaming && (
            <Loader2 className="size-3.5 text-muted-foreground animate-spin" />
          )}
        </div>
        <div className="flex items-center gap-1">
          <ModelSelector
            selected={activeModelId}
            onChange={handleModelChange}
            models={models}
          />
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={handleClearMessages}
            disabled={messages.length === 0 || isStreaming}
            aria-label="清空对话"
          >
            <Trash2 className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="关闭"
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      {/* 消息列表 */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <div className="size-12 rounded-full bg-muted flex items-center justify-center">
              <Bot className="size-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                有什么可以帮助你的？
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                我是你的内容创作助手，可以帮你选题策划、优化标题、分析数据
              </p>
            </div>
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className="group/message">
            <ChatMessage message={message} />
          </div>
        ))}
        {isStreaming &&
          messages.length > 0 &&
          messages[messages.length - 1].role === "assistant" &&
          !messages[messages.length - 1].content &&
          !messages[messages.length - 1].toolCalls?.length && (
            <div className="flex items-center gap-2 pl-9">
              <div className="flex gap-1">
                <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:0ms]" />
                <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:150ms]" />
                <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          )}
      </div>

      {/* 确认弹窗 */}
      {pendingConfirmation && (
        <div className="absolute inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
          <div className="bg-background border rounded-lg p-4 w-full max-w-sm shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="size-4 text-amber-500" />
              <h3 className="text-sm font-semibold">操作确认</h3>
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              AI 助手想要执行以下操作：
            </p>
            <div className="bg-muted rounded p-2 mb-4 max-h-40 overflow-y-auto">
              <p className="text-xs font-mono">
                <span className="text-primary font-semibold">{pendingConfirmation.toolCall.name}</span>
              </p>
              <pre className="text-xs mt-1 whitespace-pre-wrap break-all">
                {JSON.stringify(pendingConfirmation.toolCall.args, null, 2)}
              </pre>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={pendingConfirmation.onReject}
              >
                <XCircle className="size-3.5 mr-1" />
                取消
              </Button>
              <Button
                size="sm"
                className="flex-1"
                onClick={pendingConfirmation.onConfirm}
              >
                <Check className="size-3.5 mr-1" />
                确认执行
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 快捷操作 + 输入区域 */}
      <div className="border-t shrink-0">
        {messages.length === 0 && (
          <div className="px-3 pt-3">
            <QuickActions onAction={handleQuickAction} disabled={isStreaming} />
          </div>
        )}

        <Separator className="my-0" />

        <div className="p-3">
          <ChatInput
            onSend={sendMessage}
            disabled={isStreaming || !!pendingConfirmation}
            placeholder="输入消息，Shift+Enter 换行..."
          />
        </div>
      </div>
    </div>
  );
}
