"use client";

import { X, Bot, Loader2, Trash2 } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { getAISettings, setActiveModel } from "@/lib/store/ai-settings";
import type { AIChatMessage, AIModel } from "@/lib/types";
import { ChatMessage } from "@/components/ai/chat-message";
import { ChatInput } from "@/components/ai/chat-input";
import { ModelSelector } from "@/components/ai/model-selector";
import { QuickActions } from "@/components/ai/quick-actions";
import { getPageContext } from "@/lib/ai/page-context";
import { getDefaultSystemPrompt } from "@/lib/ai/prompts";

interface AIPanelProps {
  open: boolean;
  onClose: () => void;
}

/** 共享的聊天逻辑 Hook */
function useChatLogic() {
  const initialSettings = getAISettings();
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModelId, setActiveModelId] = useState<string>(initialSettings.activeModelId);
  const [models, setModels] = useState<AIModel[]>(initialSettings.models);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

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

      // Build system prompt with page context
      const pageContext = getPageContext(pathname);
      const systemPromptContent = `${initialSettings.systemPrompt}\n\n【当前页面】\n用户当前在：${pageContext}`;

      const chatMessages = [
        { role: "system", content: systemPromptContent },
        ...messages
          .filter((m) => m.role !== "system" && m.content.trim())
          .map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: content.trim() },
      ];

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

  return {
    messages,
    isStreaming,
    activeModelId,
    models,
    scrollRef,
    handleModelChange,
    sendMessage,
    handleClearMessages,
    handleQuickAction,
  };
}

/** 桌面端面板 */
function AIDesktopPanel({ open, onClose }: AIPanelProps) {
  const {
    messages,
    isStreaming,
    activeModelId,
    models,
    scrollRef,
    handleModelChange,
    sendMessage,
    handleClearMessages,
    handleQuickAction,
  } = useChatLogic();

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
        {messages.length === 0 && (
          <div className="px-3 pt-3">
            <QuickActions onAction={handleQuickAction} disabled={isStreaming} />
          </div>
        )}
        <Separator className="my-0" />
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

/** 移动端 Sheet 面板 */
function AIMobileSheet({ open, onClose }: AIPanelProps) {
  const {
    messages,
    isStreaming,
    activeModelId,
    models,
    scrollRef,
    handleModelChange,
    sendMessage,
    handleClearMessages,
    handleQuickAction,
  } = useChatLogic();

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-xl flex flex-col">
        <SheetHeader className="shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="size-4 text-primary" />
              <SheetTitle>AI 助手</SheetTitle>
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
            </div>
          </div>
        </SheetHeader>

        {/* 消息列表 */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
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
          {messages.length === 0 && (
            <div className="px-3 pt-3">
              <QuickActions onAction={handleQuickAction} disabled={isStreaming} />
            </div>
          )}
          <Separator className="my-0" />
          <div className="p-3">
            <ChatInput
              onSend={sendMessage}
              disabled={isStreaming}
              placeholder="输入消息，Shift+Enter 换行..."
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function AIPanel({ open, onClose }: AIPanelProps) {
  return (
    <>
      {/* Desktop: fixed right panel */}
      <div className="hidden md:block">
        <AIDesktopPanel open={open} onClose={onClose} />
      </div>
      {/* Mobile: Sheet overlay */}
      <div className="md:hidden">
        <AIMobileSheet open={open} onClose={onClose} />
      </div>
    </>
  );
}
