"use client";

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

const STATUS_CONFIG: Record<
  PlatformStatus,
  {
    label: string;
    variant: 'secondary' | 'info' | 'success' | 'error';
    icon: typeof Loader2;
  }
> = {
  pending: { label: '待生成', variant: 'secondary', icon: FileText },
  generating: { label: '生成中...', variant: 'info', icon: Loader2 },
  done: { label: '已完成', variant: 'success', icon: CheckCircle2 },
  error: { label: '出错', variant: 'error', icon: AlertCircle },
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
    <div
      className="flex flex-col rounded-2xl p-4"
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
      }}
    >
      {/* 卡片头部 */}
      <div className="flex items-center gap-2 mb-3">
        <div
          className="flex items-center justify-center shrink-0"
          style={{
            width: 32,
            height: 32,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--brand-50)',
            color: 'var(--primary)',
          }}
        >
          <Icon size={16} strokeWidth={1.75} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="truncate"
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--foreground)',
              }}
            >
              {config?.label || platform}
            </span>
            <Badge variant={statusConfig.variant} className="text-[10px]">
              {content.status === 'generating' ? (
                <StatusIcon className="size-3 animate-spin" />
              ) : (
                <StatusIcon className="size-3" />
              )}
              {statusConfig.label}
            </Badge>
          </div>
          <p
            className="mt-0.5"
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 11,
              color: 'var(--muted-foreground)',
            }}
          >
            {content.wordCount}/{content.maxLength} 字符
          </p>
        </div>
      </div>

      {/* 文本编辑区 */}
      <textarea
        value={content.content}
        onChange={(e) => onContentChange(e.target.value)}
        placeholder={content.status === 'pending' ? '点击「开始生成」生成文案...' : ''}
        className="flex-1 min-h-[160px] resize-none rounded-lg border bg-transparent px-3 py-2 text-xs leading-relaxed placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-serif"
        style={{
          borderColor: 'var(--border)',
          background: 'var(--background)',
        }}
        disabled={content.status === 'generating'}
      />

      {/* 错误提示 */}
      {content.error && (
        <div
          className="mt-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
          style={{
            background: 'var(--error-50)',
            color: 'var(--destructive)',
          }}
        >
          <AlertCircle size={12} strokeWidth={1.75} className="shrink-0" />
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11 }}>
            {content.error}
          </span>
        </div>
      )}

      {/* 操作按钮 */}
      <div className="flex items-center gap-2 mt-3">
        <Button
          variant="outline"
          size="xs"
          className="btn-press"
          onClick={onRegenerate}
          disabled={content.status === 'generating'}
        >
          <RefreshCw className={`size-3 mr-1 ${content.status === 'generating' ? 'animate-spin' : ''}`} />
          重新生成
        </Button>
        <Button
          variant="ghost"
          size="xs"
          className="btn-press"
          onClick={handleExport}
          disabled={!content.content}
        >
          <Download className="size-3 mr-1" />
          导出
        </Button>
      </div>
    </div>
  );
}
