/**
 * OpenAI 兼容 API 提供者
 *
 * 支持 OpenAI 官方 API 以及所有兼容 OpenAI 接口格式的服务（如通义千问）。
 * 使用原生 fetch 实现，支持流式响应（SSE）和工具调用（Function Calling）。
 */

import {
  BaseAIProvider,
  type ChatMessage,
  type SendMessageOptions,
  type ChatCompletion,
  type ToolCall,
} from './base-provider';
import { normalizeChatEndpoint } from './normalize';
import { formatUpstreamError } from '@/lib/api/wechat-errors';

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
    // B4: endpoint 必须规范化（项目硬约束）
    this.endpoint = normalizeChatEndpoint(
      options?.endpoint || process.env.OPENAI_BASE_URL,
      'https://api.openai.com/v1',
    );
  }

  /**
   * 更新 API 配置（运行时动态切换 key / endpoint）
   */
  updateConfig(options: OpenAIProviderOptions): void {
    if (options.apiKey !== undefined) this.apiKey = options.apiKey;
    if (options.endpoint !== undefined) {
      this.endpoint = normalizeChatEndpoint(options.endpoint, this.endpoint);
    }
  }

  async *sendMessage(
    messages: ChatMessage[],
    model: string,
  ): AsyncGenerator<string> {
    if (!this.apiKey) {
      yield '[OpenAI] 未配置 API Key，请在 AI 设置中填写或设置环境变量 OPENAI_API_KEY。';
      return;
    }

    // B4: 已在构造/updateConfig 中规范化，直接使用
    const url = this.endpoint;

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
        // B4: 30 秒超时，防止上游卡死
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        // B11: errorText 可能含 trace id / 上游服务名 / 内部 IP，服务端记录完整内容，客户端只给通用提示
        const errorText = await response.text();
        const traceId = `openai-stream-${Date.now()}`;
        console.error(`[OpenAI Provider] 流式请求失败 (status=${response.status}, traceId=${traceId}):`, errorText);
        yield `[OpenAI] ${formatUpstreamError(new Error(errorText), traceId)}`;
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

  async sendMessageWithTools(
    options: SendMessageOptions,
  ): Promise<ChatCompletion> {
    if (!this.apiKey) {
      return {
        content: '[OpenAI] 未配置 API Key，请在 AI 设置中填写或设置环境变量 OPENAI_API_KEY。',
      };
    }

    // B7 修复：this.endpoint 已在构造/updateConfig 中规范化（含 /chat/completions），
    // 不能再拼接，否则会得到 /chat/completions/chat/completions → 404
    const url = this.endpoint;

    const requestBody: Record<string, unknown> = {
      model: options.model,
      messages: options.messages.map((m) => {
        if (m.role === 'tool') {
          return {
            role: 'tool',
            tool_call_id: m.tool_call_id,
            name: m.name,
            content: m.content,
          };
        }
        if (m.role === 'assistant' && 'tool_calls' in m && m.tool_calls) {
          return {
            role: 'assistant',
            content: m.content || null,
            tool_calls: m.tool_calls,
          };
        }
        return {
          role: m.role,
          content: m.content,
        };
      }),
      stream: false,
    };

    if (options.tools && options.tools.length > 0) {
      requestBody.tools = options.tools;
      requestBody.tool_choice = 'auto';
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        // B11: errorText 可能含 trace id / 上游服务名 / 内部 IP，服务端记录完整内容，客户端只给通用提示
        const errorText = await response.text();
        const traceId = `openai-tools-${Date.now()}`;
        console.error(`[OpenAI Provider] 工具调用请求失败 (status=${response.status}, traceId=${traceId}):`, errorText);
        return {
          content: `[OpenAI] ${formatUpstreamError(new Error(errorText), traceId)}`,
        };
      }

      const data = await response.json();
      const choice = data.choices?.[0]?.message;

      if (!choice) {
        return { content: '[OpenAI] 响应中没有消息内容。' };
      }

      const content: string | null = choice.content || null;
      const tool_calls: ToolCall[] | undefined = choice.tool_calls;

      return { content, tool_calls };
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误';
      return { content: `[OpenAI] 请求异常: ${message}` };
    }
  }
}
