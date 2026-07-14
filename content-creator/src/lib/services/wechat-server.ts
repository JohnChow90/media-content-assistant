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

// ─── access_token 模块级缓存 ─────────────────────────────────────

let cachedToken: string | null = null;
let tokenExpiry = 0;

/**
 * 获取微信 access_token
 * 使用模块级变量缓存，过期前 5 分钟刷新
 */
export async function getAccessToken(): Promise<string> {
  // 命中缓存
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  const appId = process.env.WECHAT_APP_ID;
  const appSecret = process.env.WECHAT_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error(
      '缺少微信配置：请设置环境变量 WECHAT_APP_ID 和 WECHAT_APP_SECRET'
    );
  }

  const url = `${WECHAT_API_BASE}/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`;
  const response = await fetch(url);

  if (!response.ok) {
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
  const token = await getAccessToken();

  const formData = new FormData();
  formData.append('media', new Blob([new Uint8Array(imageBuffer)]), filename);

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/material/add_material?access_token=${token}&type=image`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(
      `上传图片失败: HTTP ${response.status} ${response.statusText}`
    );
  }

  const data = await response.json();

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
  const token = await getAccessToken();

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

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/draft/add?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({ articles: [article] }),
      headers: { 'Content-Type': 'application/json' },
    }
  );

  if (!response.ok) {
    throw new Error(
      `保存草稿失败: HTTP ${response.status} ${response.statusText}`
    );
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`保存草稿失败: [${data.errcode}] ${data.errmsg}`);
  }

  return data.media_id as string;
}

/**
 * 删除草稿
 */
export async function deleteDraft(mediaId: string): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/draft/delete?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({ media_id: mediaId }),
      headers: { 'Content-Type': 'application/json' },
    }
  );

  if (!response.ok) {
    throw new Error(
      `删除草稿失败: HTTP ${response.status} ${response.statusText}`
    );
  }

  const data = await response.json();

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
): Promise<any> {
  const token = await getAccessToken();

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/draft/batchget?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({ offset, count, no_content: 0 }),
      headers: { 'Content-Type': 'application/json' },
    }
  );

  if (!response.ok) {
    throw new Error(
      `获取草稿列表失败: HTTP ${response.status} ${response.statusText}`
    );
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`获取草稿列表失败: [${data.errcode}] ${data.errmsg}`);
  }

  return data;
}
