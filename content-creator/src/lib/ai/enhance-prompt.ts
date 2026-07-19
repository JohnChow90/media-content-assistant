/**
 * 提示词增强
 *
 * 把用户输入的简短提问，扩写成更具体、更清晰的提示词，
 * 回填到输入框让用户确认后再发送。
 *
 * 设计原则：
 * - 保留用户原始意图，不改变方向
 * - 只补充关键信息（上下文、目标受众、输出格式等）
 * - 如果原始提问已足够清晰，只做轻微调整
 * - 只输出优化后的提问本身，不加解释
 */

import type { AIModel } from "@/lib/types";

/**
 * 调用 AI 增强用户提问
 *
 * @param input 用户输入的原始提问
 * @param model 当前选中的 AI 模型配置
 * @param pageContext 当前页面上下文（可选，让增强更贴合场景）
 * @returns 增强后的提问文本
 */
export async function enhancePrompt(
  input: string,
  model: AIModel | undefined,
  pageContext?: string,
): Promise<string> {
  if (!input.trim()) {
    throw new Error("请先输入要优化的提问");
  }

  if (!model?.apiKey || !model?.endpoint) {
    throw new Error("未配置 AI 模型，请在设置中配置 API Key 和 endpoint");
  }

  const enhanceInstruction = `你是一个提示词优化助手。请把下面的用户提问扩写得更具体、更清晰，让 AI 助手能更好地理解意图并给出高质量回答。

要求：
1. 保留用户原始意图，不要改变方向
2. 补充必要的上下文、目标受众、输出格式等关键信息
3. 如果原始提问已经足够清晰，只做轻微调整，不要画蛇添足
4. 只输出优化后的提问本身，不要加任何解释、前后缀、引号、markdown 标记

原始提问：
${input}`;

  const messages = [
    {
      role: "system" as const,
      content: pageContext
        ? `你是一个提示词优化助手。当前页面上下文：${pageContext}`
        : "你是一个提示词优化助手。",
    },
    { role: "user" as const, content: enhanceInstruction },
  ];

  // 走标准 chat API（非工具模式），流式接收
  const response = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages,
      model: model.modelCode || model.id,
      provider: model.provider || "openai",
      apiKey: model.apiKey,
      endpoint: model.endpoint,
      toolsEnabled: false,
      // 增强提问不需要页面上下文混入 system prompt，避免双重注入
      pageContext: undefined,
    }),
  });

  if (!response.ok) {
    let detail = "";
    try {
      const err = await response.json();
      detail = err.error || err.message || JSON.stringify(err);
    } catch {
      detail = await response.text().catch(() => "");
    }
    throw new Error(`增强失败 (${response.status})${detail ? `：${detail}` : ""}`);
  }

  const contentType = response.headers.get("content-type") || "";

  // 流式响应：逐块拼接
  if (contentType.includes("text/event-stream") && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let result = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data:")) continue;
        const data = trimmed.slice(5).trim();
        if (data === "[DONE]") continue;
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.content) {
            result += parsed.content;
          }
        } catch (e) {
          // JSON.parse 抛出的错误直接向上抛，避免吞掉 enhancePrompt 自己抛的 error
          if (e instanceof SyntaxError) continue;
          throw e;
        }
      }
    }
    return result.trim();
  }

  // 非流式 JSON 响应（兜底）
  const data = await response.json();
  if (data.type === "content") {
    return (data.content || "").trim();
  }
  throw new Error(data.error || "增强失败：未知响应类型");
}
