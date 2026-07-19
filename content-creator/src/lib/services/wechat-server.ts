/**
 * 微信草稿同步服务（服务端）
 *
 * 从环境变量读取 WECHAT_APP_ID / WECHAT_APP_SECRET，
 * 封装微信草稿相关 API 调用。
 *
 * 注意：此模块仅在服务端使用（API 路由 / Server Components），
 * 不标记 'use client'。
 */

const WECHAT_API_BASE = 'https://api.weixin.qq.com';

// ─── 类型定义 ────────────────────────────────────────────────────

/** 微信草稿列表响应（简化版，仅包含前端用到的字段） */
export interface WeChatDraftListResponse {
  total_count: number;
  item_count: number;
  item: Array<{
    media_id: string;
    content: {
      news_item: Array<{
        title: string;
        author: string;
        digest: string;
        content: string;
        content_source_url: string;
        thumb_media_id: string;
        show_cover_pic: number;
        url: string;
      }>;
    };
    update_time: number;
  }>;
}

// ─── access_token 模块级缓存 ─────────────────────────────────────

let cachedToken: string | null = null;
let tokenExpiry = 0;
// A13 修复：并发刷新锁。
// 原实现无 inflight 锁，多个请求同时命中"缓存过期"时会并发调用微信 token 接口，
// 触发 API 限流（QPS 限制），且后到的 token 会覆盖前到的，导致前一批请求用到失效 token。
// 现在用一个 inflight Promise 串行化：并发请求共享同一个刷新 Promise，避免重复刷新。
let inflight: Promise<string> | null = null;

/**
 * 实际刷新 access_token（不检查缓存，直接调微信接口）
 *
 * C17 修复：微信 API 要求 appid/secret 通过 query 传递（不接受 body），
 * 这是微信协议约束，无法改变。但 access_token URL 容易进入日志
 * （fetch error stack / proxy access log）。
 * 修复策略：
 * 1. 用 URLSearchParams 构造 query，避免拼接错误
 * 2. 错误日志中绝不打印完整 URL（只记录 errcode/errmsg/HTTP status）
 * 3. fetch 失败时抛出的 Error 不带 URL
 */
async function doRefreshToken(): Promise<string> {
  const appId = process.env.WECHAT_APP_ID;
  const appSecret = process.env.WECHAT_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error(
      '缺少微信配置：请设置环境变量 WECHAT_APP_ID 和 WECHAT_APP_SECRET'
    );
  }

  // C17：用 URLSearchParams 构造，避免手动拼接出错
  const params = new URLSearchParams({
    grant_type: 'client_credential',
    appid: appId,
    secret: appSecret,
  });
  const url = `${WECHAT_API_BASE}/cgi-bin/token?${params.toString()}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (e) {
    // C17：网络错误不打印 URL（URL 含 appSecret）
    throw new Error(`获取 access_token 失败：网络错误（${e instanceof Error ? e.message : 'unknown'}）`);
  }

  if (!response.ok) {
    // C17：不打印 URL
    throw new Error(
      `获取 access_token 失败: HTTP ${response.status} ${response.statusText}`
    );
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`获取 access_token 失败: [${data.errcode}] ${data.errmsg}`);
  }

  // 缓存 token（提前 5 分钟过期，避免边界失效）
  cachedToken = data.access_token as string;
  tokenExpiry = Date.now() + ((data.expires_in as number) - 300) * 1000;

  return cachedToken;
}

/**
 * C17 修复：统一的微信 API 调用 helper
 * - 自动附加 access_token（query 形式，微信协议要求）
 * - 错误日志中绝不打印 URL（避免 token 泄漏到 access log / error stack）
 * - 返回 errcode/errmsg 让调用方判断
 *
 * @param path API 路径，如 '/cgi-bin/draft/add'
 * @param options fetch options
 * @param extraQuery 额外的 query 参数（如 type=image）
 */
// C17: data 类型因 API 不同而异（media_id / draft_id / 列表等）。
// 微信 API 错误时返回 { errcode, errmsg }，成功时返回各 API 特有的字段。
// 这里定义一个联合类型，调用方按需断言为具体响应类型。
interface WeChatApiDataBase {
  errcode?: number;
  errmsg?: string;
}
type WeChatApiResponse = { ok: boolean; status: number; data: WeChatApiDataBase & Record<string, unknown> };

async function callWeChatApi(
  path: string,
  options: RequestInit = {},
  extraQuery: Record<string, string> = {},
): Promise<WeChatApiResponse> {
  const token = await getAccessToken();
  // C17：用 URLSearchParams 构造 query，避免手动拼接出错
  const params = new URLSearchParams({ access_token: token, ...extraQuery });
  const url = `${WECHAT_API_BASE}${path}?${params.toString()}`;

  let response: Response;
  try {
    response = await fetch(url, options);
  } catch (e) {
    // C17：网络错误不打印 URL（URL 含 access_token）
    throw new Error(`微信 API 调用失败（${path}）：网络错误（${e instanceof Error ? e.message : 'unknown'}）`);
  }

  if (!response.ok) {
    // C17：HTTP 错误不打印 URL
    throw new Error(
      `微信 API 调用失败（${path}）: HTTP ${response.status} ${response.statusText}`
    );
  }

  const data = await response.json();
  return { ok: !data.errcode, status: response.status, data };
}

/**
 * 获取微信 access_token
 * 使用模块级变量缓存，过期前 5 分钟刷新。
 * A13 修复：加 inflight Promise 锁，并发请求共享同一次刷新，避免 QPS 超限。
 */
export async function getAccessToken(): Promise<string> {
  // 命中缓存
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  // 已有刷新在进行中，复用同一个 Promise
  if (inflight) {
    return inflight;
  }

  // 发起刷新，finally 清理 inflight 让后续过期可再次刷新
  inflight = doRefreshToken().finally(() => {
    inflight = null;
  });
  return inflight;
}

// ─── 上传图片素材 ────────────────────────────────────────────────

/**
 * 上传图片素材（用作封面图）
 * @param imageBuffer 图片二进制数据
 * @param filename 文件名（含扩展名，如 cover.png）
 * @returns media_id
 */
export async function uploadImage(
  imageBuffer: Buffer,
  filename: string
): Promise<string> {
  const formData = new FormData();
  formData.append('media', new Blob([new Uint8Array(imageBuffer)]), filename);

  // C17：用 callWeChatApi 统一处理 token 附加和日志脱敏
  const { data } = await callWeChatApi(
    '/cgi-bin/material/add_material',
    { method: 'POST', body: formData },
    { type: 'image' },
  );

  if (data.errcode) {
    throw new Error(`上传图片失败: [${data.errcode}] ${data.errmsg}`);
  }

  return data.media_id as string;
}

// ─── 草稿管理 ────────────────────────────────────────────────────

export interface SaveDraftParams {
  title: string;
  /** HTML 格式正文 */
  content: string;
  digest: string;
  thumbMediaId: string;
}

/**
 * 保存草稿到微信草稿箱
 * @returns media_id
 */
export async function saveDraft(params: SaveDraftParams): Promise<string> {
  const article = {
    title: params.title,
    author: '平野先生',
    digest: params.digest,
    content: params.content,
    content_source_url: '',
    thumb_media_id: params.thumbMediaId,
    show_cover_pic: 1,
    need_open_comment: 0,
    only_fans_can_comment: 0,
  };

  // C17：用 callWeChatApi 统一处理 token 附加和日志脱敏
  const { data } = await callWeChatApi(
    '/cgi-bin/draft/add',
    {
      method: 'POST',
      body: JSON.stringify({ articles: [article] }),
      headers: { 'Content-Type': 'application/json' },
    },
  );

  if (data.errcode) {
    throw new Error(`保存草稿失败: [${data.errcode}] ${data.errmsg}`);
  }

  return data.media_id as string;
}

/**
 * 删除草稿
 *
 * C18 修复：mediaId 加格式校验，防止空值/超长值进入微信 API
 */
export async function deleteDraft(mediaId: string): Promise<void> {
  // C18：mediaId 格式校验（微信返回的 media_id 通常是字符串，长度 1-200）
  // 不限制字符集（微信 media_id 可能含 = + / 等 base64 字符），只防注入和异常长度
  if (!mediaId || typeof mediaId !== 'string' || mediaId.length === 0 || mediaId.length > 200) {
    throw new Error('mediaId 格式异常');
  }
  // 防注入：拒绝含 SQL/JS 注入特征字符
  if (/['";<>\\]/.test(mediaId)) {
    throw new Error('mediaId 含非法字符');
  }

  // C17：用 callWeChatApi 统一处理 token 附加和日志脱敏
  const { data } = await callWeChatApi(
    '/cgi-bin/draft/delete',
    {
      method: 'POST',
      body: JSON.stringify({ media_id: mediaId }),
      headers: { 'Content-Type': 'application/json' },
    },
  );

  if (data.errcode) {
    throw new Error(`删除草稿失败: [${data.errcode}] ${data.errmsg}`);
  }
}

/**
 * 获取草稿列表
 * @param offset 起始位置
 * @param count 每页数量（最大 20）
 */
export async function getDraftList(
  offset: number = 0,
  count: number = 20
): Promise<WeChatDraftListResponse> {
  // C17：用 callWeChatApi 统一处理 token 附加和日志脱敏
  const { data } = await callWeChatApi(
    '/cgi-bin/draft/batchget',
    {
      method: 'POST',
      body: JSON.stringify({ offset, count, no_content: 0 }),
      headers: { 'Content-Type': 'application/json' },
    },
  );

  if (data.errcode) {
    throw new Error(`获取草稿列表失败: [${data.errcode}] ${data.errmsg}`);
  }

  return data as unknown as WeChatDraftListResponse;
}
