"use client";

import { X, Bot, Loader2, Trash2 } from "lucide-react";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { getAISettings, setActiveModel } from "@/lib/store/ai-settings";
import type { AIChatMessage, AIModel } from "@/lib/types";
import { ChatMessage } from "@/components/ai/chat-message";
import { ChatInput } from "@/components/ai/chat-input";
import { ModelSelector } from "@/components/ai/model-selector";
import { QuickActions } from "@/components/ai/quick-actions";
import { getPageContext } from "@/lib/ai/page-context";

interface AIPanelProps {
  open: boolean;
  onClose: () => void;
}

function useChatLogic() {
  // B2 修复：原代码 `const initialSettings = getAISettings()` 在 render 阶段读 localStorage，
  // SSR 返回默认值，客户端 hydration 时返回用户配置，触发 hydration mismatch。
  // 改为初始值用空配置，useEffect 在客户端挂载后再加载真实配置。
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModelId, setActiveModelId] = useState<string>('');
  const [models, setModels] = useState<AIModel[]>([]);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pathname = usePathname();

  // B2 修复：客户端挂载后加载 AI 配置
  // B19: SSR-safe 客户端配置初始化，加 eslint-disable 规避 react-hooks/set-state-in-effect
  useEffect(() => {
    const settings = getAISettings();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveModelId(settings.activeModelId);
    setModels(settings.models);
    setSystemPrompt(settings.systemPrompt);
    setSettingsLoaded(true);
  }, []);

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
      const systemPromptContent = `${systemPrompt}\n\n【当前页面】\n用户当前在：${pageContext}`;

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
    [isStreaming, messages, activeModelId, models, systemPrompt, pathname]
  );

  const handleClearMessages = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setIsStreaming(false);
  }, []);

  const handleStopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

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
    handleStopStream,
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

function PanelHeader({
  isStreaming,
  activeModelId,
  models,
  onModelChange,
  onClear,
  onClose,
  messagesLength,
}: {
  isStreaming: boolean;
  activeModelId: string;
  models: AIModel[];
  onModelChange: (id: string) => void;
  onClear: () => void;
  onClose: () => void;
  messagesLength: number;
}) {
  return (
    <div className="relative z-10 flex items-center justify-between border-b border-border/60 px-4 h-13 shrink-0">
      <div className="flex items-center gap-2.5">
        <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10">
          <Bot className="size-4 text-primary" />
        </div>
        <h2 className="text-sm font-semibold text-foreground">AI 助手</h2>
        {isStreaming && (
          <Loader2 className="size-3.5 text-primary animate-spin" />
        )}
      </div>
      <div className="flex items-center gap-1">
        <ModelSelector
          selected={activeModelId}
          onChange={onModelChange}
          models={models}
        />
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onClear}
          disabled={messagesLength === 0 || isStreaming}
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
  );
}

function ChatBody({
  messages,
  isStreaming,
  scrollRef,
  onQuickAction,
  modelName,
}: {
  messages: AIChatMessage[];
  isStreaming: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onQuickAction: (prompt: string) => void;
  modelName?: string;
}) {
  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
      {messages.length === 0 && <ChatEmptyState />}
      {messages.map((message) => (
        <div key={message.id} className="group/message">
          <ChatMessage message={message} modelName={modelName} />
        </div>
      ))}
      {isStreaming &&
        messages.length > 0 &&
        messages[messages.length - 1].role === "assistant" &&
        !messages[messages.length - 1].content && (
          <StreamingIndicator />
        )}
    </div>
  );
}

function ChatFooter({
  messages,
  isStreaming,
  onQuickAction,
  onSend,
  onStop,
}: {
  messages: AIChatMessage[];
  isStreaming: boolean;
  onQuickAction: (prompt: string) => void;
  onSend: (content: string) => void;
  onStop?: () => void;
}) {
  return (
    <div className="border-t border-border/60 shrink-0">
      <div className="px-3 pt-3">
        <QuickActions onAction={onQuickAction} disabled={isStreaming} />
      </div>
      <Separator className="my-0 opacity-0" />
      <div className="p-3">
        <ChatInput
          onSend={onSend}
          onStop={onStop}
          streaming={isStreaming}
          placeholder="输入消息，Shift+Enter 换行..."
        />
      </div>
    </div>
  );
}

function AIDesktopPanel({ open, onClose }: AIPanelProps) {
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
    handleStopStream,
    handleQuickAction,
  } = useChatLogic();

  return (
    <div
      className={cn(
        "fixed right-0 top-0 h-full w-[25vw] min-w-[320px] max-w-[480px] border-l border-border/60 bg-background z-30 flex flex-col overflow-visible transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] shadow-float",
        open ? "translate-x-0" : "translate-x-full"
      )}
    >
      <PanelHeader
        isStreaming={isStreaming}
        activeModelId={activeModelId}
        models={models}
        onModelChange={handleModelChange}
        onClear={handleClearMessages}
        onClose={onClose}
        messagesLength={messages.length}
      />

      <ChatBody
        messages={messages}
        isStreaming={isStreaming}
        scrollRef={scrollRef}
        onQuickAction={handleQuickAction}
        modelName={modelName}
      />

      <ChatFooter
        messages={messages}
        isStreaming={isStreaming}
        onQuickAction={handleQuickAction}
        onSend={sendMessage}
        onStop={handleStopStream}
      />
    </div>
  );
}

function AIMobilePanel({ open, onClose }: AIPanelProps) {
  const {
    messages,
    isStreaming,
    activeModelId,
    models,
    modelName,
    scrollRef,
    handleModelChange,
    sendMessage,
    handleStopStream,
    handleClearMessages,
    handleQuickAction,
  } = useChatLogic();

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-foreground/30 transition-opacity duration-300 md:hidden",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 h-[33vh] min-h-[260px] bg-background/70 backdrop-blur-2xl rounded-t-2xl border-t border-border/60 flex flex-col overflow-visible transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] shadow-float md:hidden",
          open ? "translate-y-0" : "translate-y-full"
        )}
      >
        <div className="flex items-center justify-center pt-2 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-muted-foreground/20" />
        </div>

        <PanelHeader
          isStreaming={isStreaming}
          activeModelId={activeModelId}
          models={models}
          onModelChange={handleModelChange}
          onClear={handleClearMessages}
          onClose={onClose}
          messagesLength={messages.length}
        />

        <ChatBody
          messages={messages}
          isStreaming={isStreaming}
          modelName={modelName}
          scrollRef={scrollRef}
          onQuickAction={handleQuickAction}
        />

        <ChatFooter
          messages={messages}
          isStreaming={isStreaming}
          onQuickAction={handleQuickAction}
          onSend={sendMessage}
          onStop={handleStopStream}
        />
      </div>
    </>
  );
}

export function AIPanel({ open, onClose }: AIPanelProps) {
  return (
    <>
      <AIDesktopPanel open={open} onClose={onClose} />
      <AIMobilePanel open={open} onClose={onClose} />
    </>
  );
}
