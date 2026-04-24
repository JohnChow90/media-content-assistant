"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { X, Trash2, Loader2, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { getAISettings, setActiveModel } from "@/lib/store/ai-settings";
import type { AIChatMessage, AIModel } from "@/lib/types";
import { ChatMessage } from "./chat-message";
import { ChatInput } from "./chat-input";
import { ModelSelector } from "./model-selector";
import { QuickActions } from "./quick-actions";

interface ChatPanelProps {
  open: boolean;
  onClose: () => void;
}

export function ChatPanel({ open, onClose }: ChatPanelProps) {
  const initialSettings = getAISettings();
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModelId, setActiveModelId] = useState<string>(initialSettings.activeModelId);
  const [models, setModels] = useState<AIModel[]>(initialSettings.models);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // 组件卸载时中止正在进行的请求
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
      // 同步更新 models 列表
      const settings = getAISettings();
      setModels(settings.models);
    } catch {
      // 静默处理
    }
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isStreaming) return;

      // 添加用户消息
      const userMessage: AIChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        role: "user",
        content: content.trim(),
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsStreaming(true);

      // 创建助手消息占位
      const assistantId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const assistantMessage: AIChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
        model: activeModelId,
      };
      setMessages((prev) => [...prev, assistantMessage]);

      // 获取当前模型信息
      const currentModel = models.find((m) => m.id === activeModelId);
      const providerName = currentModel?.provider || "qwen";

      // 准备发送的消息（排除系统消息和空内容的助手占位）
      const chatMessages = [...messages, userMessage]
        .filter((m) => m.role !== "system" && m.content.trim())
        .map((m) => ({ role: m.role, content: m.content }));

      // 调用 API
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: chatMessages,
            model: activeModelId,
            provider: providerName,
            apiKey: currentModel?.apiKey,
            endpoint: currentModel?.endpoint,
          }),
          signal: abortController.signal,
        });

        if (!response.ok || !response.body) {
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
          setIsStreaming(false);
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullContent = "";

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
                fullContent += `\n\n[错误] ${parsed.error}`;
              } else if (parsed.content) {
                fullContent += parsed.content;
                // 实时更新消息内容
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: fullContent } : m
                  )
                );
              }
            } catch {
              // 忽略解析错误
            }
          }
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          // 用户主动取消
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
    },
    [isStreaming, messages, activeModelId, models]
  );

  const handleClearMessages = useCallback(() => {
    // 中止正在进行的请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setIsStreaming(false);
  }, []);

  const handleQuickAction = useCallback(
    (prompt: string) => {
      sendMessage(prompt);
    },
    [sendMessage]
  );

  return (
    <div
      className={cn(
        "fixed right-0 top-0 h-full w-[400px] border-l bg-background z-30 flex flex-col transition-transform duration-300 ease-in-out",
        open ? "translate-x-0" : "translate-x-full"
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
          !messages[messages.length - 1].content && (
            <div className="flex items-center gap-2 pl-9">
              <div className="flex gap-1">
                <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:0ms]" />
                <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:150ms]" />
                <span className="size-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          )}
      </div>

      {/* 快捷操作 + 输入区域 */}
      <div className="border-t shrink-0">
        {/* 快捷操作 */}
        {messages.length === 0 && (
          <div className="px-3 pt-3">
            <QuickActions onAction={handleQuickAction} disabled={isStreaming} />
          </div>
        )}

        <Separator className="my-0" />

        {/* 输入框 */}
        <div className="p-3">
          <ChatInput
            onSend={sendMessage}
            disabled={isStreaming}
            placeholder="输入消息，Shift+Enter 换行..."
          />
        </div>
      </div>
    </div>
  );
}
