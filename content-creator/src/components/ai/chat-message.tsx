"use client";

import { useState, useMemo } from "react";
import { Copy, Check, Wrench, CheckCircle, XCircle, Clock, Trash2, Undo2, ThumbsUp, ThumbsDown, RefreshCw } from "lucide-react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/hooks/use-mounted";
import type { AIChatMessage } from "@/lib/types";

interface ChatMessageProps {
  message: AIChatMessage;
  modelName?: string;
  onDelete?: (id: string) => void;
  onRecall?: (id: string) => void;
  onLike?: (id: string) => void;
  onDislike?: (id: string) => void;
  onRetry?: (id: string) => void;
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) {
    return date.toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getToolStatusIcon(status: string) {
  switch (status) {
    case "pending":
      return <Clock className="size-3 text-muted-foreground" />;
    case "executing":
    case "confirmed":
      return <Wrench className="size-3 text-info animate-spin" />;
    case "done":
      return <CheckCircle className="size-3 text-success" />;
    case "rejected":
      return <XCircle className="size-3 text-destructive" />;
    default:
      return <Wrench className="size-3 text-muted-foreground" />;
  }
}

export function ChatMessage({ message, modelName, onDelete, onRecall, onLike, onDislike, onRetry }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"like" | "dislike" | null>(null);
  const mounted = useMounted();
  const isUser = message.role === "user";

  // 使用 useMemo 缓存格式化后的时间戳，避免 hydration 不匹配
  const formattedTimestamp = useMemo(() => {
    if (!mounted) return "";
    return formatTimestamp(message.timestamp);
  }, [mounted, message.timestamp]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 降级方案
      const textarea = document.createElement("textarea");
      textarea.value = message.content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={cn(
        "flex gap-2.5",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* 头像 */}
      <Avatar className="size-7 shrink-0 mt-0.5">
        <AvatarFallback
          className={cn(
            "text-xs font-medium",
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-brand-50 text-primary"
          )}
        >
          {isUser ? "U" : "AI"}
        </AvatarFallback>
      </Avatar>

      {/* 消息内容 */}
      <div
        className={cn(
          "flex flex-col gap-1 max-w-[85%]",
          isUser ? "items-end" : "items-start"
        )}
      >
        {/* 工具调用展示 */}
        {!isUser && message.toolCalls && message.toolCalls.length > 0 && (
          <div className="bg-muted/50 border border-border/60 rounded-lg p-2 space-y-1.5 w-full">
            {message.toolCalls.map((tc) => (
              <div key={tc.id} className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  {getToolStatusIcon(tc.status)}
                  <span className="font-mono text-muted-foreground">{tc.name}</span>
                  {tc.status === "pending" && (
                    <span className="text-muted-foreground">等待确认...</span>
                  )}
                  {tc.status === "executing" && (
                    <span className="text-info">执行中...</span>
                  )}
                  {tc.status === "confirmed" && (
                    <span className="text-success">已确认</span>
                  )}
                  {tc.status === "done" && (
                    <span className="text-success">完成</span>
                  )}
                  {tc.status === "rejected" && (
                    <span className="text-destructive">已取消</span>
                  )}
                </div>
                {tc.args && Object.keys(tc.args).length > 0 && (
                  <pre className="text-[10px] text-muted-foreground bg-background/70 rounded px-1.5 py-1 overflow-x-auto max-h-20 whitespace-pre-wrap break-all">
                    {JSON.stringify(tc.args, null, 1)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}

        <div
          className={cn(
            "rounded-lg px-3.5 py-2.5 text-sm leading-relaxed",
            isUser
              ? "bg-primary text-primary-foreground rounded-br-sm"
              : "bg-card border border-border/50 text-foreground rounded-bl-sm font-serif"
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-pre:my-2 prose-blockquote:my-1 prose-table:text-xs [&_p]:break-words [&_pre]:whitespace-pre-wrap [&_code]:break-all [&_a]:break-all">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ href, children }) => {
                    if (href?.startsWith('/')) {
                      return <Link href={href} className="text-primary hover:underline break-all">{children}</Link>;
                    }
                    return <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">{children}</a>;
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* 底部信息栏：时间戳 + 操作按钮 */}
        <div
          className={cn(
            "flex items-center gap-1 text-[11px] text-muted-foreground",
            isUser ? "flex-row-reverse" : "flex-row"
          )}
        >
          <span>{formattedTimestamp}</span>
          {!isUser && modelName && (
            <span className="opacity-60">· {modelName}</span>
          )}
          <div className={cn("flex items-center gap-0.5", isUser ? "opacity-0 group-hover/message:opacity-100 hover:opacity-100 transition-opacity" : "")}>
            {!isUser && onLike && (
              <TooltipProvider delay={300}>
                <Tooltip>
                  <TooltipTrigger
                    render={(
                      <button
                        onClick={() => { setFeedback(feedback === "like" ? null : "like"); onLike(message.id); }}
                        className={cn("p-1 rounded hover:bg-muted-foreground/10 transition-colors", feedback === "like" && "text-primary")}
                      />
                    )}
                  >
                    <ThumbsUp className={cn("size-3", feedback === "like" && "fill-current text-primary")} />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    {feedback === "like" ? "已点赞" : "赞"}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {!isUser && onDislike && (
              <TooltipProvider delay={300}>
                <Tooltip>
                  <TooltipTrigger
                    render={(
                      <button
                        onClick={() => { setFeedback(feedback === "dislike" ? null : "dislike"); onDislike(message.id); }}
                        className={cn("p-1 rounded hover:bg-muted-foreground/10 transition-colors", feedback === "dislike" && "text-destructive")}
                      />
                    )}
                  >
                    <ThumbsDown className={cn("size-3", feedback === "dislike" && "fill-current text-destructive")} />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    {feedback === "dislike" ? "已反馈" : "踩"}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            <TooltipProvider delay={300}>
              <Tooltip>
                <TooltipTrigger
                  render={<button onClick={handleCopy} className="p-1 rounded hover:bg-muted-foreground/10 transition-colors" />}
                >
                  {copied ? (
                    <Check className="size-3 text-success" />
                  ) : (
                    <Copy className="size-3" />
                  )}
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {copied ? "已复制" : "复制"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {isUser && onDelete && (
              <TooltipProvider delay={300}>
                <Tooltip>
                  <TooltipTrigger
                    render={<button onClick={() => onDelete(message.id)} className="p-1 rounded hover:bg-muted-foreground/10 transition-colors" />}
                  >
                    <Trash2 className="size-3" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    删除
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {isUser && onRecall && (
              <TooltipProvider delay={300}>
                <Tooltip>
                  <TooltipTrigger
                    render={<button onClick={() => onRecall(message.id)} className="p-1 rounded hover:bg-muted-foreground/10 transition-colors" />}
                  >
                    <Undo2 className="size-3" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    撤回
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {!isUser && onRetry && message.content.trim() && !message.content.startsWith("[") && (
              <TooltipProvider delay={300}>
                <Tooltip>
                  <TooltipTrigger
                    render={<button onClick={() => onRetry(message.id)} className="p-1 rounded hover:bg-muted-foreground/10 transition-colors" />}
                  >
                    <RefreshCw className="size-3" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    重试
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
