/**
 * AI endpoint 规范化
 *
 * 项目硬约束：所有 AI endpoint 必须用此模块的函数规范化 + 校验。
 * 处理用户填入的不同 URL 格式，统一输出带 /chat/completions 后缀的完整端点。
 */

/**
 * D11: 校验 endpoint 是否合法
 *
 * 硬约束：
 * - 必须是 http:// 或 https:// 协议（防止 file://、javascript: 等协议 SSRF）
 * - 必须有有效主机名
 * - 不允许 localhost/127.0.0.1/内网 IP（生产环境，开发环境除外）
 *
 * @throws Error 如果 endpoint 不合法
 */
export function validateEndpoint(endpoint: string): void {
  if (!endpoint || typeof endpoint !== 'string') {
    throw new Error('endpoint 不能为空');
  }

  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error(`endpoint 格式无效: ${endpoint}`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`endpoint 协议必须是 http 或 https，当前为 ${url.protocol}`);
  }

  if (!url.hostname) {
    throw new Error('endpoint 缺少主机名');
  }

  // 生产环境禁止内网地址（SSRF 防护）
  if (process.env.NODE_ENV === 'production') {
    const host = url.hostname.toLowerCase();
    const isInternal =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host === '0.0.0.0' ||
      host.endsWith('.local');
    if (isInternal) {
      throw new Error(`生产环境不允许内网地址: ${host}`);
    }
  }
}

/**
 * 规范化聊天端点 URL
 *
 * 用户可能填入：
 * - https://api.deepseek.com           → 补 /v1/chat/completions
 * - https://api.deepseek.com/v1        → 补 /chat/completions
 * - https://api.deepseek.com/v1/       → 去尾斜杠 + 补 /chat/completions
 * - https://api.deepseek.com/v1/chat/completions → 直接用
 *
 * D11: 规范化前先调 validateEndpoint 做硬约束校验。
 * 调用方无需单独调 validateEndpoint，normalizeChatEndpoint 已内置。
 *
 * @param endpoint 用户填入的 endpoint，不传则用默认值
 * @param defaultEndpoint 默认 endpoint（默认 https://api.deepseek.com/v1）
 */
export function normalizeChatEndpoint(
  endpoint?: string,
  defaultEndpoint = 'https://api.deepseek.com/v1',
): string {
  const base = endpoint?.trim().replace(/\/+$/, '') || defaultEndpoint;
  // D11: 规范化前先校验（用户填入的 endpoint 可能是恶意 URL）
  validateEndpoint(base);
  if (base.endsWith('/chat/completions')) return base;
  return `${base}/chat/completions`;
}
