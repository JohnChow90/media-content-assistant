'use client';

import { useState, useCallback } from 'react';
import type { Platform } from '@/lib/types';
import {
  getPlatforms,
  updatePlatform,
  resetPlatforms,
} from '@/lib/store/platforms';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { RotateCcw, Save, Check, Globe } from 'lucide-react';
import {
  MessageCircle,
  Newspaper,
  PenTool,
  Bird,
} from 'lucide-react';

/** 平台图标映射 */
const PLATFORM_ICONS: Record<string, React.ElementType> = {
  MessageCircle,
  Newspaper,
  PenTool,
  Bird,
};

export function PlatformConfig() {
  const [platforms, setPlatforms] = useState<Platform[]>(() => getPlatforms());
  const [saved, setSaved] = useState(false);

  /** 切换平台启用状态 */
  const handleToggle = useCallback((code: string, enabled: boolean) => {
    setPlatforms((prev) => {
      const updated = prev.map((p) =>
        p.code === code ? { ...p, enabled } : p
      );
      return updated;
    });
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
    <div className="flex flex-col gap-4">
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

      <Separator />

      {/* 平台列表 */}
      <div className="flex flex-col gap-3">
        {platforms.map((platform) => {
          const IconComponent = PLATFORM_ICONS[platform.icon] || Globe;
          return (
            <Card
              key={platform.code}
              className="overflow-hidden border-l-4"
              style={{ borderLeftColor: platform.color }}
            >
              <CardContent className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  {/* 颜色图标 */}
                  <div
                    className="flex size-9 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${platform.color}15` }}
                  >
                    <IconComponent
                      className="size-4"
                      style={{ color: platform.color }}
                    />
                  </div>
                  {/* 平台信息 */}
                  <div>
                    <CardTitle className="text-sm font-medium">
                      {platform.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {platform.description}
                    </CardDescription>
                  </div>
                </div>
                {/* 启用开关 */}
                <Switch
                  checked={platform.enabled}
                  onCheckedChange={(checked: boolean) =>
                    handleToggle(platform.code, checked)
                  }
                />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
