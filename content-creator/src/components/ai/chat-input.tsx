"use client";

import {
  useState,
  useRef,
  useCallback,
  useImperativeHandle,
  forwardRef,
  type KeyboardEvent,
} from "react";
import { Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (content: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  streaming?: boolean;
  placeholder?: string;
}

/**
 * ChatInput 暴露给父组件的命令式 API
 * - getValue：读取当前输入框内容（提示词增强时需要拿原始提问）
 * - setValue：设置输入框内容（增强完成后回填）
 */
export interface ChatInputRef {
  getValue: () => string;
  setValue: (v: string) => void;
}

export const ChatInput = forwardRef<ChatInputRef, ChatInputProps>(
  function ChatInput(
    {
      onSend,
      onStop,
      disabled = false,
      streaming = false,
      placeholder = "输入消息，Shift+Enter 换行...",
    },
    ref,
  ) {
    const [value, setValue] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // 自动调整高度
    const autoResize = useCallback(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }, []);

    // 暴露 getValue/setValue 给父组件
    useImperativeHandle(
      ref,
      () => ({
        getValue: () => value,
        setValue: (v: string) => {
          setValue(v);
          // 设置值后等一帧再调整高度，确保 DOM 已更新
          requestAnimationFrame(autoResize);
        },
      }),
      [value, autoResize],
    );

    const handleSend = useCallback(() => {
      const trimmed = value.trim();
      if (!trimmed || disabled || streaming) return;
      onSend(trimmed);
      setValue("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }, [value, disabled, streaming, onSend]);

    const handleStop = useCallback(() => {
      onStop?.();
    }, [onStop]);

    const handleKeyDown = useCallback(
      (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (streaming && e.key === "Escape") {
          e.preventDefault();
          handleStop();
          return;
        }
        if (e.key === "Enter" && !e.shiftKey && !streaming) {
          e.preventDefault();
          handleSend();
        }
      },
      [handleSend, handleStop, streaming],
    );

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setValue(e.target.value);
        const target = e.target;
        target.style.height = "auto";
        target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
      },
      [],
    );

    const isStreamingActive = streaming;

    return (
      <div className="flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            "min-h-[36px] max-h-[120px] resize-none text-sm",
            "focus-visible:ring-1",
          )}
          rows={1}
        />
        {isStreamingActive ? (
          <Button
            size="icon"
            variant="destructive"
            onClick={handleStop}
            aria-label="停止生成"
            className="shrink-0 animate-pulse"
          >
            <Square className="size-3.5 fill-current" />
          </Button>
        ) : (
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!value.trim() || disabled}
            aria-label="发送消息"
            className="shrink-0"
          >
            <Send className="size-4" />
          </Button>
        )}
      </div>
    );
  },
);
