'use client';

import { useState, useCallback } from 'react';
import type { AIModel, AISettings } from '@/lib/types';
import {
  getAISettings,
  updateAISettings,
  setActiveModel,
} from '@/lib/store/ai-settings';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Save,
  Check,
  Key,
  Bot,
  Eye,
  EyeOff,
  Star,
} from 'lucide-react';

/** Provider 显示名称映射 */
const PROVIDER_LABELS: Record<string, string> = {
  openai: 'OpenAI',
  qwen: '通义千问',
  wenxin: '文心一言',
  zhipu: '智谱',
};

/** Provider 颜色映射 */
const PROVIDER_COLORS: Record<string, string> = {
  openai: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  qwen: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  wenxin: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  zhipu: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
};

export function AIModelConfig() {
  const [settings, setSettings] = useState<AISettings>(() => getAISettings());
  const [systemPrompt, setSystemPrompt] = useState(() => getAISettings().systemPrompt);
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);

  /** 切换模型启用状态 */
  const handleToggleModel = useCallback((modelId: string, enabled: boolean) => {
    setSettings((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        models: prev.models.map((m) =>
          m.id === modelId ? { ...m, enabled } : m
        ),
      };
    });
  }, []);

  /** 设置为激活模型 */
  const handleSetActive = useCallback((modelId: string) => {
    setSettings((prev) => {
      if (!prev) return prev;
      return { ...prev, activeModelId: modelId };
    });
  }, []);

  /** 更新模型字段 */
  const handleModelChange = useCallback(
    (modelId: string, field: keyof AIModel, value: string | number) => {
      setSettings((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          models: prev.models.map((m) =>
            m.id === modelId ? { ...m, [field]: value } : m
          ),
        };
      });
    },
    []
  );

  /** 切换 API Key 可见性 */
  const toggleKeyVisibility = useCallback((modelId: string) => {
    setVisibleKeys((prev) => ({
      ...prev,
      [modelId]: !prev[modelId],
    }));
  }, []);

  /** 保存所有设置 */
  const handleSave = useCallback(() => {
    if (!settings) return;
    updateAISettings({
      models: settings.models,
      systemPrompt,
    });
    setActiveModel(settings.activeModelId);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [settings, systemPrompt]);

  return (
    <div className="flex flex-col gap-6">
      {/* 系统提示词 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Bot className="size-4" />
            系统提示词
          </CardTitle>
          <CardDescription>
            定义 AI 助手的角色和行为准则
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="请输入系统提示词..."
            rows={4}
            className="resize-y"
          />
        </CardContent>
      </Card>

      <Separator />

      {/* 模型列表 */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">模型配置</h3>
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

        {settings.models.map((model) => {
          const isActive = settings.activeModelId === model.id;
          const showKey = visibleKeys[model.id] || false;

          return (
            <Card
              key={model.id}
              className={`overflow-hidden transition-all ${
                isActive
                  ? 'ring-2 ring-primary/50 border-primary/30'
                  : ''
              }`}
            >
              <CardContent className="flex flex-col gap-4 p-4">
                {/* 模型头部：名称 + Provider + 开关 */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* 激活标记 */}
                    <button
                      onClick={() => handleSetActive(model.id)}
                      className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-muted"
                      title={isActive ? '当前激活模型' : '点击设为激活模型'}
                    >
                      <Star
                        className={`size-4 transition-colors ${
                          isActive
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-muted-foreground/40'
                        }`}
                      />
                    </button>

                    {/* 模型名称 */}
                    <span className="text-sm font-medium">{model.name}</span>

                    {/* Provider 标签 */}
                    <Badge
                      variant="secondary"
                      className={`text-xs ${PROVIDER_COLORS[model.provider] || ''}`}
                    >
                      {PROVIDER_LABELS[model.provider] || model.provider}
                    </Badge>

                    {isActive && (
                      <Badge variant="default" className="text-xs">
                        激活
                      </Badge>
                    )}
                  </div>

                  {/* 启用开关 */}
                  <Switch
                    checked={model.enabled}
                    onCheckedChange={(checked: boolean) =>
                      handleToggleModel(model.id, checked)
                    }
                  />
                </div>

                {/* 模型配置详情 */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {/* API Key */}
                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Key className="size-3" />
                      API Key
                    </label>
                    <div className="relative">
                      <Input
                        type={showKey ? 'text' : 'password'}
                        value={model.apiKey || ''}
                        onChange={(e) =>
                          handleModelChange(model.id, 'apiKey', e.target.value)
                        }
                        placeholder="sk-..."
                        className="pr-8"
                      />
                      <button
                        type="button"
                        onClick={() => toggleKeyVisibility(model.id)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showKey ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Endpoint */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-muted-foreground">
                      接口地址
                    </label>
                    <Input
                      value={model.endpoint || ''}
                      onChange={(e) =>
                        handleModelChange(model.id, 'endpoint', e.target.value)
                      }
                      placeholder="https://api.example.com/v1"
                    />
                  </div>

                  {/* Max Tokens */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs text-muted-foreground">
                      最大 Token 数
                    </label>
                    <Input
                      type="number"
                      value={model.maxTokens}
                      onChange={(e) =>
                        handleModelChange(
                          model.id,
                          'maxTokens',
                          parseInt(e.target.value, 10) || 0
                        )
                      }
                      min={1}
                      max={128000}
                      placeholder="4096"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
