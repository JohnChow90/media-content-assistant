"use client";

import {
  Megaphone,
  MessageSquare,
  Video,
  Smartphone,
  Newspaper,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  Download,
  FileText,
  Lock,
  ImageIcon,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { downloadFile } from "@/lib/utils/export";
import type { PlatformType, PlatformContent, PlatformStatus } from "@/lib/distribution/types";
import { getPlatformConfig } from "@/lib/distribution/types";

interface PlatformCardProps {
  platform: PlatformType;
  content: PlatformContent;
  onContentChange: (content: string) => void;
  onRegenerate: () => void;
  /** 是否被 Pro 锁定（非主渠道且非 Pro 用户） */
  isLocked?: boolean;
  /** 点击锁定卡片时的回调（弹出升级引导） */
  onLockedClick?: () => void;
  /** 重新生成封面图 */
  onRegenerateCover?: () => void;
}

const PLATFORM_ICONS: Record<PlatformType, LucideIcon> = {
  xiaohongshu: Megaphone,
  zhihu: MessageSquare,
  shipinhao: Video,
  douyin: Smartphone,
  toutiao: Newspaper,
};

const STATUS_CONFIG: Record<
  PlatformStatus,
  {
    label: string;
    variant: 'secondary' | 'info' | 'success' | 'error';
    icon: LucideIcon;
  }
> = {
  pending: { label: '待生成', variant: 'secondary', icon: FileText },
  generating: { label: '生成中...', variant: 'info', icon: Loader2 },
  done: { label: '已完成', variant: 'success', icon: CheckCircle2 },
  error: { label: '出错', variant: 'error', icon: AlertCircle },
};

export function PlatformCard({
  platform,
  content,
  onContentChange,
  onRegenerate,
  isLocked = false,
  onLockedClick,
  onRegenerateCover,
}: PlatformCardProps) {
  const config = getPlatformConfig(platform);
  const Icon = PLATFORM_ICONS[platform] || FileText;
  const statusConfig = STATUS_CONFIG[content.status];
  const StatusIcon = statusConfig.icon;

  const handleExport = () => {
    const filename = `${platform}_${Date.now()}.txt`;
    downloadFile(content.content, filename, 'text/plain;charset=utf-8');
  };

  // ─── 锁定状态 ───────────────────────────────────────
  if (isLocked) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-2xl p-6 min-h-[280px] relative cursor-pointer transition-all hover:border-primary/40"
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
        }}
        onClick={onLockedClick}
      >
        <div
          className="flex size-12 items-center justify-center rounded-xl mb-3"
          style={{
            background: 'var(--muted)',
            color: 'var(--muted-foreground)',
          }}
        >
          <Lock size={20} strokeWidth={1.75} />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Icon size={14} strokeWidth={1.75} style={{ color: 'var(--muted-foreground)' }} />
          <span
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--foreground)',
            }}
          >
            {config?.label || platform}
          </span>
        </div>
        <p
          className="text-center"
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 12,
            color: 'var(--muted-foreground)',
          }}
        >
          升级 Pro 解锁此渠道
        </p>
        <Button
          variant="outline"
          size="xs"
          className="mt-3 btn-press"
          onClick={(e) => {
            e.stopPropagation();
            onLockedClick?.();
          }}
        >
          了解 Pro
        </Button>
      </div>
    );
  }

  // ─── 正常状态 ───────────────────────────────────────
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

      {/* 封面图（小红书/头条号） */}
      {config?.supportsCoverImage && content.coverImage && (
        <div className="mb-3 relative rounded-lg overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={content.coverImage}
            alt={`${config.label}封面`}
            className="w-full h-32 object-cover"
          />
          <Button
            variant="ghost"
            size="xs"
            className="absolute bottom-1 right-1 btn-press"
            style={{
              background: 'rgba(0,0,0,0.5)',
              color: 'white',
              borderColor: 'transparent',
            }}
            onClick={onRegenerateCover}
            disabled={content.coverStatus === 'generating'}
          >
            {content.coverStatus === 'generating' ? (
              <Loader2 className="size-3 mr-1 animate-spin" />
            ) : (
              <ImageIcon className="size-3 mr-1" />
            )}
            {content.coverStatus === 'generating' ? '生成中' : '换封面'}
          </Button>
        </div>
      )}

      {/* 封面图生成中占位 */}
      {config?.supportsCoverImage && content.coverStatus === 'generating' && !content.coverImage && (
        <div
          className="mb-3 flex items-center justify-center h-32 rounded-lg border border-dashed"
          style={{
            borderColor: 'var(--border)',
            background: 'var(--muted)',
            color: 'var(--muted-foreground)',
          }}
        >
          <Loader2 size={16} className="animate-spin mr-2" />
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12 }}>
            封面图生成中...
          </span>
        </div>
      )}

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

      {/* 违规词提示 */}
      {content.violationHits && content.violationHits.length > 0 && (
        <div
          className="mt-2 px-2.5 py-1.5 rounded-lg"
          style={{
            background: 'var(--error-50)',
            color: 'var(--destructive)',
          }}
        >
          <div className="flex items-center gap-1.5 mb-1">
            <AlertCircle size={12} strokeWidth={1.75} className="shrink-0" />
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600 }}>
              命中 {content.violationHits.length} 个违规词
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {content.violationHits.slice(0, 8).map((word, i) => (
              <span
                key={i}
                className="px-1.5 py-0.5 rounded text-[10px]"
                style={{
                  background: 'var(--destructive)',
                  color: 'white',
                }}
              >
                {word}
              </span>
            ))}
            {content.violationHits.length > 8 && (
              <span className="text-[10px]" style={{ color: 'var(--destructive)' }}>
                +{content.violationHits.length - 8}
              </span>
            )}
          </div>
        </div>
      )}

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
          <RefreshCw className={cn('size-3 mr-1', content.status === 'generating' && 'animate-spin')} />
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
