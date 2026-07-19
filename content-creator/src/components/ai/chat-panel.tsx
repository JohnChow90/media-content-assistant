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
import { ChatInput, type ChatInputRef } from "./chat-input";
import { ModelSelector } from "./model-selector";
import { QuickActions } from "./quick-actions";
import { getPageContextData } from "@/lib/ai/page-context";
import { enhancePrompt } from "@/lib/ai/enhance-prompt";
import {
  executeTool,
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

// 请求体中工具消息的最小类型
type ToolMessage = {
  role: "tool";
  tool_call_id: string;
  name: string;
  content: string;
};

export function ChatPanel({ open, onClose }: ChatPanelProps) {
  const pathname = usePathname();
  // 使用服务端安全的默认值，避免 hydration mismatch
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModelId, setActiveModelId] = useState<string>("");
  const [models, setModels] = useState<AIModel[]>([]);
  const [pendingConfirmation, setPendingConfirmation] = useState<ConfirmationDialog | null>(null);
  // 提示词增强进行中（按钮转 loading，避免重复点击）
  const [isEnhancing, setIsEnhancing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const inputRef = useRef<ChatInputRef>(null);

  // 客户端挂载后加载 localStorage 配置
  // B19: 这是 SSR-safe 客户端配置初始化（hydration 后从 localStorage 读用户配置），
  // 不属于 derive state 反模式，加 eslint-disable 规避 react-hooks/set-state-in-effect。
  useEffect(() => {
    if (typeof window === "undefined") return;
    const settings = getAISettings();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setModels(settings.models);
    setActiveModelId(settings.activeModelId);
  }, []);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, pendingConfirmation]);

  // 清理 AbortController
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

  // 多轮工具调用循环：对齐 use-chat-logic 的正确实现
  // - 支持 SSE 流式响应
  // - 多轮工具调用保留之前轮次的产物，避免上下文丢失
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
      abortController.signal.throwIfAborted();

      // B7 修复：直接把完整 currentMessages（含 tool 消息）作为 messages 发送，
      // 保持 assistant(tool_calls) → tool 的原始顺序，避免 OpenAI 400 错误。
      // 不再拆分到 toolResults 参数（会导致 tool 消息被统一追加到末尾，顺序错乱）。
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
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        // 解析错误详情，给用户更明确的信息
        let errorDetail = "";
        try {
          const errorData = await response.json();
          errorDetail =
            errorData.error ||
            errorData.message ||
            JSON.stringify(errorData.details || errorData);
        } catch {
          errorDetail = await response.text().catch(() => "");
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: `[请求失败] API 返回错误 (${response.status})${errorDetail ? `：${errorDetail}` : "，请检查网络连接和 API 配置。"}`,
                }
              : m,
          ),
        );
        return;
      }

      const contentType = response.headers.get("content-type") || "";

      // SSE 流式响应：逐块渲染，提升首字时间
      if (contentType.includes("text/event-stream")) {
        if (!response.body) return;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullContent = "";
        let streamBuffer = "";
        let streamRafId: number | null = null;

        const flushStream = () => {
          if (!streamBuffer) return;
          const content = streamBuffer;
          streamBuffer = "";
          streamRafId = null;
          fullContent += content;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: fullContent }
                : m,
            ),
          );
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              if (parsed.error) {
                streamBuffer += `\n\n[错误] ${parsed.error}`;
              } else if (parsed.content) {
                streamBuffer += parsed.content;
                // 用 requestAnimationFrame 批量更新，避免每字一次渲染
                if (streamRafId === null) {
                  streamRafId = requestAnimationFrame(flushStream);
                }
              }
            } catch {
              // 忽略解析失败的 SSE 行
            }
          }
        }
        // 确保最后一段内容被渲染
        if (streamRafId !== null) {
          cancelAnimationFrame(streamRafId);
        }
        flushStream();
        return;
      }

      const data = await response.json();

      if (data.type === "content") {
        // 模型直接返回文本回复
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: data.content } : m,
          ),
        );
        return;
      }

      if (data.type === "tool_calls") {
        const toolCalls = data.tool_calls;
        const toolResults: ToolMessage[] = [];
        // 累积本轮的 tool_calls，发给下一轮请求
        const assistantToolCalls: {
          id: string;
          type: string;
          function: { name: string; arguments: string };
        }[] = [];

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

          assistantToolCalls.push(tc);

          // 展示工具调用
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: m.content,
                    toolCalls: [...(m.toolCalls || []), toolCallInfo],
                  }
                : m,
            ),
          );

          if (requiresConfirmation) {
            // 写工具：弹出确认框
            const confirmed = await showConfirmationDialog(toolCallInfo);
            if (!confirmed) {
              toolResults.push({
                role: "tool",
                tool_call_id: tc.id,
                name: toolName,
                content: "用户取消了此操作",
              });
              continue;
            }
            toolCallInfo.status = "confirmed";
          }

          // 执行工具（客户端）
          toolCallInfo.status = "executing";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    toolCalls: [
                      ...(m.toolCalls || []).map((t) =>
                        t.id === toolCallInfo.id ? toolCallInfo : t,
                      ),
                    ],
                  }
                : m,
            ),
          );

          const result = await executeTool(toolName, toolArgs);

          if (result.success) {
            // 如果是需要确认的工具且已确认，执行实际写入
            if (
              requiresConfirmation &&
              result.requiresConfirmation &&
              result.pendingData
            ) {
              const writeResult = confirmAndExecute(
                result.pendingData as Record<string, unknown> & { type: string },
              );
              toolCallInfo.status = writeResult.success ? "done" : "rejected";
              toolResults.push({
                role: "tool",
                tool_call_id: tc.id,
                name: toolName,
                content: writeResult.success
                  ? JSON.stringify(writeResult.data)
                  : writeResult.error || "操作失败",
              });
            } else {
              toolCallInfo.status = "done";
              toolResults.push({
                role: "tool",
                tool_call_id: tc.id,
                name: toolName,
                content: JSON.stringify(result.data),
              });
            }
          } else {
            toolCallInfo.status = "rejected";
            toolResults.push({
              role: "tool",
              tool_call_id: tc.id,
              name: toolName,
              content: result.error || "工具执行失败",
            });
          }

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    toolCalls: [
                      ...(m.toolCalls || []).map((t) =>
                        t.id === toolCallInfo.id ? toolCallInfo : t,
                      ),
                    ],
                  }
                : m,
            ),
          );
        }

        // 关键修复：保留之前轮次的产物，而不是用 chatMessages 覆盖
        // chatMessages 是首轮历史，currentMessages.slice(chatMessages.length) 是之前轮次追加的 assistant/tool 消息
        currentMessages = [
          ...chatMessages,
          ...currentMessages.slice(chatMessages.length),
          {
            role: "assistant",
            content: null,
            tool_calls: assistantToolCalls,
          } as unknown as { role: string; content: string },
          ...toolResults,
        ] as { role: string; content: string }[];
        continue;
      }

      // 未知响应类型
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: "[未知响应类型]" }
            : m,
        ),
      );
      return;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === assistantId
          ? { ...m, content: m.content || "[工具调用轮数过多，已停止]" }
          : m,
      ),
    );
  }

  const sendMessage = useCallback(
    async (content: string) => {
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
        // 直接调用，不再走 ref 间接层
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
                : m,
            ),
          );
        } else {
          const errorMessage =
            error instanceof Error ? error.message : "未知错误";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `[请求异常] ${errorMessage}` }
                : m,
            ),
          );
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    // C29: processToolCallLoop 是组件内函数声明，闭包捕获最新状态，无需列入依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isStreaming, messages, activeModelId, models, pathname],
  );

  const handleClearMessages = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setIsStreaming(false);
    setPendingConfirmation(null);
  }, []);

  const handleQuickAction = useCallback(
    (prompt: string, mode?: "send" | "enhance") => {
      if (mode === "enhance") {
        // 提示词增强：拿输入框当前值，调 AI 扩写，回填输入框
        if (isEnhancing || isStreaming) return;
        const currentInput = inputRef.current?.getValue() ?? "";
        if (!currentInput.trim()) {
          // 没输入内容时，把提示填入输入框引导用户
          inputRef.current?.setValue("请先在这里写下你想问的问题，再点「优化提问」");
          return;
        }
        setIsEnhancing(true);
        const currentModel = models.find((m) => m.id === activeModelId);
        enhancePrompt(currentInput, currentModel, getPageContextData(pathname))
          .then((enhanced) => {
            if (enhanced) {
              inputRef.current?.setValue(enhanced);
            }
          })
          .catch((err) => {
            const msg = err instanceof Error ? err.message : "增强失败";
            // 失败时把错误信息填入输入框，让用户看到原因
            inputRef.current?.setValue(`${currentInput}\n\n[优化失败] ${msg}`);
          })
          .finally(() => setIsEnhancing(false));
        return;
      }
      sendMessage(prompt);
    },
    [sendMessage, isEnhancing, isStreaming, models, activeModelId, pathname],
  );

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
            <QuickActions
              onAction={handleQuickAction}
              disabled={isStreaming || isEnhancing}
            />
          </div>
        )}

        <Separator className="my-0" />

        <div className="p-3">
          <ChatInput
            ref={inputRef}
            onSend={sendMessage}
            disabled={isStreaming || isEnhancing || !!pendingConfirmation}
            placeholder={
              isEnhancing ? "正在优化提问..." : "输入消息，Shift+Enter 换行..."
            }
          />
        </div>
      </div>
    </div>
  );
}
