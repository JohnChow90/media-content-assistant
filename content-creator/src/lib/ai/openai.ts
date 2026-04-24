/**
 * OpenAI 兼容 API 提供者
 *
 * 支持 OpenAI 官方 API 以及所有兼容 OpenAI 接口格式的服务（如通义千问）。
 * 使用原生 fetch 实现，支持流式响应（SSE）。
 */

import { BaseAIProvider, type ChatMessage } from './base-provider';

export interface OpenAIProviderOptions {
  apiKey?: string;
  endpoint?: string;
}

export class OpenAIProvider extends BaseAIProvider {
  name = 'openai';

  private apiKey: string;
  private endpoint: string;

  constructor(options?: OpenAIProviderOptions) {
    super();
    this.apiKey = options?.apiKey || process.env.OPENAI_API_KEY || '';
    this.endpoint = options?.endpoint || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  }

  /**
   * 更新 API 配置（运行时动态切换 key / endpoint）
   */
  updateConfig(options: OpenAIProviderOptions): void {
    if (options.apiKey !== undefined) this.apiKey = options.apiKey;
    if (options.endpoint !== undefined) this.endpoint = options.endpoint;
  }

  async *sendMessage(
    messages: ChatMessage[],
    model: string,
  ): AsyncGenerator<string> {
    if (!this.apiKey) {
      yield '[OpenAI] 未配置 API Key，请在 AI 设置中填写或设置环境变量 OPENAI_API_KEY。';
      return;
    }

    const url = `${this.endpoint.replace(/\/+$/, '')}/chat/completions`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: true,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        yield `[OpenAI] API 请求失败 (${response.status}): ${errorText}`;
        return;
      }

      if (!response.body) {
        yield '[OpenAI] 响应体为空，无法读取流式数据。';
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // 保留最后一行（可能不完整）
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;

          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') return;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              yield content;
            }
          } catch {
            // 忽略无法解析的行
          }
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误';
      yield `[OpenAI] 请求异常: ${message}`;
    }
  }
}
