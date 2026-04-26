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
  activeModelId: 'deepseek-chat',
  systemPrompt:
    '你是内容创作助手，擅长帮助用户进行多平台内容运营管理。你可以协助用户进行选题策划、标题优化、内容创作、数据分析等工作。请用专业、友好的语气回答问题，并提供实用的建议。',
  models: [
    // ── DeepSeek ──
    {
      id: 'deepseek-chat',
      name: 'DeepSeek V3',
      provider: 'deepseek',
      endpoint: 'https://api.deepseek.com/v1',
      enabled: true,
      maxTokens: 8192,
    },
    {
      id: 'deepseek-reasoner',
      name: 'DeepSeek R1',
      provider: 'deepseek',
      endpoint: 'https://api.deepseek.com/v1',
      enabled: false,
      maxTokens: 8192,
    },
    // ── OpenAI ──
    {
      id: 'gpt-4o',
      name: 'GPT-4o',
      provider: 'openai',
      endpoint: 'https://api.openai.com/v1',
      enabled: false,
      maxTokens: 4096,
    },
    {
      id: 'gpt-4o-mini',
      name: 'GPT-4o Mini',
      provider: 'openai',
      endpoint: 'https://api.openai.com/v1',
      enabled: false,
      maxTokens: 4096,
    },
    // ── Anthropic Claude（通过 OpenAI 兼容接口） ──
    {
      id: 'claude-sonnet-4-20250514',
      name: 'Claude Sonnet 4',
      provider: 'claude',
      endpoint: 'https://api.anthropic.com/v1',
      enabled: false,
      maxTokens: 8192,
    },
    {
      id: 'claude-haiku-4-20250414',
      name: 'Claude Haiku 4',
      provider: 'claude',
      endpoint: 'https://api.anthropic.com/v1',
      enabled: false,
      maxTokens: 8192,
    },
    // ── 通义千问 ──
    {
      id: 'qwen-plus',
      name: '通义千问 Plus',
      provider: 'qwen',
      endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      enabled: false,
      maxTokens: 8192,
    },
    {
      id: 'qwen-max',
      name: '通义千问 Max',
      provider: 'qwen',
      endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      enabled: false,
      maxTokens: 8192,
    },
    // ── Google Gemini（通过 OpenAI 兼容接口） ──
    {
      id: 'gemini-2.5-pro',
      name: 'Gemini 2.5 Pro',
      provider: 'gemini',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai',
      enabled: false,
      maxTokens: 8192,
    },
    {
      id: 'gemini-2.5-flash',
      name: 'Gemini 2.5 Flash',
      provider: 'gemini',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai',
      enabled: false,
      maxTokens: 8192,
    },
    // ── 月之暗面 Kimi ──
    {
      id: 'moonshot-v1-128k',
      name: 'Kimi Moonshot V1',
      provider: 'moonshot',
      endpoint: 'https://api.moonshot.cn/v1',
      enabled: false,
      maxTokens: 8192,
    },
    // ── 智谱 GLM（OpenAI 兼容） ──
    {
      id: 'glm-4-plus',
      name: '智谱 GLM-4 Plus',
      provider: 'zhipu',
      endpoint: 'https://open.bigmodel.cn/api/paas/v4',
      enabled: false,
      maxTokens: 8192,
    },
    // ── 百度文心一言 ──
    {
      id: 'ernie-4.0-8k',
      name: '文心一言 4.0',
      provider: 'wenxin',
      endpoint: 'https://qianfan.baidubce.com/v2',
      enabled: false,
      maxTokens: 8192,
    },
    // ── 硅基流动 SiliconFlow ──
    {
      id: 'Qwen-QwQ-32B',
      name: 'QwQ 32B (硅基流动)',
      provider: 'siliconflow',
      endpoint: 'https://api.siliconflow.cn/v1',
      enabled: false,
      maxTokens: 8192,
    },
  ],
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

/** 获取所有预设模型 ID（用于区分预设和自定义） */
export function getPresetModelIds(): string[] {
  return DEFAULT_SETTINGS.models.map((m) => m.id);
}
