import type { NextConfig } from "next";

/**
 * D24: 安全 HTTP headers
 *
 * 设计决策：
 * - X-Frame-Options: DENY — 防止点击劫持（页面被 iframe 嵌入）
 * - X-Content-Type-Options: nosniff — 防止 MIME 嗅探
 * - Referrer-Policy: strict-origin-when-cross-origin — 跨域只暴露 origin，保护 query 中的 token
 * - Permissions-Policy — 禁用摄像头/麦克风/地理位置等敏感 API（本项目用不到）
 * - Strict-Transport-Security — 强制 HTTPS（仅在 HTTPS 连接生效，localhost dev 不受影响）
 * - X-DNS-Prefetch-Control: off — 关闭 DNS 预取，避免泄漏内网域名
 *
 * 未添加 Content-Security-Policy：
 * 本项目动态调用多个外部 AI/微信 API（OpenAI/Agnes/WeChat/Supabase），
 * 且 Next.js 内联脚本/样式较多，CSP 策略复杂易破坏功能。
 * 如需添加，建议先用 Content-Security-Policy-Report-Only 模式观察再切换。
 */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
];

const nextConfig: NextConfig = {
  compress: true,
  output: 'standalone',
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};
export default nextConfig;
