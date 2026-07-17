/**
 * 微信 API 错误处理工具
 *
 * B7 + B8 修复：
 * - 微信 API 错误信息直接回传客户端会泄漏 errcode/appid/IP 提示等敏感信息
 * - 40164（IP 不在白名单）需要专门处理，给用户明确的"去配置 IP 白名单"指引
 *
 * 本模块统一处理微信错误，返回对用户友好的错误消息。
 * 服务端日志仍保留完整 error 对象用于排查。
 */

/**
 * 微信 API 错误码到用户友好提示的映射
 *
 * 错误码参考：https://developers.weixin.qq.com/doc/offiaccount/Getting_Started/Explanation_on_API_Getting_Started.html
 */
const WECHAT_ERROR_MESSAGES: Record<number, string> = {
  40001: 'access_token 无效或已过期，请稍后重试',
  40002: '公众号类型不正确，请检查账号类型',
  40003: 'AppID 不合法，请检查配置',
  40004: '媒体类型不合法',
  40007: 'media_id 过期或无效',
  40125: 'AppSecret 不正确，请检查环境变量配置',
  // B8: IP 白名单错误，给用户明确指引
  40164: '服务器 IP 不在公众号白名单内。请到微信公众平台 → 开发 → 基本配置 → IP 白名单中添加服务器 IP',
  45009: 'API 调用次数超限，请稍后重试',
  48001: '公众号未开通此接口权限',
  // 草稿相关
  81013: '草稿数量超过上限，请先删除部分旧草稿',
  87013: '内容包含违规信息，请修改后重试',
};

/**
 * 微信 IP 白名单错误（40164）
 *
 * B8：路由层可检测此错误类型，返回明确的指引。
 */
export class WeChatIpWhitelistError extends Error {
  public readonly errcode: number;
  constructor() {
    super(WECHAT_ERROR_MESSAGES[40164]);
    this.name = 'WeChatIpWhitelistError';
    this.errcode = 40164;
  }
}

/**
 * 检测错误对象是否为微信 IP 白名单错误
 *
 * 微信 API 抛出的错误 message 形如：
 *   `[40164] invalid ip xxx.xxx.xxx.xxx, not in whitelist hint: [...]`
 */
export function isIpWhitelistError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /\[40164\]/.test(error.message) || error instanceof WeChatIpWhitelistError;
}

/**
 * 解析微信错误码
 *
 * 微信错误 message 形如 `[40164] invalid ip xxx`，提取出 40164
 */
export function parseWeChatErrcode(error: unknown): number | null {
  if (!(error instanceof Error)) return null;
  const match = error.message.match(/\[(\d+)\]/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * 将微信错误转换为用户友好的错误消息
 *
 * B7 修复：
 * - 已知错误码 → 返回中文提示
 * - 未知错误码 → 返回通用提示，不泄漏 errcode/appid/IP 等敏感信息
 *
 * @param error 原始错误
 * @returns 用户可读的错误消息
 */
export function formatWeChatError(error: unknown): string {
  const errcode = parseWeChatErrcode(error);

  if (errcode !== null && WECHAT_ERROR_MESSAGES[errcode]) {
    return WECHAT_ERROR_MESSAGES[errcode];
  }

  // B7：未知错误统一返回通用提示，避免泄漏 errcode/上游 IP 提示等敏感信息
  // 服务端日志保留完整 error 对象
  return '微信接口调用失败，请稍后重试或联系管理员查看服务端日志';
}

/**
 * 上游 AI API 错误处理
 *
 * B11 修复：
 * - 上游 errorText 可能含 trace id / 上游服务名 / 内部 IP
 * - 服务端 console.error 保留完整 errorText 用于排查
 * - 客户端只给通用提示 + 可选 traceId（用于工单对应）
 */
export function formatUpstreamError(error: unknown, traceId?: string): string {
  const base = '上游 AI 服务调用失败，请稍后重试';
  return traceId ? `${base}（traceId: ${traceId}）` : base;
}
