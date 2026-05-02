/**
 * 智谱（Zhipu）占位提供者
 *
 * 智谱 GLM 系列模型使用自有 API 格式，当前为占位实现，返回模拟响应。
 *
 * TODO: 接入智谱 GLM API
 * - 鉴权方式：使用 API Key（JWT 格式）
 * - API 文档：https://open.bigmodel.cn/dev/api
 * - 请求格式：POST https://open.bigmodel.cn/api/paas/v4/chat/completions
 * - 注意：智谱 API 也支持 OpenAI 兼容格式，可直接复用 OpenAIProvider
 */

import { BaseAIProvider, type ChatMessage, type SendMessageOptions, type ChatCompletion } from './base-provider';

export class ZhipuProvider extends BaseAIProvider {
  name = 'zhipu';

  async *sendMessage(
    messages: ChatMessage[],
    model: string,
  ): AsyncGenerator<string> {
    void model;
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');

    yield `[智谱 GLM] 当前为占位实现，尚未接入真实 API。\n\n`;
    yield `您发送的消息：「${lastUserMessage?.content || '（无）'}」\n\n`;
    yield `接入说明：\n`;
    yield `- 智谱 GLM 使用 JWT 格式的 API Key 鉴权\n`;
    yield `- API 地址：https://open.bigmodel.cn/api/paas/v4/chat/completions\n`;
    yield `- 智谱 API 兼容 OpenAI 格式，后续可直接复用 OpenAIProvider\n`;
    yield `- 请在 AI 设置中配置 API Key 后使用`;
  }

  async sendMessageWithTools(options: SendMessageOptions): Promise<ChatCompletion> {
    const chunks: string[] = [];
    for await (const chunk of this.sendMessage(options.messages, options.model)) {
      chunks.push(chunk);
    }
    return {
      content: chunks.join(''),
    };
  }
}
