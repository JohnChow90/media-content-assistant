/**
 * 简易速率限制器
 *
 * 基于内存的滑动窗口限流。
 *
 * C15 已知局限：单机内存 Map，Serverless / 多实例部署下限流失效
 * （每个实例独立计数，N 个实例 = N 倍配额）。
 * 生产部署建议改用 Upstash Redis / Vercel KV：
 *   import { Ratelimit } from '@upstash/ratelimit';
 *   import { Redis } from '@upstash/redis';
 * 当前实现适用于单机 / 本地开发，已通过 requireAuth 鉴权兜底。
 *
 * C16 已知局限：key 仅基于 IP（x-forwarded-for），可被匿名代理绕过，
 * 也会在同 NAT 内多用户时误伤。已登录用户应叠加 userId 作为 key。
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// 每 60 秒清理过期条目
const CLEANUP_INTERVAL = 60_000;
let lastCleanup = Date.now();

function cleanup(): void {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of store) {
    if (now >= entry.resetAt) {
      store.delete(key);
    }
  }
}

export interface RateLimitConfig {
  /** 时间窗口（毫秒） */
  windowMs: number;
  /** 窗口内最大请求数 */
  maxRequests: number;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  windowMs: 60_000, // 1 分钟
  maxRequests: 20,   // 每分钟 20 次
};

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

/**
 * 检查速率限制
 *
 * C16 修复：key 参数接受任意字符串（不只是 IP）。
 * 路由层应组合 IP + userId 作为 key，例如：
 *   const key = `chat:${ip}:${userId ?? 'anon'}`;
 * 这样同 NAT 多用户不会互相影响，登录用户也不会被匿名流量挤掉配额。
 *
 * @param key 限流 key（推荐格式：`<action>:<ip>:<userId?>`）
 * @param config 限流配置
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig = DEFAULT_CONFIG,
): RateLimitResult {
  const now = Date.now();
  const storageKey = `ratelimit:${key}`;

  cleanup();

  let entry = store.get(storageKey);

  // 首次请求或在窗口过期后重置
  if (!entry || now >= entry.resetAt) {
    entry = { count: 1, resetAt: now + config.windowMs };
    store.set(storageKey, entry);
    return {
      allowed: true,
      limit: config.maxRequests,
      remaining: config.maxRequests - 1,
      resetAt: entry.resetAt,
    };
  }

  entry.count++;
  const remaining = Math.max(0, config.maxRequests - entry.count);
  const allowed = entry.count <= config.maxRequests;

  return {
    allowed,
    limit: config.maxRequests,
    remaining,
    resetAt: entry.resetAt,
  };
}

/**
 * C16 修复：从请求中提取组合 key
 * 优先用已登录用户 ID，无则降级到 IP（同 NAT 多用户场景下更精准）
 */
export function getRateLimitKey(
  request: Request,
  action: string,
  userId?: string | null,
): string {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')?.trim()
    || 'unknown';
  // 已登录用户用 userId，匿名用户用 IP
  const identity = userId || `ip:${ip}`;
  return `${action}:${identity}`;
}

/**
 * 创建一个 HTTP 429 响应
 */
export function createRateLimitResponse(result: RateLimitResult): Response {
  return new Response(
    JSON.stringify({
      error: '请求过于频繁，请稍后再试',
      retryAfter: Math.ceil((result.resetAt - Date.now()) / 1000),
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(Math.ceil((result.resetAt - Date.now()) / 1000)),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
      },
    },
  );
}
