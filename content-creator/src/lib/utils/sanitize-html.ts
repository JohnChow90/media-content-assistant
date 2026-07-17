/**
 * HTML sanitize 工具
 *
 * A11 修复：所有 dangerouslySetInnerHTML 的内容必须先经过 sanitize，
 * 防止 XSS 攻击（尤其是来自微信 API 等外部不可信源的 HTML）。
 *
 * 使用 DOMPurify（客户端运行，业界标准）。
 * 允许微信公众号富文本所需的标签和样式，禁用脚本/事件/危险协议。
 */

import DOMPurify from 'dompurify';
import type { Config } from 'dompurify';

/**
 * 默认 sanitize 配置：允许常见富文本标签和内联样式，禁用脚本。
 *
 * - ALLOWED_TAGS：白名单标签，覆盖微信公众号编辑器常用元素
 * - ALLOWED_ATTR：白名单属性，包含 style 用于保留 inline 样式
 * - FORBID_ATTR：禁用所有 on* 事件属性（onclick/onload 等）
 * - ALLOW_DATA_ATTR：允许 data-* 自定义属性（微信草稿常用）
 */
const defaultConfig: Config = {
  ALLOWED_TAGS: [
    'p', 'br', 'hr',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup',
    'a', 'img',
    'ul', 'ol', 'li',
    'blockquote', 'pre', 'code',
    'span', 'div',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'figure', 'figcaption',
  ],
  ALLOWED_ATTR: [
    'href', 'title', 'target', 'rel',
    'src', 'alt', 'width', 'height',
    'style', 'class',
    'colspan', 'rowspan',
    'data-*',
  ],
  FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
  FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select'],
  // 拦截 javascript: data: 等危险协议
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|ftp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  ALLOW_DATA_ATTR: true,
};

/**
 * Sanitize HTML 字符串，返回安全的 HTML。
 *
 * @param dirty 原始 HTML（可能含恶意脚本）
 * @param config 可选的覆盖配置
 * @returns 安全的 HTML 字符串，可直接用于 dangerouslySetInnerHTML
 */
export function sanitizeHtml(dirty: string, config?: Config): string {
  if (!dirty) return '';
  // DOMPurify 3.x sanitize 默认返回 TrustedHTML 类型，强制转成 string 兼容 dangerouslySetInnerHTML
  return String(DOMPurify.sanitize(dirty, { ...defaultConfig, ...config }));
}
