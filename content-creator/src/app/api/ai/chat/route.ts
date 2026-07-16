/**
 * AI 聊天 API 路由
 *
 * 接收前端聊天请求，调用对应的 AI 提供者，返回流式响应。
 * 支持所有 OpenAI 兼容接口的大模型。
 *
 * 支持两种模式：
 * 1. 流式对话模式（默认）：纯文本流式响应
 * 2. 工具调用模式：先获取工具调用，再由前端执行工具后重新请求
 */

import { NextRequest } from 'next/server';
import type { ZodIssue } from 'zod';
import { getDefaultSystemPrompt } from '@/lib/ai/prompts';
import { getToolDefinitions } from '@/lib/ai/tools';
import { OpenAIProvider } from '@/lib/ai/openai';
import type {
  ChatMessage,
  ExtendedChatMessage,
  ToolDefinition,
  ToolResultMessage,
} from '@/lib/ai/base-provider';
import { ChatRequestSchema } from '@/lib/api/schemas';
import { checkRateLimit, createRateLimitResponse } from '@/lib/api/rate-limit';
import { requireAuth } from '@/lib/api/auth';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    // B4: 鉴权检查
    const authError = await requireAuth(request);
    if (authError) return authError;

    // IP 限流检查
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1';
    const rateLimitResult = checkRateLimit(ip);
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult);
    }
    const body = await request.json();
    const parsed = ChatRequestSchema.safeParse(body);

    if (!parsed.success) {
      const zodErrors = parsed.error.issues.map((issue: ZodIssue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return new Response(
        JSON.stringify({
          error: '请求参数验证失败',
          details: zodErrors,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const {
      messages,
      model,
      apiKey,
      endpoint,
      systemPrompt,
      toolsEnabled = false,
      toolResults,
      pageContext,
    } = parsed.data;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: '消息列表不能为空' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // B4: 必须提供 apiKey 和 endpoint，否则返回 mock 响应
    if (!apiKey || !endpoint) {
      return createMockStreamResponse(messages as { role: string; content: string }[]);
    }

    // 构建系统提示词
    let finalSystemPrompt = systemPrompt || getDefaultSystemPrompt();
    if (pageContext) {
      finalSystemPrompt += `\n\n## 当前页面上下文\n${pageContext}`;
    }

    // 构建完整的消息列表
    // B7 修复：多轮工具调用时，assistant(tool_calls) 后必须紧跟对应的 tool 消息。
    // 前端现在直接把完整 currentMessages（含 tool 消息）作为 messages 发送，
    // 保持原始顺序，不再拆分到 toolResults。toolResults 参数保留向后兼容。
    const fullMessages: ExtendedChatMessage[] = [
      {
        role: 'system' as const,
        content: finalSystemPrompt,
      },
      ...messages.map((m) => {
        if (m.role === 'tool') {
          // 工具消息：保留 tool_call_id 和 name
          return {
            role: 'tool' as const,
            tool_call_id: m.tool_call_id || '',
            name: m.name || '',
            content: m.content || '',
          };
        }
        if (m.role === 'assistant' && m.tool_calls) {
          return {
            role: 'assistant' as const,
            content: m.content || '',
            tool_calls: m.tool_calls,
          };
        }
        return {
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content || '',
        };
      }),
    ];

    // 向后兼容：如果旧前端仍传 toolResults，追加到末尾
    if (toolResults && toolResults.length > 0) {
      for (const result of toolResults) {
        const toolMsg: ToolResultMessage = {
          role: 'tool',
          tool_call_id: result.tool_call_id,
          name: result.name,
          content: result.result,
        };
        fullMessages.push(toolMsg);
      }
    }

    // B4: 不复用单例 Provider，每次请求创建临时实例
    // 原实现用 providerRegistry 单例，并发请求会互相覆盖 apiKey，导致串号
    const provider = new OpenAIProvider({ apiKey, endpoint });

    const modelId = model || 'deepseek-chat';

    // ── 工具调用模式（非流式） ──
    if (toolsEnabled) {
      const toolDefs = getToolDefinitions() as unknown as ToolDefinition[];
      const completion = await provider.sendMessageWithTools({
        messages: fullMessages,
        model: modelId,
        tools: toolDefs,
      });

      if (completion.tool_calls && completion.tool_calls.length > 0) {
        // 返回工具调用信息，由前端执行
        return new Response(
          JSON.stringify({
            type: 'tool_calls',
            tool_calls: completion.tool_calls,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }

      // 没有工具调用，直接返回内容
      return new Response(
        JSON.stringify({
          type: 'content',
          content: completion.content || '',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    // ── 流式对话模式（默认） ──
    return createStreamResponse(provider, fullMessages as ChatMessage[], modelId);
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
 * 创建流式响应
 */
function createStreamResponse(
  provider: OpenAIProvider,
  messages: ChatMessage[],
  modelId: string,
): Response {
  if (!provider) {
    return createMockStreamResponse([]);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of provider.sendMessage(messages, modelId)) {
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
