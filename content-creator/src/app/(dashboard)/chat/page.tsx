"use client";

import { Bot, Loader2, Trash2 } from "lucide-react";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getAISettings, setActiveModel } from "@/lib/store/ai-settings";
import type { AIChatMessage, AIModel } from "@/lib/types";
import { ChatMessage } from "@/components/ai/chat-message";
import { ChatInput } from "@/components/ai/chat-input";
import { ModelSelector } from "@/components/ai/model-selector";
import { QuickActions } from "@/components/ai/quick-actions";
import { getPageContext } from "@/lib/ai/page-context";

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
            model: currentModel?.modelCode || activeModelId,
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
    [isStreaming, messages, activeModelId, models, initialSettings.systemPrompt, pathname]
  );

  const handleClearMessages = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setIsStreaming(false);
  }, []);

  const handleDeleteMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleRecallMessage = useCallback((id: string) => {
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === id);
      if (idx === -1) return prev;
      const recalled = prev[idx];
      if (recalled.role !== "user") return prev;
      const newMessages = [...prev.slice(0, idx), { ...recalled, content: "[消息已撤回]" }, ...prev.slice(idx + 1)];
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsStreaming(false);
      return newMessages;
    });
  }, []);

  const handleStopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const handleLike = useCallback((id: string) => {
    console.log("用户点赞消息:", id);
  }, []);

  const handleDislike = useCallback((id: string) => {
    console.log("用户反馈踩:", id);
  }, []);

  const handleRetry = useCallback((id: string) => {
    if (isStreaming) return;
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === id);
      if (idx === -1) return prev;
      const targetMsg = prev[idx];
      if (targetMsg.role !== "assistant" || !targetMsg.content.trim() || targetMsg.content.startsWith("[")) return prev;
      let userContent = "";
      for (let i = idx - 1; i >= 0; i--) {
        if (prev[i].role === "user") {
          userContent = prev[i].content;
          break;
        }
      }
      if (!userContent.trim()) return prev;
      const newAssistantId = `msg_retry_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const newAssistantMessage: AIChatMessage = {
        id: newAssistantId,
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
        model: activeModelId,
      };
      setTimeout(() => sendMessage(userContent), 50);
      return [...prev.slice(0, idx + 1), newAssistantMessage];
    });
  }, [isStreaming, activeModelId, sendMessage]);

  const modelName = useMemo(() => {
    const model = models.find((m) => m.id === activeModelId);
    if (!model) return activeModelId;
    const provider = model.provider || 'unknown';
    const code = model.modelCode || activeModelId.split('-').slice(1).join('-');
    return `${provider}｜${code}`;
  }, [activeModelId, models]);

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
    modelName,
    handleModelChange,
    sendMessage,
    handleClearMessages,
    handleDeleteMessage,
    handleRecallMessage,
    handleStopStream,
    handleLike,
    handleDislike,
    handleRetry,
    handleQuickAction,
  };
}

function ChatEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-4">
      <div className="size-14 rounded-2xl bg-primary/8 flex items-center justify-center">
        <Bot className="size-7 text-primary/60" />
      </div>
      <div>
        <p className="text-sm font-medium text-foreground">
          有什么可以帮助你的？
        </p>
        <p className="text-xs text-muted-foreground mt-1.5 max-w-[240px]">
          我是你的内容创作助手，可以帮你选题策划、优化标题、分析数据
        </p>
      </div>
    </div>
  );
}

function StreamingIndicator() {
  return (
    <div className="flex items-center gap-2 pl-9">
      <div className="flex gap-1">
        <span className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:0ms]" />
        <span className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:150ms]" />
        <span className="size-1.5 rounded-full bg-primary/40 animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  );
}

export default function ChatPage() {
  const {
    messages,
    isStreaming,
    activeModelId,
    models,
    scrollRef,
    modelName,
    handleModelChange,
    sendMessage,
    handleClearMessages,
    handleDeleteMessage,
    handleRecallMessage,
    handleStopStream,
    handleLike,
    handleDislike,
    handleRetry,
    handleQuickAction,
  } = useChatLogic();

  return (
    <div className="-m-6 -mb-20 md:-m-8 lg:-m-10 flex flex-col h-[calc(100dvh-3.5rem)] animate-in-fade bg-background">
      {/* 顶部标题栏 */}
      <header className="flex items-center justify-between px-6 py-3 md:px-8 lg:px-10 border-b border-border/60 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10">
            <Bot className="size-4 text-primary" />
          </div>
          <h1 className="text-base font-semibold">智能助手</h1>
          {isStreaming && (
            <Loader2 className="size-3.5 text-primary animate-spin" />
          )}
          <ModelSelector
            selected={activeModelId}
            onChange={handleModelChange}
            models={models}
          />
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={handleClearMessages}
          disabled={messages.length === 0 || isStreaming}
          aria-label="清空对话"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </header>

      {/* 消息列表区域 */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4 md:px-8 lg:px-10 space-y-4 min-h-0">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && <ChatEmptyState />}
          {messages.map((message) => (
            <div key={message.id} className="group/message">
              <ChatMessage
                message={message}
                modelName={modelName}
                onDelete={handleDeleteMessage}
                onRecall={handleRecallMessage}
                onLike={handleLike}
                onDislike={handleDislike}
                onRetry={handleRetry}
              />
            </div>
          ))}
          {isStreaming &&
            messages.length > 0 &&
            messages[messages.length - 1].role === "assistant" &&
            !messages[messages.length - 1].content && (
              <StreamingIndicator />
            )}
        </div>
      </div>

      {/* 底部输入区域 */}
      <div className="border-t border-border/60 shrink-0">
        {/* 快捷按钮 - 始终显示 */}
        <div className="max-w-3xl mx-auto px-6 pt-3 md:px-8 lg:px-10">
          <QuickActions onAction={handleQuickAction} disabled={isStreaming} />
        </div>
        <div className="max-w-3xl mx-auto px-6 pb-6 md:px-8 md:pb-8 lg:px-10 lg:pb-10">
          <ChatInput
            onSend={sendMessage}
            onStop={handleStopStream}
            streaming={isStreaming}
            placeholder="输入消息..."
          />
        </div>
      </div>
    </div>
  );
}
