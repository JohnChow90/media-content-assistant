/**
 * AI 提供者注册表
 *
 * 管理所有可用的 AI 提供者实例，支持注册、获取和动态扩展。
 */

import type { BaseAIProvider } from './base-provider';
import { OpenAIProvider } from './openai';
import { QwenProvider } from './qwen';
import { WenxinProvider } from './wenxin';
import { ZhipuProvider } from './zhipu';

/** 提供者名称 -> 提供者实例的映射 */
const providerRegistry = new Map<string, BaseAIProvider>();

/**
 * 注册一个 AI 提供者
 *
 * @param name - 提供者名称标识
 * @param provider - 提供者实例
 */
export function registerProvider(name: string, provider: BaseAIProvider): void {
  providerRegistry.set(name, provider);
}

/**
 * 获取已注册的 AI 提供者
 *
 * @param name - 提供者名称标识
 * @returns 提供者实例，未找到时返回 undefined
 */
export function getProvider(name: string): BaseAIProvider | undefined {
  return providerRegistry.get(name);
}

/**
 * 获取所有已注册的提供者名称
 */
export function getRegisteredProviderNames(): string[] {
  return Array.from(providerRegistry.keys());
}

// ─── 预注册内置提供者 ────────────────────────────────────────────────────────

registerProvider('openai', new OpenAIProvider());
registerProvider('qwen', new QwenProvider());
registerProvider('wenxin', new WenxinProvider());
registerProvider('zhipu', new ZhipuProvider());
