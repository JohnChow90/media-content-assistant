/**
 * AI endpoint 规范化
 *
 * 项目硬约束：所有 AI endpoint 必须用此函数规范化。
 * 处理用户填入的不同 URL 格式，统一输出带 /chat/completions 后缀的完整端点。
 */

/**
 * 规范化聊天端点 URL
 *
 * 用户可能填入：
 * - https://api.deepseek.com           → 补 /v1/chat/completions
 * - https://api.deepseek.com/v1        → 补 /chat/completions
 * - https://api.deepseek.com/v1/       → 去尾斜杠 + 补 /chat/completions
 * - https://api.deepseek.com/v1/chat/completions → 直接用
 *
 * @param endpoint 用户填入的 endpoint，不传则用默认值
 * @param defaultEndpoint 默认 endpoint（默认 https://api.deepseek.com/v1）
 */
export function normalizeChatEndpoint(
  endpoint?: string,
  defaultEndpoint = 'https://api.deepseek.com/v1',
): string {
  const base = endpoint?.trim().replace(/\/+$/, '') || defaultEndpoint;
  if (base.endsWith('/chat/completions')) return base;
  return `${base}/chat/completions`;
}
