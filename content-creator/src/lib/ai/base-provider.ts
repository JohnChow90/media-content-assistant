/**
 * AI 提供者抽象基类
 *
 * 所有 AI 提供者（OpenAI、通义千问、文心一言、智谱等）都必须继承此类，
 * 并实现 `name` 属性和 `sendMessage` 方法。
 */

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_call_id?: string;
  name?: string;
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

export interface ToolResultMessage {
  role: 'tool';
  content: string;
  tool_call_id: string;
  name: string;
}

export type ExtendedChatMessage = ChatMessage | ToolResultMessage;

export interface SendMessageOptions {
  messages: ExtendedChatMessage[];
  model: string;
  tools?: ToolDefinition[];
  stream?: boolean;
}

export interface ChatCompletion {
  content: string | null;
  tool_calls?: ToolCall[];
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

  /**
   * 发送消息并获取完整回复（非流式），支持工具调用
   *
   * 当启用 tools 时，模型可能返回 tool_calls 而非文本内容。
   * 此时需要执行工具后再次调用此方法获取最终回复。
   */
  abstract sendMessageWithTools(
    options: SendMessageOptions,
  ): Promise<ChatCompletion>;
}
