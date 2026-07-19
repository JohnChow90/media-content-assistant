"use client";

import { Suspense } from "react";
import { ChatHeader } from "./_components/chat-header";
import { ChatMessageList } from "./_components/chat-message-list";
import { ConfirmationDialog } from "./_components/confirmation-dialog";
import { useChatLogic } from "./_hooks/use-chat-logic";
import { QuickActions } from "@/components/ai/quick-actions";
import { ChatInput } from "@/components/ai/chat-input";

/**
 * 智能助手页面
 *
 * 职责：使用 useChatLogic hook 组装布局，
 * 将具体的聊天逻辑委托给子组件和 hook 处理。
 */
export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <ChatPageInner />
    </Suspense>
  );
}

function ChatPageInner() {
  const {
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
  } = useChatLogic();

  return (
    <div className="-mx-6 -mt-6 -mb-20 md:-mx-8 md:-mt-8 lg:-mx-10 lg:-mt-10 flex flex-col min-h-0 h-[calc(100dvh-3.5rem)] animate-in-fade bg-background relative">
      <ChatHeader
        activeModelId={activeModelId}
        models={models}
        isStreaming={isStreaming}
        hasMessages={messages.length > 0}
        onModelChange={handleModelChange}
        onClearMessages={handleClearMessages}
      />

      <ChatMessageList
        ref={scrollRef}
        messages={messages}
        modelName={modelName}
        isStreaming={isStreaming}
        onDelete={handleDeleteMessage}
        onRecall={handleRecallMessage}
        onLike={handleLike}
        onDislike={handleDislike}
        onRetry={handleRetry}
      />

      <div className="border-t border-border/60 shrink-0">
        <div className="max-w-3xl mx-auto px-6 pt-3 md:px-8 lg:px-10">
          <QuickActions
            onAction={handleQuickAction}
            disabled={isStreaming || isEnhancing}
          />
        </div>
        <div className="max-w-3xl mx-auto px-6 pb-6 md:px-8 md:pb-8 lg:px-10 lg:pb-10">
          <ChatInput
            ref={inputRef}
            onSend={sendMessage}
            onStop={handleStopStream}
            streaming={isStreaming}
            disabled={isEnhancing}
            placeholder={isEnhancing ? "正在优化提问..." : "输入消息..."}
          />
        </div>
      </div>

      {pendingConfirmation && (
        <ConfirmationDialog
          toolCall={pendingConfirmation.toolCall}
          onConfirm={pendingConfirmation.onConfirm}
          onReject={pendingConfirmation.onReject}
        />
      )}
    </div>
  );
}
