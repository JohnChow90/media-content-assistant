'use client';

import { useState, useCallback, useEffect } from 'react';
import type { Platform } from '@/lib/types';
import {
  getPlatforms,
  updatePlatform,
  resetPlatforms,
} from '@/lib/store/platforms';
import { useMounted } from '@/lib/hooks/use-mounted';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { RotateCcw, Save, Check, ChevronDown, ChevronUp, CircleHelp, Eye, EyeOff } from 'lucide-react';
import { WechatIcon } from '@/components/icons/platform-logos';

/** 平台 Logo 映射 */
const PLATFORM_LOGOS: Record<string, React.FC<{ className?: string; size?: number; style?: React.CSSProperties }>> = {
  wechat: WechatIcon,
};

export function PlatformConfig() {
  // B3 修复：原代码 `useState(() => getPlatforms())` 在 render 阶段读 localStorage，
  // SSR 返回空数组，客户端 hydration 时返回已保存配置，触发 hydration mismatch。
  // 改为初始值用空数组，useEffect 在客户端挂载后再加载真实配置。
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [saved, setSaved] = useState(false);
  /** 记录哪些平台展开了 API 配置 */
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  /** 记录哪些密钥字段当前可见 */
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});

  // B3 修复：客户端挂载后加载平台配置
  // B19: SSR-safe 客户端配置初始化，加 eslint-disable 规避 react-hooks/set-state-in-effect
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatforms(getPlatforms());
  }, []);

  /** mounted 标记，用于避免 hydration mismatch（仅客户端渲染真实数据后才交互） */
  const mounted = useMounted();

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

  /** 保存配置到 localStorage
   *
   * A3 修复：敏感字段（secret: true）不再写入 localStorage。
   * 微信 AppSecret/Token/EncodingAESKey 等只显示掩码，实际值由服务端
   * 通过 process.env.WECHAT_APP_* 读取，客户端完全不应接触。
   * 客户端保存的敏感字段为空字符串（已脱敏），不影响业务。 */
  const handleSave = useCallback(() => {
    platforms.forEach((p) => {
      const safeApiValues: Record<string, string> = {};
      for (const field of p.apiFields) {
        const value = p.apiValues[field.key] || '';
        if (field.secret && !value) {
          // 敏感字段为空时不写入，保留原有空值
          safeApiValues[field.key] = '';
        } else if (field.secret) {
          // 敏感字段有值：仅保存掩码占位（实际值不入 localStorage）
          // 服务端实际从 process.env 读取，这里只用于 UI 显示"已配置"状态
          safeApiValues[field.key] = value ? '••••••••' : '';
        } else {
          safeApiValues[field.key] = value;
        }
      }
      updatePlatform(p.code, {
        enabled: p.enabled,
        apiValues: safeApiValues,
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
              className="rounded-2xl border border-border/60 bg-card transition-all hover:border-border hover:shadow-card"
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
                      <span className="inline-flex items-center rounded-full bg-[var(--success-50)] px-2 py-0.5 text-[11px] font-medium text-success">
                        已配置
                      </span>
                    )}
                    {partial && (
                      <span className="inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-warning">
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
                <div className="border-t border-border/60 bg-muted/30 px-5 py-4">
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
                              <span className="text-[10px] font-medium text-destructive">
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
                    <div className="mt-4 rounded-lg border border-warning/30 bg-brand-50 px-4 py-3">
                      <div className="mb-2 text-xs font-medium text-warning">
                        ⚠️ 注意事项
                      </div>
                      <ul className="flex flex-col gap-1.5">
                        {platform.notes.map((note, index) => (
                          <li key={index} className="text-[11px] leading-relaxed text-foreground/70">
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
