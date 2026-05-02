'use client';

import { useState, useCallback } from 'react';
import type { Platform } from '@/lib/types';
import {
  getPlatforms,
  updatePlatform,
  resetPlatforms,
} from '@/lib/store/platforms';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { RotateCcw, Save, Check, ChevronDown, ChevronUp, CircleHelp, Eye, EyeOff } from 'lucide-react';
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
  /** 记录哪些平台展开了 API 配置 */
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  /** 记录哪些密钥字段当前可见 */
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});

  /** 切换平台启用状态 */
  const handleToggle = useCallback((code: string, enabled: boolean) => {
    setPlatforms((prev) =>
      prev.map((p) => (p.code === code ? { ...p, enabled } : p))
    );
  }, []);

  /** 切换展开/收起 API 配置 */
  const handleToggleExpand = useCallback((code: string) => {
    setExpanded((prev) => ({ ...prev, [code]: !prev[code] }));
  }, []);

  /** 切换密钥可见性 */
  const handleToggleSecret = useCallback((fieldKey: string) => {
    setVisibleSecrets((prev) => ({ ...prev, [fieldKey]: !prev[fieldKey] }));
  }, []);

  /** 更新 API 参数值 */
  const handleApiValueChange = useCallback(
    (platformCode: string, fieldKey: string, value: string) => {
      setPlatforms((prev) =>
        prev.map((p) =>
          p.code === platformCode
            ? { ...p, apiValues: { ...p.apiValues, [fieldKey]: value } }
            : p
        )
      );
    },
    []
  );

  /** 重置为默认配置 */
  const handleReset = useCallback(() => {
    const defaults = resetPlatforms();
    setPlatforms(defaults);
    setExpanded({});
    setVisibleSecrets({});
    setSaved(false);
  }, []);

  /** 保存配置到 localStorage */
  const handleSave = useCallback(() => {
    platforms.forEach((p) => {
      updatePlatform(p.code, {
        enabled: p.enabled,
        apiValues: p.apiValues,
      });
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [platforms]);

  /** 检查平台是否已配置完成（仅检查必填项） */
  const isConfigured = (platform: Platform) => {
    if (!platform.apiFields.length) return false;
    const requiredFields = platform.apiFields.filter((field) => field.required);
    if (!requiredFields.length) return false;
    return requiredFields.every(
      (field) => platform.apiValues[field.key]?.trim()
    );
  };

  /** 检查平台是否部分配置 */
  const isPartialConfigured = (platform: Platform) => {
    if (!platform.apiFields.length) return false;
    const filledCount = platform.apiFields.filter(
      (field) => platform.apiValues[field.key]?.trim()
    ).length;
    return filledCount > 0 && filledCount < platform.apiFields.length;
  };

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

      {/* 平台卡片列表 */}
      <div className="flex flex-col gap-4">
        {platforms.map((platform) => {
          const LogoComponent = PLATFORM_LOGOS[platform.code];
          const isExpanded = expanded[platform.code];
          const configured = isConfigured(platform);
          const partial = isPartialConfigured(platform);

          return (
            <div
              key={platform.code}
              className="rounded-2xl border border-black/[0.06] bg-card transition-all hover:border-black/[0.12] hover:shadow-sm"
            >
              {/* 平台信息头部 */}
              <div className="flex items-center gap-4 p-5">
                {/* Logo */}
                <div
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${platform.color}12` }}
                >
                  {LogoComponent && (
                    <LogoComponent size={24} style={{ color: platform.color }} />
                  )}
                </div>

                {/* 名称和描述 */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold tracking-tight">
                      {platform.name}
                    </h3>
                    {configured && (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-600">
                        已配置
                      </span>
                    )}
                    {partial && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-600">
                        部分配置
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {platform.description}
                  </p>
                </div>

                {/* 开关 */}
                <Switch
                  checked={platform.enabled}
                  onCheckedChange={(checked: boolean) =>
                    handleToggle(platform.code, checked)
                  }
                />

                {/* 展开/收起按钮 */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="size-8 p-0 text-muted-foreground"
                  onClick={() => handleToggleExpand(platform.code)}
                >
                  {isExpanded ? (
                    <ChevronUp className="size-4" />
                  ) : (
                    <ChevronDown className="size-4" />
                  )}
                </Button>
              </div>

              {/* API 参数配置区域（可展开） */}
              {isExpanded && platform.apiFields.length > 0 && (
                <div className="border-t border-black/[0.06] bg-muted/30 px-5 py-4">
                  <div className="mb-3 flex items-center gap-2">
                    <h4 className="text-sm font-medium">API 接入配置</h4>
                    <span className="text-[11px] text-muted-foreground">
                      共 {platform.apiFields.length} 个参数
                    </span>
                  </div>

                  <div className="flex flex-col gap-4">
                    {platform.apiFields.map((field) => {
                      const secretVisible = visibleSecrets[field.key];
                      return (
                        <div key={field.key} className="flex flex-col gap-1.5">
                          {/* 标签行 */}
                          <div className="flex items-center gap-1.5">
                            <label className="text-[13px] font-medium">
                              {field.label}
                            </label>
                            {field.required && (
                              <span className="text-[10px] font-medium text-red-500">
                                必填
                              </span>
                            )}
                            {/* 帮助提示 */}
                            <div className="group/help relative">
                              <CircleHelp className="size-3.5 text-muted-foreground/60 cursor-help" />
                              <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 opacity-0 transition-opacity group-hover/help:opacity-100">
                                <div className="max-w-xs whitespace-normal rounded-lg bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-lg border">
                                  {field.helpText}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 输入框行 */}
                          <div className="flex items-center gap-2">
                            {field.multiline ? (
                              <Textarea
                                value={platform.apiValues[field.key] || ''}
                                onChange={(e) =>
                                  handleApiValueChange(
                                    platform.code,
                                    field.key,
                                    e.target.value
                                  )
                                }
                                placeholder={field.placeholder}
                                className="text-sm min-h-[60px]"
                              />
                            ) : (
                              <Input
                                type={field.secret && !secretVisible ? 'password' : 'text'}
                                value={platform.apiValues[field.key] || ''}
                                onChange={(e) =>
                                  handleApiValueChange(
                                    platform.code,
                                    field.key,
                                    e.target.value
                                  )
                                }
                                placeholder={field.placeholder}
                                className="h-9 text-sm"
                              />
                            )}
                            {field.secret && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="size-9 shrink-0 p-0 text-muted-foreground"
                                onClick={() => handleToggleSecret(field.key)}
                                type="button"
                              >
                                {secretVisible ? (
                                  <EyeOff className="size-4" />
                                ) : (
                                  <Eye className="size-4" />
                                )}
                              </Button>
                            )}
                          </div>

                          {/* 获取方法提示 */}
                          <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                            💡 {field.helpText}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* 注意事项 */}
                  {platform.notes && platform.notes.length > 0 && (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                      <div className="mb-2 text-xs font-medium text-amber-800">
                        ⚠️ 注意事项
                      </div>
                      <ul className="flex flex-col gap-1.5">
                        {platform.notes.map((note, index) => (
                          <li key={index} className="text-[11px] leading-relaxed text-amber-700">
                            {index + 1}. {note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
