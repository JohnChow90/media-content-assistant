'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { AIModel, AISettings } from '@/lib/types';
import {
  getAISettings,
  updateAISettings,
  setActiveModel,
  addModel,
  removeModel,
} from '@/lib/store/ai-settings';
import { useMounted } from '@/lib/hooks/use-mounted';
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
  Thermometer,
  Sliders,
  CircleHelp,
  ChevronUp,
  Pencil,
} from 'lucide-react';

// ─── 常见 Provider 预设（仅用于快速填充，不锁定） ────────────────────────────

interface ProviderPreset {
  label: string;
  provider: string;
  endpoint: string;
  color: string;
}

const PROVIDER_PRESETS: ProviderPreset[] = [
  { label: 'DeepSeek', provider: 'deepseek', endpoint: 'https://api.deepseek.com/v1', color: 'bg-sky-100 text-sky-700' },
  { label: 'OpenAI', provider: 'openai', endpoint: 'https://api.openai.com/v1', color: 'bg-green-100 text-green-700' },
  { label: 'Anthropic Claude', provider: 'claude', endpoint: 'https://api.anthropic.com/v1', color: 'bg-amber-100 text-amber-700' },
  { label: '通义千问', provider: 'qwen', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1', color: 'bg-blue-100 text-blue-700' },
  { label: 'Google Gemini', provider: 'gemini', endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai', color: 'bg-rose-100 text-rose-700' },
  { label: 'Kimi', provider: 'moonshot', endpoint: 'https://api.moonshot.cn/v1', color: 'bg-indigo-100 text-indigo-700' },
  { label: '智谱 GLM', provider: 'zhipu', endpoint: 'https://open.bigmodel.cn/api/paas/v4', color: 'bg-orange-100 text-orange-700' },
  { label: '文心一言', provider: 'wenxin', endpoint: 'https://qianfan.baidubce.com/v2', color: 'bg-purple-100 text-purple-700' },
  { label: '硅基流动', provider: 'siliconflow', endpoint: 'https://api.siliconflow.cn/v1', color: 'bg-teal-100 text-teal-700' },
  { label: '自定义', provider: 'custom', endpoint: '', color: 'bg-gray-100 text-gray-600' },
];

function getProviderPreset(provider: string): ProviderPreset {
  return PROVIDER_PRESETS.find((p) => p.provider === provider) || PROVIDER_PRESETS[PROVIDER_PRESETS.length - 1];
}

// ─── 新增模型表单 ────────────────────────────────────────────────────────────

interface NewModelForm {
  name: string;
  provider: string;
  modelId: string;
  endpoint: string;
  apiKey: string;
  temperature: number;
  topP: number;
  maxTokens: number;
}

const EMPTY_FORM: NewModelForm = {
  name: '',
  provider: '',
  modelId: '',
  endpoint: '',
  apiKey: '',
  temperature: 0.7,
  topP: 1,
  maxTokens: 8192,
};

// ─── 主组件 ──────────────────────────────────────────────────────────────────

export function AIModelConfig() {
  const mounted = useMounted();
  const [settings, setSettings] = useState<AISettings>({ activeModelId: '', models: [], systemPrompt: '' });
  const [systemPrompt, setSystemPrompt] = useState('');
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newModel, setNewModel] = useState<NewModelForm>(EMPTY_FORM);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // mounted 后从 localStorage 加载实际配置，避免 SSR hydration mismatch
  // B19: SSR-safe 客户端配置初始化，加 eslint-disable 规避 react-hooks/set-state-in-effect
  useEffect(() => {
    if (!mounted) return;
    const s = getAISettings();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(s);
    setSystemPrompt(s.systemPrompt);
  }, [mounted]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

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

  /** 选择 Provider 预设时自动填充 endpoint */
  const handleProviderSelect = useCallback((provider: string) => {
    const preset = getProviderPreset(provider);
    setNewModel((prev) => ({
      ...prev,
      provider,
      endpoint: preset.endpoint,
    }));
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
      maxTokens: newModel.maxTokens,
      temperature: newModel.temperature,
      topP: newModel.topP,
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
    if (settings.activeModelId) {
      try {
        setActiveModel(settings.activeModelId);
      } catch {
        // 忽略激活失败
      }
    }
    setSaved(true);
    savedTimerRef.current = setTimeout(() => setSaved(false), 2000);
  }, [settings, systemPrompt]);

  // mount 前不渲染有状态内容，避免 SSR/客户端 hydration mismatch
  // 注意：必须放在所有 hook 调用之后，否则会触发 "Rendered more hooks than during the previous render"
  if (!mounted) return null;

  const hasModels = settings.models.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {/* 系统提示词 */}
      <div className="rounded-2xl border border-border/60 bg-card p-5">
        <div className="flex items-center gap-2">
          <Bot className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">全局系统提示词</h3>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          定义 AI 助手的默认角色和行为准则（每个模型也可单独设置系统提示词，优先级更高）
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
              onClick={() => {
                setShowAddForm(!showAddForm);
                setEditingId(null);
              }}
            >
              {showAddForm ? (
                <>
                  <X className="size-4" />
                  取消
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  添加模型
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
          <ModelForm
            form={newModel}
            onChange={setNewModel}
            onProviderSelect={handleProviderSelect}
            onSubmit={handleAddModel}
            onCancel={() => setShowAddForm(false)}
          />
        )}

        {/* 空状态 */}
        {!hasModels && !showAddForm && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 py-16">
            <Bot className="size-10 text-muted-foreground/30" />
            <p className="mt-3 text-sm font-medium text-muted-foreground">
              尚未配置任何模型
            </p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              点击上方「添加模型」按钮开始配置你的第一个大模型
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setShowAddForm(true)}
            >
              <Plus className="size-4" />
              添加模型
            </Button>
          </div>
        )}

        {/* 模型列表 */}
        {hasModels && settings.models.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            isActive={settings.activeModelId === model.id}
            showKey={visibleKeys[model.id] || false}
            isEditing={editingId === model.id}
            onSetActive={handleSetActive}
            onToggle={handleToggleModel}
            onChange={handleModelChange}
            onToggleKey={toggleKeyVisibility}
            onRemove={handleRemoveModel}
            onToggleEdit={(id) => setEditingId(editingId === id ? null : id)}
          />
        ))}
      </div>
    </div>
  );
}

// ─── 添加模型表单 ────────────────────────────────────────────────────────────

interface ModelFormProps {
  form: NewModelForm;
  onChange: React.Dispatch<React.SetStateAction<NewModelForm>>;
  onProviderSelect: (provider: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

function ModelForm({ form, onChange, onProviderSelect, onSubmit, onCancel }: ModelFormProps) {
  return (
    <div className="rounded-2xl border border-dashed border-border/70 bg-muted/30 p-5">
      <h4 className="text-sm font-medium">添加大模型</h4>
      <p className="mt-1 text-xs text-muted-foreground">
        选择 Provider 快速填充接口地址，或手动输入自定义配置
      </p>

      {/* Provider 快速选择 */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {PROVIDER_PRESETS.map((preset) => (
          <button
            key={preset.provider}
            onClick={() => onProviderSelect(preset.provider)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
              form.provider === preset.provider
                ? `${preset.color} ring-1 ring-border shadow-sm`
                : 'bg-muted/60 text-muted-foreground hover:bg-muted'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* 基础信息 */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-muted-foreground">
            模型名称 <span className="text-destructive">*</span>
          </label>
          <Input
            value={form.name}
            onChange={(e) => onChange((p) => ({ ...p, name: e.target.value }))}
            placeholder="如：DeepSeek V3"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-muted-foreground">
            模型 ID <span className="text-destructive">*</span>
          </label>
          <Input
            value={form.modelId}
            onChange={(e) => onChange((p) => ({ ...p, modelId: e.target.value }))}
            placeholder="如：deepseek-chat"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-muted-foreground">
            接口地址 <span className="text-destructive">*</span>
          </label>
          <Input
            value={form.endpoint}
            onChange={(e) => onChange((p) => ({ ...p, endpoint: e.target.value }))}
            placeholder="https://api.example.com/v1"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-muted-foreground">
            API Key
          </label>
          <Input
            type="password"
            value={form.apiKey}
            onChange={(e) => onChange((p) => ({ ...p, apiKey: e.target.value }))}
            placeholder="sk-..."
          />
        </div>
      </div>

      {/* 高级参数 */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1">
            <label className="text-xs text-muted-foreground">Temperature</label>
            <div className="group/help relative">
              <CircleHelp className="size-3 text-muted-foreground/50 cursor-help" />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 opacity-0 transition-opacity group-hover/help:opacity-100">
                <div className="max-w-[200px] whitespace-normal rounded-lg bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-lg border">
                  控制输出随机性。值越高输出越随机，值越低越确定。建议范围 0~1，默认 0.7
                </div>
              </div>
            </div>
          </div>
          <Input
            type="number"
            value={form.temperature}
            onChange={(e) => onChange((p) => ({ ...p, temperature: parseFloat(e.target.value) || 0 }))}
            min={0}
            max={2}
            step={0.1}
            className="h-8 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1">
            <label className="text-xs text-muted-foreground">Top-P</label>
            <div className="group/help relative">
              <CircleHelp className="size-3 text-muted-foreground/50 cursor-help" />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 opacity-0 transition-opacity group-hover/help:opacity-100">
                <div className="max-w-[200px] whitespace-normal rounded-lg bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-lg border">
                  核采样参数。值越小输出越集中，建议范围 0.1~1，默认 1
                </div>
              </div>
            </div>
          </div>
          <Input
            type="number"
            value={form.topP}
            onChange={(e) => onChange((p) => ({ ...p, topP: parseFloat(e.target.value) || 0 }))}
            min={0}
            max={1}
            step={0.1}
            className="h-8 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1">
            <label className="text-xs text-muted-foreground">最大 Tokens</label>
            <div className="group/help relative">
              <CircleHelp className="size-3 text-muted-foreground/50 cursor-help" />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 opacity-0 transition-opacity group-hover/help:opacity-100">
                <div className="max-w-[200px] whitespace-normal rounded-lg bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-lg border">
                  单次回复的最大 Token 数量，影响回复长度
                </div>
              </div>
            </div>
          </div>
          <Input
            type="number"
            value={form.maxTokens}
            onChange={(e) => onChange((p) => ({ ...p, maxTokens: parseInt(e.target.value, 10) || 0 }))}
            min={1}
            max={128000}
            className="h-8 text-xs"
          />
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          取消
        </Button>
        <Button size="sm" onClick={onSubmit}>
          <Plus className="size-4" />
          添加模型
        </Button>
      </div>
    </div>
  );
}

// ─── 模型卡片子组件 ──────────────────────────────────────────────────────────

interface ModelCardProps {
  model: AIModel;
  isActive: boolean;
  showKey: boolean;
  isEditing: boolean;
  onSetActive: (id: string) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onChange: (id: string, field: keyof AIModel, value: string | number) => void;
  onToggleKey: (id: string) => void;
  onRemove: (id: string) => void;
  onToggleEdit: (id: string) => void;
}

function ModelCard({
  model,
  isActive,
  showKey,
  isEditing,
  onSetActive,
  onToggle,
  onChange,
  onToggleKey,
  onRemove,
  onToggleEdit,
}: ModelCardProps) {
  const preset = getProviderPreset(model.provider);

  return (
    <div
      className={`rounded-xl border bg-card transition-all ${
        isActive
          ? 'border-primary/40 shadow-card'
          : 'border-border/60 hover:border-border'
      }`}
    >
      {/* 头部：星标 + 名称 + Provider + 操作 */}
      <div className="flex items-center justify-between p-4 pb-0">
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
                  ? 'fill-primary text-primary'
                  : 'text-muted-foreground/30'
              }`}
            />
          </button>
          <span className="text-sm font-medium">{model.name}</span>
          <Badge variant="secondary" className={`text-[10px] ${preset.color}`}>
            {preset.label}
          </Badge>
          {isActive && (
            <Badge variant="default" className="text-[10px] px-1.5 py-0">
              默认
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onToggleEdit(model.id)}
            className="rounded-md p-1 text-muted-foreground/50 transition-colors hover:bg-muted hover:text-foreground"
            aria-label={isEditing ? '收起参数' : '展开参数'}
          >
            {isEditing ? <ChevronUp className="size-3.5" /> : <Pencil className="size-3.5" />}
          </button>
          <button
            onClick={() => onRemove(model.id)}
            className="rounded-md p-1 text-muted-foreground/50 transition-colors hover:bg-destructive/10 hover:text-destructive"
            aria-label="删除模型"
          >
            <Trash2 className="size-3.5" />
          </button>
          <Switch
            checked={model.enabled}
            onCheckedChange={(checked: boolean) => onToggle(model.id, checked)}
          />
        </div>
      </div>

      {/* 基础配置：API Key + Endpoint + 模型ID */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 px-4 sm:grid-cols-3">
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
              {showKey ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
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

        {/* 模型 ID */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-muted-foreground">
            模型 ID
          </label>
          <Input
            value={model.id}
            onChange={(e) => onChange(model.id, 'id', e.target.value)}
            placeholder="model-id"
            className="h-8 text-xs"
          />
        </div>
      </div>

      {/* 高级参数（可展开） */}
      {isEditing && (
        <div className="mt-3 border-t border-border/60 px-4 pb-4 pt-3">
          <div className="mb-2 flex items-center gap-1.5">
            <Sliders className="size-3.5 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground">高级参数</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Temperature */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <Thermometer className="size-3 text-muted-foreground" />
                <label className="text-[11px] text-muted-foreground">Temperature</label>
              </div>
              <Input
                type="number"
                value={model.temperature ?? 0.7}
                onChange={(e) =>
                  onChange(model.id, 'temperature', parseFloat(e.target.value) || 0)
                }
                min={0}
                max={2}
                step={0.1}
                className="h-8 text-xs"
              />
              <p className="text-[10px] text-muted-foreground/60">
                控制输出随机性（0~2），值越高越随机，默认 0.7
              </p>
            </div>

            {/* Top-P */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">Top-P</label>
              <Input
                type="number"
                value={model.topP ?? 1}
                onChange={(e) =>
                  onChange(model.id, 'topP', parseFloat(e.target.value) || 0)
                }
                min={0}
                max={1}
                step={0.1}
                className="h-8 text-xs"
              />
              <p className="text-[10px] text-muted-foreground/60">
                核采样参数（0~1），值越小输出越集中，默认 1
              </p>
            </div>

            {/* Max Tokens */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted-foreground">最大 Tokens</label>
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
              <p className="text-[10px] text-muted-foreground/60">
                单次回复最大 Token 数量
              </p>
            </div>
          </div>

          {/* 模型级系统提示词 */}
          <div className="mt-3 flex flex-col gap-1.5">
            <label className="text-[11px] text-muted-foreground">
              模型专属系统提示词（可选，优先于全局）
            </label>
            <Textarea
              value={model.systemPrompt || ''}
              onChange={(e) => onChange(model.id, 'systemPrompt', e.target.value)}
              placeholder="留空则使用全局系统提示词..."
              rows={2}
              className="resize-y text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
