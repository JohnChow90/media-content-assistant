/**
 * AI 提供者注册表
 *
 * 所有兼容 OpenAI 接口格式的提供者统一使用 OpenAIProvider，
 * 运行时根据用户配置动态创建，不再预注册任何提供者。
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

/**
 * 获取或创建一个 OpenAI 兼容提供者
 *
 * 根据用户配置的 endpoint 和 apiKey 动态创建提供者实例。
 * 如果同名提供者已存在，则更新其配置。
 */
export function getOrCreateOpenAICompatibleProvider(
  name: string,
  endpoint?: string,
  apiKey?: string,
): OpenAIProvider {
  const provider = providerRegistry.get(name);
  if (provider && provider instanceof OpenAIProvider) {
    // 已存在则更新配置
    provider.updateConfig({ endpoint, apiKey });
    return provider;
  }
  // 创建新的 OpenAI 兼容提供者
  const newProvider = new OpenAIProvider({ endpoint, apiKey });
  newProvider.name = name;
  registerProvider(name, newProvider);
  return newProvider;
}
