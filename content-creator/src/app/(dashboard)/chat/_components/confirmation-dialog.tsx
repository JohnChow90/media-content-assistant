"use client";

import { AlertTriangle, Check, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ToolCallInfo } from "../_hooks/use-chat-logic";

interface ConfirmationDialogProps {
  toolCall: ToolCallInfo;
  onConfirm: () => void;
  onReject: () => void;
}

export function ConfirmationDialog({ toolCall, onConfirm, onReject }: ConfirmationDialogProps) {
  return (
    <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm z-40 flex items-center justify-center p-4">
      <div className="bg-popover border border-border/60 rounded-lg p-5 w-full max-w-sm shadow-float animate-in-scale">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="size-4 text-warning" />
          <h3 className="font-display text-base font-medium text-foreground">操作确认</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-2">
          AI 助手想要执行以下操作：
        </p>
        <div className="bg-muted/60 border border-border/50 rounded-lg p-2.5 mb-4 max-h-40 overflow-y-auto scrollbar-thin">
          <p className="text-xs font-mono">
            <span className="text-primary font-semibold">{toolCall.name}</span>
          </p>
          <pre className="text-xs mt-1 whitespace-pre-wrap break-all text-foreground/80">
            {JSON.stringify(toolCall.args, null, 2)}
          </pre>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onReject}
          >
            <XCircle className="size-3.5 mr-1" />
            取消
          </Button>
          <Button
            size="sm"
            className="flex-1"
            onClick={onConfirm}
          >
            <Check className="size-3.5 mr-1" />
            确认执行
          </Button>
        </div>
      </div>
    </div>
  );
}
