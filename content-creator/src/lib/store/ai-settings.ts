import type { AISettings, AIModel } from '@/lib/types';

// ─── localStorage helpers ────────────────────────────────────────────────────

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Constants ───────────────────────────────────────────────────────────────

const AI_SETTINGS_KEY = 'cc_ai_settings';

const DEFAULT_SETTINGS: AISettings = {
  activeModelId: '',
  systemPrompt:
    '你是内容创作助手，擅长帮助用户进行多平台内容运营管理。你可以协助用户进行选题策划、标题优化、内容创作、数据分析等工作。请用专业、友好的语气回答问题，并提供实用的建议。',
  models: [],
};

// ─── Public API ──────────────────────────────────────────────────────────────

/** 获取 AI 设置（如果从未设置过则返回默认值） */
export function getAISettings(): AISettings {
  return getFromStorage<AISettings>(AI_SETTINGS_KEY, DEFAULT_SETTINGS);
}

/** 更新 AI 设置（合并传入字段） */
export function updateAISettings(data: Partial<AISettings>): AISettings {
  const current = getAISettings();
  const updated: AISettings = { ...current, ...data };
  setToStorage(AI_SETTINGS_KEY, updated);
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
  return current;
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
  return updated;
}
