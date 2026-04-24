/**
 * 通义千问（Qwen）提供者
 *
 * 通义千问使用 OpenAI 兼容的 API 格式，因此直接继承 OpenAIProvider，
 * 仅覆盖默认 endpoint。
 */

import { OpenAIProvider, type OpenAIProviderOptions } from './openai';

export class QwenProvider extends OpenAIProvider {
  override name = 'qwen';

  constructor(options?: OpenAIProviderOptions) {
    super({
      ...options,
      endpoint: options?.endpoint || process.env.QWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    });
  }

  /**
   * 更新配置时保留通义千问的默认 endpoint
   */
  override updateConfig(options: OpenAIProviderOptions): void {
    super.updateConfig({
      ...options,
      endpoint: options.endpoint || process.env.QWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    });
  }
}
