"use client";

import { forwardRef } from "react";
import { ChatMessage } from "@/components/ai/chat-message";
import type { AIChatMessage } from "@/lib/types";
import { ChatEmptyState } from "./chat-empty-state";
import { StreamingIndicator } from "./streaming-indicator";

interface ChatMessageListProps {
  messages: AIChatMessage[];
  modelName: string;
  isStreaming: boolean;
  onDelete: (id: string) => void;
  onRecall: (id: string) => void;
  onLike: (id: string) => void;
  onDislike: (id: string) => void;
  onRetry: (id: string) => void;
}

export const ChatMessageList = forwardRef<HTMLDivElement, ChatMessageListProps>(
  function ChatMessageList(
    { messages, modelName, isStreaming, onDelete, onRecall, onLike, onDislike, onRetry },
    ref
  ) {
    const showStreamingIndicator =
      isStreaming &&
      messages.length > 0 &&
      messages[messages.length - 1].role === "assistant" &&
      !messages[messages.length - 1].content;

    return (
      <div ref={ref} className="flex-1 overflow-y-auto px-6 py-6 md:px-8 lg:px-10 space-y-5 min-h-0 scrollbar-thin">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && <ChatEmptyState />}
          {messages.map((message) => (
            <div key={message.id} className="group/message">
              <ChatMessage
                message={message}
                modelName={modelName}
                onDelete={onDelete}
                onRecall={onRecall}
                onLike={onLike}
                onDislike={onDislike}
                onRetry={onRetry}
              />
            </div>
          ))}
          {showStreamingIndicator && <StreamingIndicator />}
        </div>
      </div>
    );
  }
);
