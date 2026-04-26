'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import type { AIModel, AISettings } from '@/lib/types';
import {
  getAISettings,
  updateAISettings,
  setActiveModel,
  addModel,
  removeModel,
  getPresetModelIds,
} from '@/lib/store/ai-settings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Save,
  Check,
  Key,
  Bot,
  Eye,
  EyeOff,
  Star,
  Plus,
  Trash2,
  X,
  Globe,
} from 'lucide-react';

// ─── Provider 元数据 ────────────────────────────────────────────────────────

interface ProviderMeta {
  label: string;
  color: string; // Tailwind 类名
}

const PROVIDER_META: Record<string, ProviderMeta> = {
  deepseek: { label: 'DeepSeek', color: 'bg-sky-100 text-sky-700' },
  openai: { label: 'OpenAI', color: 'bg-green-100 text-green-700' },
  claude: { label: 'Anthropic', color: 'bg-amber-100 text-amber-700' },
  qwen: { label: '通义千问', color: 'bg-blue-100 text-blue-700' },
  gemini: { label: 'Google', color: 'bg-rose-100 text-rose-700' },
  moonshot: { label: 'Kimi', color: 'bg-indigo-100 text-indigo-700' },
  zhipu: { label: '智谱', color: 'bg-orange-100 text-orange-700' },
  wenxin: { label: '文心一言', color: 'bg-purple-100 text-purple-700' },
  siliconflow: { label: '硅基流动', color: 'bg-teal-100 text-teal-700' },
};

const DEFAULT_PROVIDER_COLOR = 'bg-gray-100 text-gray-600';

function getProviderMeta(provider: string): ProviderMeta {
  return PROVIDER_META[provider] || { label: provider, color: DEFAULT_PROVIDER_COLOR };
}

// ─── 新增模型表单 ────────────────────────────────────────────────────────────

interface NewModelForm {
  name: string;
  provider: string;
  modelId: string;
  endpoint: string;
  apiKey: string;
}

const EMPTY_FORM: NewModelForm = {
  name: '',
  provider: '',
  modelId: '',
  endpoint: '',
  apiKey: '',
};

// ─── 主组件 ──────────────────────────────────────────────────────────────────

export function AIModelConfig() {
  const [settings, setSettings] = useState<AISettings>(() => getAISettings());
  const [systemPrompt, setSystemPrompt] = useState(() => getAISettings().systemPrompt);
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newModel, setNewModel] = useState<NewModelForm>(EMPTY_FORM);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const presetIds = useRef<string[]>(getPresetModelIds());

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  // 按 provider 分组
  const groupedModels = useMemo(() => {
    const groups: Record<string, AIModel[]> = {};
    for (const model of settings.models) {
      const key = model.provider || 'other';
      if (!groups[key]) groups[key] = [];
      groups[key].push(model);
    }
    return groups;
  }, [settings.models]);

  /** 切换模型启用状态 */
  const handleToggleModel = useCallback((modelId: string, enabled: boolean) => {
    setSettings((prev) => ({
      ...prev,
      models: prev.models.map((m) =>
        m.id === modelId ? { ...m, enabled } : m,
      ),
    }));
  }, []);

  /** 设置为激活模型 */
  const handleSetActive = useCallback((modelId: string) => {
    setSettings((prev) => ({ ...prev, activeModelId: modelId }));
  }, []);

  /** 更新模型字段 */
  const handleModelChange = useCallback(
    (modelId: string, field: keyof AIModel, value: string | number) => {
      setSettings((prev) => ({
        ...prev,
        models: prev.models.map((m) =>
          m.id === modelId ? { ...m, [field]: value } : m,
        ),
      }));
    },
    [],
  );

  /** 切换 API Key 可见性 */
  const toggleKeyVisibility = useCallback((modelId: string) => {
    setVisibleKeys((prev) => ({ ...prev, [modelId]: !prev[modelId] }));
  }, []);

  /** 删除模型 */
  const handleRemoveModel = useCallback((modelId: string) => {
    const updated = removeModel(modelId);
    setSettings(updated);
  }, []);

  /** 添加自定义模型 */
  const handleAddModel = useCallback(() => {
    if (!newModel.name.trim() || !newModel.modelId.trim() || !newModel.endpoint.trim()) {
      return;
    }
    const model: AIModel = {
      id: newModel.modelId.trim(),
      name: newModel.name.trim(),
      provider: newModel.provider.trim() || 'custom',
      endpoint: newModel.endpoint.trim(),
      apiKey: newModel.apiKey.trim() || undefined,
      enabled: true,
      maxTokens: 8192,
    };
    const updated = addModel(model);
    setSettings(updated);
    setNewModel(EMPTY_FORM);
    setShowAddForm(false);
  }, [newModel]);

  /** 保存所有设置 */
  const handleSave = useCallback(() => {
    updateAISettings({
      models: settings.models,
      systemPrompt,
    });
    setActiveModel(settings.activeModelId);
    setSaved(true);
    savedTimerRef.current = setTimeout(() => setSaved(false), 2000);
  }, [settings, systemPrompt]);

  return (
    <div className="flex flex-col gap-6">
      {/* 系统提示词 */}
      <div className="rounded-2xl border border-black/[0.06] bg-card p-5">
        <div className="flex items-center gap-2">
          <Bot className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">系统提示词</h3>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          定义 AI 助手的角色和行为准则
        </p>
        <Textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="请输入系统提示词..."
          rows={3}
          className="mt-3 resize-y"
        />
      </div>

      {/* 模型配置 */}
      <div className="flex flex-col gap-4">
        {/* 标题栏 */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">模型配置</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              支持 OpenAI 兼容接口的所有大模型，点击 ★ 设为默认模型
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddForm(!showAddForm)}
            >
              {showAddForm ? (
                <>
                  <X className="size-4" />
                  取消
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  自定义模型
                </>
              )}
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
        </div>

        {/* 新增模型表单 */}
        {showAddForm && (
          <div className="rounded-2xl border border-dashed border-black/[0.12] bg-muted/30 p-5">
            <h4 className="text-sm font-medium">添加自定义模型</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              填写模型信息以接入 OpenAI 兼容接口的大模型
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">
                  模型名称 <span className="text-red-500">*</span>
                </label>
                <Input
                  value={newModel.name}
                  onChange={(e) =>
                    setNewModel((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="如：我的模型"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">
                  模型 ID <span className="text-red-500">*</span>
                </label>
                <Input
                  value={newModel.modelId}
                  onChange={(e) =>
                    setNewModel((p) => ({ ...p, modelId: e.target.value }))
                  }
                  placeholder="如：my-model-v1"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">
                  Provider 名称
                </label>
                <Input
                  value={newModel.provider}
                  onChange={(e) =>
                    setNewModel((p) => ({ ...p, provider: e.target.value }))
                  }
                  placeholder="如：custom"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">
                  接口地址 <span className="text-red-500">*</span>
                </label>
                <Input
                  value={newModel.endpoint}
                  onChange={(e) =>
                    setNewModel((p) => ({ ...p, endpoint: e.target.value }))
                  }
                  placeholder="https://api.example.com/v1"
                />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-xs text-muted-foreground">
                  API Key（可选）
                </label>
                <Input
                  type="password"
                  value={newModel.apiKey}
                  onChange={(e) =>
                    setNewModel((p) => ({ ...p, apiKey: e.target.value }))
                  }
                  placeholder="sk-..."
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button size="sm" onClick={handleAddModel}>
                <Plus className="size-4" />
                添加模型
              </Button>
            </div>
          </div>
        )}

        {/* 按 Provider 分组展示模型 */}
        {Object.entries(groupedModels).map(([provider, models]) => {
          const meta = getProviderMeta(provider);
          return (
            <div key={provider} className="flex flex-col gap-2">
              {/* Provider 分组标题 */}
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className={`text-xs ${meta.color}`}>
                  {meta.label}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {models.length} 个模型
                </span>
              </div>

              {/* 模型卡片 */}
              {models.map((model) => (
                <ModelCard
                  key={model.id}
                  model={model}
                  isActive={settings.activeModelId === model.id}
                  showKey={visibleKeys[model.id] || false}
                  isPreset={presetIds.current.includes(model.id)}
                  onSetActive={handleSetActive}
                  onToggle={handleToggleModel}
                  onChange={handleModelChange}
                  onToggleKey={toggleKeyVisibility}
                  onRemove={handleRemoveModel}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── 模型卡片子组件 ──────────────────────────────────────────────────────────

interface ModelCardProps {
  model: AIModel;
  isActive: boolean;
  showKey: boolean;
  isPreset: boolean;
  onSetActive: (id: string) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onChange: (id: string, field: keyof AIModel, value: string | number) => void;
  onToggleKey: (id: string) => void;
  onRemove: (id: string) => void;
}

function ModelCard({
  model,
  isActive,
  showKey,
  isPreset,
  onSetActive,
  onToggle,
  onChange,
  onToggleKey,
  onRemove,
}: ModelCardProps) {
  return (
    <div
      className={`rounded-xl border bg-card p-4 transition-all ${
        isActive
          ? 'border-black/[0.15] shadow-sm'
          : 'border-black/[0.06] hover:border-black/[0.1]'
      }`}
    >
      {/* 头部：星标 + 名称 + 删除 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onSetActive(model.id)}
            className="rounded-md p-0.5 transition-colors hover:bg-muted"
            title={isActive ? '当前激活模型' : '点击设为激活模型'}
            aria-label={isActive ? '当前激活模型' : '设为激活模型'}
          >
            <Star
              className={`size-4 transition-colors ${
                isActive
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-muted-foreground/30'
              }`}
            />
          </button>
          <span className="text-sm font-medium">{model.name}</span>
          {isActive && (
            <Badge variant="default" className="text-[10px] px-1.5 py-0">
              默认
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isPreset && (
            <button
              onClick={() => onRemove(model.id)}
              className="rounded-md p-1 text-muted-foreground/50 transition-colors hover:bg-red-50 hover:text-red-500"
              aria-label="删除模型"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
          <Switch
            checked={model.enabled}
            onCheckedChange={(checked: boolean) => onToggle(model.id, checked)}
          />
        </div>
      </div>

      {/* 配置详情 */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {/* API Key */}
        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Key className="size-3" />
            API Key
          </label>
          <div className="relative">
            <Input
              type={showKey ? 'text' : 'password'}
              value={model.apiKey || ''}
              onChange={(e) => onChange(model.id, 'apiKey', e.target.value)}
              placeholder="sk-..."
              className="h-8 text-xs pr-7"
            />
            <button
              type="button"
              onClick={() => onToggleKey(model.id)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showKey ? '隐藏密钥' : '显示密钥'}
            >
              {showKey ? (
                <EyeOff className="size-3" />
              ) : (
                <Eye className="size-3" />
              )}
            </button>
          </div>
        </div>

        {/* Endpoint */}
        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Globe className="size-3" />
            接口地址
          </label>
          <Input
            value={model.endpoint || ''}
            onChange={(e) => onChange(model.id, 'endpoint', e.target.value)}
            placeholder="https://api.example.com/v1"
            className="h-8 text-xs"
          />
        </div>

        {/* Max Tokens */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-muted-foreground">
            最大 Token
          </label>
          <Input
            type="number"
            value={model.maxTokens}
            onChange={(e) =>
              onChange(model.id, 'maxTokens', parseInt(e.target.value, 10) || 0)
            }
            min={1}
            max={128000}
            className="h-8 text-xs"
          />
        </div>
      </div>
    </div>
  );
}
