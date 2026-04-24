/**
 * AI 提供者抽象基类
 *
 * 所有 AI 提供者（OpenAI、通义千问、文心一言、智谱等）都必须继承此类，
 * 并实现 `name` 属性和 `sendMessage` 方法。
 */

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export abstract class BaseAIProvider {
  /** 提供者名称标识，如 'openai'、'qwen'、'wenxin'、'zhipu' */
  abstract name: string;

  /**
   * 发送消息并返回流式响应
   *
   * @param messages - 对话消息列表
   * @param model - 模型标识符
   * @yields 逐块返回的文本内容
   */
  abstract sendMessage(
    messages: ChatMessage[],
    model: string,
  ): AsyncGenerator<string>;
}
