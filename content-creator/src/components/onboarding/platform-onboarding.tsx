'use client';

/**
 * 主渠道选择弹窗（Pro 升级版新增）
 *
 * 用户首次进入时弹出，选择 1 个主渠道（免费使用）。
 * 其他渠道需要升级 Pro。
 *
 * 用法：放在 dashboard layout 里，根据 onboarding 状态决定是否显示。
 */

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  ALL_PLATFORMS,
  setPrimaryPlatform,
  type PlatformCode,
} from '@/lib/store/user-store';
import {
  FileText,
  Megaphone,
  MessageSquare,
  Video,
  Smartphone,
  Newspaper,
  Check,
  type LucideIcon,
} from 'lucide-react';

// 图标映射（ALL_PLATFORMS 里的 icon 是字符串名，这里转成组件）
const ICON_MAP: Record<string, LucideIcon> = {
  FileText,
  Megaphone,
  MessageSquare,
  Video,
  Smartphone,
  Newspaper,
};

export interface PlatformOnboardingProps {
  /** 是否显示（通常是用户已登录但未选主渠道） */
  open: boolean;
  /** 选完后回调 */
  onComplete?: (platform: PlatformCode) => void;
}

export function PlatformOnboarding({
  open,
  onComplete,
}: PlatformOnboardingProps) {
  const [selected, setSelected] = useState<PlatformCode | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // P8: 显示错误提示，避免 setPrimaryPlatform 抛错时弹窗卡住
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      setPrimaryPlatform(selected);
      onComplete?.(selected);
    } catch (err) {
      // P8: 错误提示给用户看，弹窗保持打开让用户能重试
      setError(err instanceof Error ? err.message : '设置主渠道失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>选择你的主渠道</DialogTitle>
          <DialogDescription>
            首次使用请选择 1 个主渠道，可免费使用该渠道的全部功能。
            其他渠道的内容分发需要升级 Pro。
          </DialogDescription>
        </DialogHeader>

        {/* 渠道网格 */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 py-2">
          {ALL_PLATFORMS.map((p) => {
            const Icon = ICON_MAP[p.icon] || FileText;
            const isSelected = selected === p.code;
            return (
              <button
                key={p.code}
                type="button"
                onClick={() => setSelected(p.code)}
                className={cn(
                  'relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all',
                  isSelected
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'border-border bg-card hover:border-primary/40 hover:bg-muted/40',
                )}
              >
                {/* 选中标记 */}
                {isSelected && (
                  <div className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3" />
                  </div>
                )}

                <div
                  className={cn(
                    'flex size-9 items-center justify-center rounded-lg',
                    isSelected ? 'bg-primary/10' : 'bg-muted',
                  )}
                >
                  <Icon
                    className={cn(
                      'size-4',
                      isSelected ? 'text-primary' : 'text-muted-foreground',
                    )}
                  />
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-foreground">
                      {p.label}
                    </span>
                    {p.code === 'wechat' && (
                      <Badge variant="secondary" className="text-[9px] px-1 py-0">
                        推荐
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] leading-snug text-muted-foreground line-clamp-2">
                    {p.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* 提示 */}
        <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          选好后可到「系统设置」修改主渠道。Pro 用户可使用全部 6 个渠道。
        </div>

        {/* P8: 错误提示 */}
        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        {/* 按钮 */}
        <div className="flex justify-end gap-2 pt-2">
          <Button
            disabled={!selected || submitting}
            onClick={handleSubmit}
          >
            {submitting ? '保存中...' : '确认选择'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
