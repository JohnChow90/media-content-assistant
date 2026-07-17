import type { AISettings, AIModel } from '@/lib/types';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';
import { emitStoreChange } from '@/lib/store/store-events';

// ─── Constants ───────────────────────────────────────────────────────────────

const AI_SETTINGS_KEY = 'cc_ai_settings';

const DEFAULT_MODEL: AIModel = {
  id: 'deepseek-v4-flash',
  name: 'DeepSeek-V4-Flash',
  provider: 'deepseek',
  modelCode: 'deepseek-v4-flash',
  apiKey: '',
  endpoint: 'https://api.deepseek.com/v1',
  enabled: true,
  maxTokens: 8192,
  temperature: 0.7,
  topP: 0.9,
};

const DEFAULT_SETTINGS: AISettings = {
  activeModelId: DEFAULT_MODEL.id,
  systemPrompt: '',
  models: [DEFAULT_MODEL],
};

// ─── Public API ──────────────────────────────────────────────────────────────

const KNOWN_MODEL_CODES: Record<string, string> = {
  'deepseek-v4-flash': 'deepseek-v4-flash',
  'deepseek-chat': 'deepseek-chat',
  'deepseek-reasoner': 'deepseek-reasoner',
  'qwen-turbo': 'qwen-turbo',
  'qwen-plus': 'qwen-plus',
  'qwen-max': 'qwen-max',
};

function migrateSettings(settings: AISettings): AISettings {
  let changed = false;
  const migratedModels = settings.models.map((m) => {
    if (!m.modelCode && KNOWN_MODEL_CODES[m.id]) {
      changed = true;
      return { ...m, modelCode: KNOWN_MODEL_CODES[m.id] };
    }
    return m;
  });
  if (changed) {
    const migrated = { ...settings, models: migratedModels };
    setToStorage(AI_SETTINGS_KEY, migrated);
    // C9 修复：迁移时也派发事件，订阅方（如 ai-panel / chat-panel）能感知配置变化
    emitStoreChange('ai-settings');
    return migrated;
  }
  return settings;
}

/** 获取 AI 设置（如果从未设置过则返回默认值） */
export function getAISettings(): AISettings {
  const settings = getFromStorage<AISettings>(AI_SETTINGS_KEY, DEFAULT_SETTINGS);
  return migrateSettings(settings);
}

/** 更新 AI 设置（合并传入字段） */
export function updateAISettings(data: Partial<AISettings>): AISettings {
  const current = getAISettings();
  const updated: AISettings = { ...current, ...data };
  setToStorage(AI_SETTINGS_KEY, updated);
  // C9 修复：派发 ai-settings 通道事件
  emitStoreChange('ai-settings');
  return updated;
}

/** 设置当前激活的模型 */
export function setActiveModel(modelId: string): AISettings {
  const current = getAISettings();
  const model = current.models.find((m) => m.id === modelId);
  if (!model) {
    throw new Error(`模型 "${modelId}" 不存在`);
  }
  const updated: AISettings = { ...current, activeModelId: modelId };
  setToStorage(AI_SETTINGS_KEY, updated);
  // C9 修复：派发 ai-settings 通道事件
  emitStoreChange('ai-settings');
  return updated;
}

/** 获取当前激活的模型信息 */
export function getActiveModel(): AIModel | undefined {
  const settings = getAISettings();
  return settings.models.find((m) => m.id === settings.activeModelId);
}

/** 添加自定义模型 */
export function addModel(model: AIModel): AISettings {
  const current = getAISettings();
  // 如果 ID 已存在则更新
  const exists = current.models.findIndex((m) => m.id === model.id);
  if (exists >= 0) {
    current.models[exists] = model;
  } else {
    current.models.push(model);
  }
  // 如果是第一个模型，自动设为激活
  if (current.models.length === 1) {
    current.activeModelId = model.id;
  }
  setToStorage(AI_SETTINGS_KEY, current);
  // C9 修复：派发 ai-settings 通道事件
  emitStoreChange('ai-settings');
  return current;
}

/** 检查是否已配置任何可用的 AI 模型（有 API Key） */
export function hasAIConfig(): boolean {
  const settings = getAISettings();
  return settings.models.some((m) => m.enabled && m.apiKey && m.apiKey.length > 0);
}

/** 删除模型 */
export function removeModel(modelId: string): AISettings {
  const current = getAISettings();
  const updated = {
    ...current,
    models: current.models.filter((m) => m.id !== modelId),
    // 如果删除的是当前激活模型，切换到第一个可用模型
    activeModelId:
      current.activeModelId === modelId
        ? current.models.find((m) => m.id !== modelId)?.id || ''
        : current.activeModelId,
  };
  setToStorage(AI_SETTINGS_KEY, updated);
  // C9 修复：派发 ai-settings 通道事件
  emitStoreChange('ai-settings');
  return updated;
}
