"use client";

import { useState } from "react";
import {
  Megaphone,
  MessageSquare,
  Video,
  Smartphone,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  Download,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { downloadFile } from "@/lib/utils/export";
import type { PlatformType, PlatformContent, PlatformStatus } from "@/lib/distribution/types";
import { getPlatformConfig } from "@/lib/distribution/types";

interface PlatformCardProps {
  platform: PlatformType;
  content: PlatformContent;
  onContentChange: (content: string) => void;
  onRegenerate: () => void;
}

const PLATFORM_ICONS: Record<PlatformType, typeof Megaphone> = {
  xiaohongshu: Megaphone,
  zhihu: MessageSquare,
  video: Video,
  douyin: Smartphone,
};

const STATUS_CONFIG: Record<PlatformStatus, { label: string; color: string; icon: typeof Loader2 }> = {
  pending: { label: '待生成', color: 'bg-muted text-muted-foreground', icon: FileText },
  generating: { label: '生成中...', color: 'bg-info/10 text-info border-info/20', icon: Loader2 },
  done: { label: '已完成', color: 'bg-success/10 text-success border-success/20', icon: CheckCircle2 },
  error: { label: '出错', color: 'bg-destructive/10 text-destructive border-destructive/20', icon: AlertCircle },
};

export function PlatformCard({ platform, content, onContentChange, onRegenerate }: PlatformCardProps) {
  const config = getPlatformConfig(platform);
  const Icon = PLATFORM_ICONS[platform];
  const statusConfig = STATUS_CONFIG[content.status];
  const StatusIcon = statusConfig.icon;

  const handleExport = () => {
    const filename = `${platform}_${Date.now()}.txt`;
    downloadFile(content.content, filename, 'text/plain;charset=utf-8');
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="p-3 pb-0 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary/10 shrink-0">
            <Icon className="size-3.5 text-primary" />
          </div>
          <CardTitle className="text-sm font-medium truncate">
            {config?.label || platform}
          </CardTitle>
          <Badge
            variant="outline"
            className={`text-[10px] px-1.5 py-0 h-5 ${statusConfig.color}`}
          >
            {content.status === 'generating' ? (
              <StatusIcon className="size-3 animate-spin mr-0.5" />
            ) : (
              <StatusIcon className="size-3 mr-0.5" />
            )}
            {statusConfig.label}
          </Badge>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10px] text-muted-foreground tabular-nums">
            {content.wordCount}/{content.maxLength}
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-3 flex-1 flex flex-col gap-2">
        <textarea
          value={content.content}
          onChange={(e) => onContentChange(e.target.value)}
          placeholder={content.status === 'pending' ? '点击「开始生成」生成文案...' : ''}
          className="flex-1 min-h-[180px] resize-none rounded-md border border-input bg-transparent px-3 py-2 text-xs leading-relaxed shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
          disabled={content.status === 'generating'}
        />

        {content.error && (
          <p className="text-[11px] text-destructive flex items-center gap-1">
            <AlertCircle className="size-3" />
            {content.error}
          </p>
        )}

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="xs"
            className="text-xs h-7"
            onClick={onRegenerate}
            disabled={content.status === 'generating'}
          >
            <RefreshCw className={`size-3 mr-1 ${content.status === 'generating' ? 'animate-spin' : ''}`} />
            重新生成
          </Button>
          <Button
            variant="ghost"
            size="xs"
            className="text-xs h-7"
            onClick={handleExport}
            disabled={!content.content}
          >
            <Download className="size-3 mr-1" />
            导出
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
