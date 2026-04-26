'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { AIChatMessage } from '@/lib/types';

interface UseAIChatReturn {
  messages: AIChatMessage[];
  isStreaming: boolean;
  sendMessage: (content: string, modelId?: string) => void;
  clearMessages: () => void;
}

/**
 * AI 聊天 Hook，在组件状态中管理聊天消息（不使用 localStorage，保证性能）。
 *
 * - sendMessage: 添加用户消息后，500ms 延迟添加占位助手回复（后续接入真实 AI API 时替换）
 * - clearMessages: 清空所有消息
 * - isStreaming: 标识是否正在等待回复
 */
export function useAIChat(): UseAIChatReturn {
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 组件卸载时清理定时器，防止内存泄漏
  useEffect(() => {
    return () => {
      if (streamingTimerRef.current) {
        clearTimeout(streamingTimerRef.current);
      }
    };
  }, []);

  const sendMessage = useCallback((content: string, modelId?: string) => {
    if (!content.trim()) return;

    // 添加用户消息
    const userMessage: AIChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsStreaming(true);

    // 500ms 后添加占位助手回复（后续替换为真实 AI API 调用）
    streamingTimerRef.current = setTimeout(() => {
      const assistantMessage: AIChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        role: 'assistant',
        content: `[占位回复] 收到您的消息：「${content.trim().slice(0, 50)}${content.trim().length > 50 ? '...' : ''}」\n\n此功能将在接入 AI API 后提供真实的智能回复。`,
        timestamp: new Date().toISOString(),
        model: modelId,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setIsStreaming(false);
    }, 500);
  }, []);

  const clearMessages = useCallback(() => {
    // 清除正在进行的流式回复定时器
    if (streamingTimerRef.current) {
      clearTimeout(streamingTimerRef.current);
      streamingTimerRef.current = null;
    }
    setMessages([]);
    setIsStreaming(false);
  }, []);

  return { messages, isStreaming, sendMessage, clearMessages };
}
