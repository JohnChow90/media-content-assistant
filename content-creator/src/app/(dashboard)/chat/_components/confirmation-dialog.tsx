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
    <div className="absolute inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
      <div className="bg-background border rounded-lg p-4 w-full max-w-sm shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="size-4 text-amber-500" />
          <h3 className="text-sm font-semibold">操作确认</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-2">
          AI 助手想要执行以下操作：
        </p>
        <div className="bg-muted rounded p-2 mb-4 max-h-40 overflow-y-auto">
          <p className="text-xs font-mono">
            <span className="text-primary font-semibold">{toolCall.name}</span>
          </p>
          <pre className="text-xs mt-1 whitespace-pre-wrap break-all">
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
