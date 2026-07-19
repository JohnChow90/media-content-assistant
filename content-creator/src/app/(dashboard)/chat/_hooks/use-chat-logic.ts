"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { usePathname } from "next/navigation";
import {
  getAISettings,
  setActiveModel,
} from "@/lib/store/ai-settings";
import type { AIChatMessage, AIModel } from "@/lib/types";
import { getPageContextData } from "@/lib/ai/page-context";
import { enhancePrompt } from "@/lib/ai/enhance-prompt";
import type { ChatInputRef } from "@/components/ai/chat-input";
import {
  executeTool,
  confirmAndExecute,
  isWriteTool,
} from "@/lib/ai/tools";
import {
  createSession,
  saveSession as storeSaveSession,
  getSession as storeGetSession,
} from "@/lib/store/chat-history";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ToolCallInfo {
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

function loadSessionFromUrl(): {
  messages: AIChatMessage[];
  sessionId: string | null;
  modelId: string | null;
} {
  if (typeof window === "undefined")
    return { messages: [], sessionId: null, modelId: null };
  const params = new URLSearchParams(window.location.search);
  const sid = params.get("session");
  if (!sid) return { messages: [], sessionId: null, modelId: null };
  const session = storeGetSession(sid);
  if (!session) return { messages: [], sessionId: null, modelId: null };
  return {
    messages: session.messages,
    sessionId: session.id,
    modelId: session.model || null,
  };
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export interface UseChatLogicReturn {
  messages: AIChatMessage[];
  isStreaming: boolean;
  isEnhancing: boolean;
  activeModelId: string;
  models: AIModel[];
  scrollRef: React.RefObject<HTMLDivElement | null>;
  inputRef: React.RefObject<ChatInputRef | null>;
  modelName: string;
  pendingConfirmation: ConfirmationDialog | null;
  handleModelChange: (modelId: string) => void;
  sendMessage: (content: string) => Promise<void>;
  handleClearMessages: () => void;
  handleDeleteMessage: (id: string) => void;
  handleRecallMessage: (id: string) => void;
  handleStopStream: () => void;
  handleLike: (id: string) => void;
  handleDislike: (id: string) => void;
  handleRetry: (id: string) => void;
  handleQuickAction: (prompt: string, mode?: "send" | "enhance") => void;
}

export function useChatLogic(): UseChatLogicReturn {
  // 使用服务端安全的默认值，避免 hydration mismatch
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModelId, setActiveModelId] = useState<string>('');
  const [models, setModels] = useState<AIModel[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] =
    useState<ConfirmationDialog | null>(null);
  // 提示词增强进行中
  const [isEnhancing, setIsEnhancing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<ChatInputRef>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pathname = usePathname();
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // B4 修复：用 ref 缓存最新 messages，避免在 setMessages updater 里执行副作用。
  // 原代码在 updater 内调 createSession + setCurrentSessionId + window.history.replaceState，
  // 违反 updater 纯函数原则（StrictMode 下执行两次，会创建两个 session）。
  const messagesRef = useRef<AIChatMessage[]>([]);
  // 同步更新 currentSessionId 的 ref，供防抖保存回调使用
  const currentSessionIdRef = useRef<string | null>(null);

  // 客户端挂载后加载 localStorage 数据和 URL session
  // B19: 这是 SSR-safe 客户端配置初始化（hydration 后从 localStorage/URL 读用户配置），
  // 不属于 derive state 反模式，加 eslint-disable 规避 react-hooks/set-state-in-effect。
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const settings = getAISettings();
    const sessionData = loadSessionFromUrl();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setModels(settings.models);
    setActiveModelId(sessionData.modelId || settings.activeModelId);
    setMessages(sessionData.messages);
    messagesRef.current = sessionData.messages;
    currentSessionIdRef.current = sessionData.sessionId;
    setCurrentSessionId(sessionData.sessionId);

    if (sessionData.modelId) {
      try {
        setActiveModel(sessionData.modelId);
      } catch {
        // 模型可能已被删除，忽略
      }
    }
  }, []);

  // 自动保存对话到 localStorage（防抖 500ms）
  // B4 修复：保存逻辑放在 setTimeout 闭包内，直接读 messagesRef.current，
  // 不再通过 setMessages updater 回读最新值（避免 updater 副作用）。
  //
  // D5 设计说明：
  // - 这里有两个 useEffect：第一个同步 messagesRef，第二个做防抖保存。
  // - 之所以分开，是因为防抖 setTimeout 的闭包需要在创建时捕获最新的 messagesRef，
  //   而 messagesRef 的更新（第一个 effect）和防抖触发（第二个 effect）在同一个 render commit 后执行。
  // - 顺序保证：React 保证同一组件内 useEffect 按声明顺序执行，
  //   所以 messagesRef.current 一定在防抖 setTimeout 创建前更新为最新值。
  useEffect(() => {
    // 同步 ref
    messagesRef.current = messages;
  }, [messages]);

  // 同步 currentSessionId 到 ref，供防抖保存回调使用
  useEffect(() => {
    currentSessionIdRef.current = currentSessionId;
  }, [currentSessionId]);

  useEffect(() => {
    if (messages.length === 0) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      const currentMessages = messagesRef.current;
      if (currentMessages.length === 0) return;

      const sessionId = currentSessionIdRef.current;
      if (sessionId) {
        const existing = storeGetSession(sessionId);
        if (existing) {
          const firstUser = currentMessages.find((m) => m.role === "user");
          const title = firstUser
            ? firstUser.content.slice(0, 30) +
              (firstUser.content.length > 30 ? "…" : "")
            : existing.title;
          storeSaveSession({
            ...existing,
            title,
            messages: currentMessages,
            model: activeModelId,
          });
        }
      } else if (currentMessages.length > 0) {
        const session = createSession(currentMessages, activeModelId);
        setCurrentSessionId(session.id);
        currentSessionIdRef.current = session.id;
        const url = new URL(window.location.href);
        url.searchParams.set("session", session.id);
        window.history.replaceState({}, "", url.toString());
      }
    }, 500);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [messages, activeModelId]);

  // 滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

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
      // 模型切换失败时保持当前状态
    }
  }, []);

  function showConfirmationDialog(
    toolCall: ToolCallInfo
  ): Promise<boolean> {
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

  async function processToolCallLoop(
    chatMessages: { role: string; content: string }[],
    modelId: string,
    providerName: string,
    currentModel: AIModel | undefined,
    pageContextStr: string | undefined,
    assistantId: string,
    abortController: AbortController
  ) {
    let currentMessages = [...chatMessages];
    const maxRounds = 10;
    let round = 0;

    while (round < maxRounds) {
      round++;

      // B7 修复：直接把完整 currentMessages（含 tool 消息）作为 messages 发送，
      // 保持 assistant(tool_calls) → tool 的原始顺序，避免 OpenAI 400 错误。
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
        let errorDetail = "";
        try {
          const errorData = await response.json();
          errorDetail = errorData.error || errorData.message || JSON.stringify(errorData.details || errorData);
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
              : m
          )
        );
        return;
      }

      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream")) {
        if (!response.body) return;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullContent = "";
        let streamBuffer = "";
        let streamRafId: number | null = null;

        function flushStream() {
          if (!streamBuffer) return;
          const content = streamBuffer;
          streamBuffer = "";
          streamRafId = null;
          fullContent += content;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: fullContent }
                : m
            )
          );
        }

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
                // 使用 requestAnimationFrame 批量更新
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
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: data.content }
              : m
          )
        );
        return;
      }

      if (data.type === "tool_calls") {
        const toolCalls = data.tool_calls;
        const toolResults: {
          tool_call_id: string;
          name: string;
          result: string;
        }[] = [];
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

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: m.content,
                    toolCalls: [
                      ...(m.toolCalls || []),
                      toolCallInfo,
                    ],
                  }
                : m
            )
          );

          if (requiresConfirmation) {
            const confirmed =
              await showConfirmationDialog(toolCallInfo);
            if (!confirmed) {
              toolResults.push({
                tool_call_id: tc.id,
                name: toolName,
                result: "用户取消了此操作",
              });
              continue;
            }
            toolCallInfo.status = "confirmed";
          }

          toolCallInfo.status = "executing";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    toolCalls: [
                      ...(m.toolCalls || []).map((t) =>
                        t.id === toolCallInfo.id
                          ? toolCallInfo
                          : t
                      ),
                    ],
                  }
                : m
            )
          );

          const result = await executeTool(toolName, toolArgs);

          if (result.success) {
            if (
              requiresConfirmation &&
              result.requiresConfirmation &&
              result.pendingData
            ) {
              const writeResult = confirmAndExecute(
                result.pendingData as Record<string, unknown> & {
                  type: string;
                }
              );
              toolCallInfo.status = writeResult.success
                ? "done"
                : "rejected";
              toolResults.push({
                tool_call_id: tc.id,
                name: toolName,
                result: writeResult.success
                  ? JSON.stringify(writeResult.data)
                  : writeResult.error || "操作失败",
              });
            } else {
              toolCallInfo.status = "done";
              toolResults.push({
                tool_call_id: tc.id,
                name: toolName,
                result: JSON.stringify(result.data),
              });
            }
          } else {
            toolCallInfo.status = "rejected";
            toolResults.push({
              tool_call_id: tc.id,
              name: toolName,
              result: result.error || "工具执行失败",
            });
          }

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    toolCalls: [
                      ...(m.toolCalls || []).map((t) =>
                        t.id === toolCallInfo.id
                          ? toolCallInfo
                          : t
                      ),
                    ],
                  }
                : m
            )
          );
        }

        currentMessages = [
          ...chatMessages,
          ...currentMessages.slice(chatMessages.length),
          {
            role: "assistant" as const,
            content: null,
            tool_calls: assistantToolCalls,
          } as unknown as { role: string; content: string },
          ...toolResults.map((r) => ({
            role: "tool" as const,
            tool_call_id: r.tool_call_id,
            name: r.name,
            content: r.result,
          })),
        ] as { role: string; content: string }[];
        continue;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: "[未知响应类型]" }
            : m
        )
      );
      return;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === assistantId
          ? {
              ...m,
              content:
                m.content || "[工具调用轮数过多，已停止]",
            }
          : m
      )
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
      const pageContextStr = getPageContextData(pathname);

      const chatMessages = [...messages, userMessage]
        .filter((m) => m.role !== "system" && m.content.trim())
        .map((m) => ({ role: m.role, content: m.content }));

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
          abortController
        );
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: m.content + "\n\n[已取消]",
                  }
                : m
            )
          );
        } else {
          const errorMessage =
            error instanceof Error ? error.message : "未知错误";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: `[请求异常] ${errorMessage}`,
                  }
                : m
            )
          );
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    // C29: processToolCallLoop 是组件内 helper，引用的 setState/imports 都稳定，每次 render 重新创建是有意的
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isStreaming, messages, activeModelId, models, pathname]
  );

  const handleClearMessages = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setMessages([]);
    setIsStreaming(false);
    setCurrentSessionId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("session");
    window.history.replaceState({}, "", url.toString());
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
      const newMessages = [
        ...prev.slice(0, idx),
        { ...recalled, content: "[消息已撤回]" },
        ...prev.slice(idx + 1),
      ];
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

  const handleLike = useCallback((_id: string) => {
    // 点赞反馈，未来可对接分析系统
  }, []);

  const handleDislike = useCallback((_id: string) => {
    // 踩反馈，未来可对接分析系统
  }, []);

  const handleRetry = useCallback(
    (id: string) => {
      if (isStreaming) return;
      // B5 修复：原代码在 setMessages updater 里 setTimeout(() => sendMessage)，
      // 违反 updater 纯函数原则（StrictMode 下执行两次，会重复发送消息）。
      // 改为：updater 只算新 messages，副作用（sendMessage 调度）移到 updater 外。
      let userContentToRetry = "";
      let shouldRetry = false;
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === id);
        if (idx === -1) return prev;
        const targetMsg = prev[idx];
        if (
          targetMsg.role !== "assistant" ||
          !targetMsg.content.trim() ||
          targetMsg.content.startsWith("[")
        )
          return prev;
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
        userContentToRetry = userContent;
        shouldRetry = true;
        return [...prev.slice(0, idx + 1), newAssistantMessage];
      });
      // B5 修复：sendMessage 调度移出 updater，避免 updater 副作用
      if (shouldRetry) {
        setTimeout(() => sendMessage(userContentToRetry), 50);
      }
    },
    [isStreaming, activeModelId, sendMessage]
  );

  const modelName = useMemo(() => {
    const model = models.find((m) => m.id === activeModelId);
    if (!model) return activeModelId;
    const provider = model.provider || "unknown";
    const code =
      model.modelCode ||
      activeModelId.split("-").slice(1).join("-");
    return `${provider}｜${code}`;
  }, [activeModelId, models]);

  const handleQuickAction = useCallback(
    (prompt: string, mode?: "send" | "enhance") => {
      if (mode === "enhance") {
        if (isEnhancing || isStreaming) return;
        const currentInput = inputRef.current?.getValue() ?? "";
        if (!currentInput.trim()) {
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
            inputRef.current?.setValue(`${currentInput}\n\n[优化失败] ${msg}`);
          })
          .finally(() => setIsEnhancing(false));
        return;
      }
      sendMessage(prompt);
    },
    [sendMessage, isEnhancing, isStreaming, models, activeModelId, pathname]
  );

  return {
    messages,
    isStreaming,
    isEnhancing,
    activeModelId,
    models,
    scrollRef,
    inputRef,
    modelName,
    pendingConfirmation,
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
