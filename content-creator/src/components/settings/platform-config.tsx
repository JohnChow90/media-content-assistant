'use client';

import { useState, useCallback } from 'react';
import type { Platform } from '@/lib/types';
import {
  getPlatforms,
  updatePlatform,
  resetPlatforms,
} from '@/lib/store/platforms';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { RotateCcw, Save, Check } from 'lucide-react';
import { WechatIcon, ToutiaoIcon, BaijiahaoIcon, PengpaiIcon } from '@/components/icons/platform-logos';

/** 平台 Logo 映射 */
const PLATFORM_LOGOS: Record<string, React.FC<{ className?: string; size?: number; style?: React.CSSProperties }>> = {
  wechat: WechatIcon,
  toutiao: ToutiaoIcon,
  baijiahao: BaijiahaoIcon,
  pengpai: PengpaiIcon,
};

export function PlatformConfig() {
  const [platforms, setPlatforms] = useState<Platform[]>(() => getPlatforms());
  const [saved, setSaved] = useState(false);

  /** 切换平台启用状态 */
  const handleToggle = useCallback((code: string, enabled: boolean) => {
    setPlatforms((prev) =>
      prev.map((p) => (p.code === code ? { ...p, enabled } : p))
    );
  }, []);

  /** 重置为默认配置 */
  const handleReset = useCallback(() => {
    const defaults = resetPlatforms();
    setPlatforms(defaults);
    setSaved(false);
  }, []);

  /** 保存配置到 localStorage */
  const handleSave = useCallback(() => {
    platforms.forEach((p) => {
      updatePlatform(p.code, { enabled: p.enabled });
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [platforms]);

  return (
    <div className="flex flex-col gap-5">
      {/* 操作栏 */}
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw className="size-4" />
          重置默认
        </Button>
        <Button size="sm" onClick={handleSave}>
          {saved ? (
            <>
              <Check className="size-4" />
              已保存
            </>
          ) : (
            <>
              <Save className="size-4" />
              保存
            </>
          )}
        </Button>
      </div>

      {/* 平台网格卡片 */}
      <div className="grid gap-4 sm:grid-cols-2">
        {platforms.map((platform) => {
          const LogoComponent = PLATFORM_LOGOS[platform.code];
          return (
            <div
              key={platform.code}
              className="group relative rounded-2xl border border-black/[0.06] bg-card p-5 transition-all hover:border-black/[0.12] hover:shadow-sm"
            >
              {/* 顶部：Logo + 开关 */}
              <div className="flex items-start justify-between">
                <div
                  className="flex size-11 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                  style={{ backgroundColor: `${platform.color}12` }}
                >
                  {LogoComponent && (
                    <LogoComponent
                      size={24}
                      style={{ color: platform.color }}
                    />
                  )}
                </div>
                <Switch
                  checked={platform.enabled}
                  onCheckedChange={(checked: boolean) =>
                    handleToggle(platform.code, checked)
                  }
                />
              </div>

              {/* 平台信息 */}
              <div className="mt-4">
                <h3 className="text-[15px] font-semibold tracking-tight">
                  {platform.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {platform.description}
                </p>
              </div>

              {/* 底部状态指示 */}
              <div className="mt-4 flex items-center gap-1.5">
                <span
                  className="inline-block size-1.5 rounded-full transition-colors"
                  style={{
                    backgroundColor: platform.enabled ? platform.color : 'oklch(0.7 0 0)',
                  }}
                />
                <span className="text-[11px] text-muted-foreground">
                  {platform.enabled ? '已启用' : '已停用'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
