/**
 * AI 提供者注册表
 *
 * 所有兼容 OpenAI 接口格式的提供者统一使用 OpenAIProvider，
 * 仅通过不同的默认 endpoint 区分。运行时可通过 updateConfig 动态切换。
 */

import { OpenAIProvider } from './openai';
import { BaseAIProvider } from './base-provider';

// ─── 注册表 ──────────────────────────────────────────────────────────────────

const providerRegistry = new Map<string, BaseAIProvider>();

/** 注册一个 AI 提供者 */
export function registerProvider(name: string, provider: BaseAIProvider): void {
  providerRegistry.set(name, provider);
}

/** 按名称获取已注册的提供者 */
export function getProvider(name: string): BaseAIProvider | undefined {
  return providerRegistry.get(name);
}

/** 获取所有已注册的提供者名称 */
export function getRegisteredProviderNames(): string[] {
  return Array.from(providerRegistry.keys());
}

/** 获取或创建一个 OpenAI 兼容提供者（用于自定义模型） */
export function getOrCreateOpenAICompatibleProvider(
  name: string,
  endpoint?: string,
): OpenAIProvider {
  let provider = providerRegistry.get(name);
  if (provider && provider instanceof OpenAIProvider) {
    return provider;
  }
  // 创建新的 OpenAI 兼容提供者
  const newProvider = new OpenAIProvider({ endpoint });
  newProvider.name = name; // 覆盖 name 以标识来源
  registerProvider(name, newProvider);
  return newProvider;
}

// ─── 预注册内置提供者 ──────────────────────────────────────────────────────

// DeepSeek（OpenAI 兼容）
registerProvider(
  'deepseek',
  new OpenAIProvider({ endpoint: 'https://api.deepseek.com/v1' }),
);
providerRegistry.get('deepseek')!.name = 'deepseek';

// OpenAI 官方
registerProvider('openai', new OpenAIProvider());

// Anthropic Claude（OpenAI 兼容端点）
registerProvider(
  'claude',
  new OpenAIProvider({ endpoint: 'https://api.anthropic.com/v1' }),
);
providerRegistry.get('claude')!.name = 'claude';

// 通义千问（OpenAI 兼容）
registerProvider(
  'qwen',
  new OpenAIProvider({
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  }),
);
providerRegistry.get('qwen')!.name = 'qwen';

// Google Gemini（OpenAI 兼容端点）
registerProvider(
  'gemini',
  new OpenAIProvider({
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai',
  }),
);
providerRegistry.get('gemini')!.name = 'gemini';

// 月之暗面 Kimi（OpenAI 兼容）
registerProvider(
  'moonshot',
  new OpenAIProvider({ endpoint: 'https://api.moonshot.cn/v1' }),
);
providerRegistry.get('moonshot')!.name = 'moonshot';

// 智谱 GLM（OpenAI 兼容）
registerProvider(
  'zhipu',
  new OpenAIProvider({ endpoint: 'https://open.bigmodel.cn/api/paas/v4' }),
);
providerRegistry.get('zhipu')!.name = 'zhipu';

// 百度文心一言（OpenAI 兼容 v2）
registerProvider(
  'wenxin',
  new OpenAIProvider({ endpoint: 'https://qianfan.baidubce.com/v2' }),
);
providerRegistry.get('wenxin')!.name = 'wenxin';

// 硅基流动 SiliconFlow（OpenAI 兼容）
registerProvider(
  'siliconflow',
  new OpenAIProvider({ endpoint: 'https://api.siliconflow.cn/v1' }),
);
providerRegistry.get('siliconflow')!.name = 'siliconflow';
