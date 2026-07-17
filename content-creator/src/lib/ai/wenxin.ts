/**
 * 文心一言（Wenxin）占位提供者
 *
 * 文心一言使用百度自有的 API 格式（access_token 鉴权 + 不同请求结构），
 * 与 OpenAI 不兼容。当前为占位实现，返回模拟响应。
 *
 * C30: 这是 intentional 的占位实现，不是遗忘的 TODO。
 * 文心一言 API 与 OpenAI 不兼容，需单独实现原生接入。
 * 未来接入时参考：
 * - 鉴权方式：使用 API Key + Secret Key 获取 access_token
 * - API 文档：https://cloud.baidu.com/doc/WENXINWORKSHOP/s/Jlil6u3h6
 * - 请求格式：POST https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/{model}
 */

import { BaseAIProvider, type ChatMessage, type SendMessageOptions, type ChatCompletion } from './base-provider';

export class WenxinProvider extends BaseAIProvider {
  name = 'wenxin';

  async *sendMessage(
    messages: ChatMessage[],
    model: string,
  ): AsyncGenerator<string> {
    void model;
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');

    yield `[文心一言] 当前为占位实现，尚未接入真实 API。\n\n`;
    yield `您发送的消息：「${lastUserMessage?.content || '（无）'}」\n\n`;
    yield `接入说明：\n`;
    yield `- 文心一言使用百度自有鉴权方式（API Key + Secret Key）\n`;
    yield `- 需要先获取 access_token，再调用 ERNIE Bot API\n`;
    yield `- 请求格式与 OpenAI 不兼容，需单独实现\n`;
    yield `- 请在 AI 设置中配置 API Key 和 Secret Key 后使用`;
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
