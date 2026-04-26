/**
 * AI 聊天 API 路由
 *
 * 接收前端聊天请求，调用对应的 AI 提供者，返回流式响应。
 * 支持所有 OpenAI 兼容接口的大模型。
 */

import { NextRequest } from 'next/server';
import {
  getProvider,
  getOrCreateOpenAICompatibleProvider,
} from '@/lib/ai/providers';
import { getDefaultSystemPrompt } from '@/lib/ai/prompts';
import { OpenAIProvider } from '@/lib/ai/openai';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      messages,
      model,
      provider: providerName,
      apiKey,
      endpoint,
      systemPrompt,
    } = body as {
      messages: { role: string; content: string }[];
      model?: string;
      provider?: string;
      apiKey?: string;
      endpoint?: string;
      systemPrompt?: string;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: '消息列表不能为空' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // 构建完整的消息列表（包含系统提示词）
    const fullMessages = [
      {
        role: 'system' as const,
        content: systemPrompt || getDefaultSystemPrompt(),
      },
      ...messages.map((m) => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
      })),
    ];

    // 获取或创建提供者（支持自定义 provider 名称）
    let provider = providerName
      ? getProvider(providerName)
      : undefined;

    // 如果提供者不存在，尝试创建一个 OpenAI 兼容的
    if (!provider && providerName && endpoint) {
      provider = getOrCreateOpenAICompatibleProvider(providerName, endpoint);
    }

    if (!provider) {
      return createMockStreamResponse(messages);
    }

    // 动态更新提供者配置（apiKey / endpoint）
    if (provider instanceof OpenAIProvider) {
      provider.updateConfig({
        apiKey: apiKey || undefined,
        endpoint: endpoint || undefined,
      });
    }

    const modelId = model || 'deepseek-chat';

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of provider.sendMessage(
            fullMessages,
            modelId,
          )) {
            const data = `data: ${JSON.stringify({ content: chunk })}\n\n`;
            controller.enqueue(encoder.encode(data));
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : '未知错误';
          const errorData = `data: ${JSON.stringify({ error: errorMessage })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : '服务器内部错误';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
}

/**
 * 创建模拟流式响应（当未配置 API Key 时使用）
 */
function createMockStreamResponse(
  messages: { role: string; content: string }[],
): Response {
  const lastUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'user');
  const userContent = lastUserMessage?.content || '';

  const mockResponse = `感谢您的消息！当前 AI 助手尚未完全配置。

您发送的内容：「${userContent.slice(0, 100)}${userContent.length > 100 ? '...' : ''}」

**配置说明：**
- 请在「系统设置 → AI 模型」中配置对应模型的 API Key
- 支持 DeepSeek、OpenAI、Claude、Gemini、通义千问、Kimi、智谱 GLM、文心一言等主流大模型
- 也支持接入任意 OpenAI 兼容接口的自定义模型
- 配置完成后即可获得真实的 AI 智能回复

**快速开始：**
1. 点击右上角设置图标
2. 选择要使用的 AI 模型
3. 填入对应的 API Key
4. 开始对话`;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const chars = mockResponse.split('');
      for (let i = 0; i < chars.length; i++) {
        const data = `data: ${JSON.stringify({ content: chars[i] })}\n\n`;
        controller.enqueue(encoder.encode(data));
        if (i % 3 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
