import { getPlatforms } from '@/lib/store/platforms';

// ─── WeChat API Configuration ────────────────────────────────────────────────

const WECHAT_API_BASE = 'https://api.weixin.qq.com';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface WeChatAccessToken {
  access_token: string;
  expires_in: number;
}

export interface WeChatDraft {
  media_id: string;
  update_time: number;
  content: WeChatDraftContent;
}

export interface WeChatDraftContent {
  news_item: WeChatNewsItem[];
  create_time: number;
  update_time: number;
}

export interface WeChatNewsItem {
  title: string;
  author: string;
  digest: string;
  content: string;
  content_source_url: string;
  thumb_media_id: string;
  show_cover_pic: 0 | 1;
  need_open_comment: 0 | 1;
  only_fans_can_comment: 0 | 1;
}

export interface WeChatUploadResponse {
  media_id: string;
  url: string;
}

export interface WeChatDraftListResponse {
  total_count: number;
  item_count: number;
  item: WeChatDraft[];
}

export interface WeChatApiResponse {
  errcode: number;
  errmsg: string;
}

// ─── Token Management ────────────────────────────────────────────────────────

const TOKEN_CACHE_KEY = 'wechat_access_token';
const TOKEN_EXPIRY_KEY = 'wechat_token_expiry';

/**
 * 获取微信 access_token
 * 优先使用缓存，缓存失效时重新获取
 */
export async function getWeChatAccessToken(appId: string, appSecret: string): Promise<string> {
  // 检查缓存
  const cachedToken = localStorage.getItem(TOKEN_CACHE_KEY);
  const tokenExpiry = localStorage.getItem(TOKEN_EXPIRY_KEY);

  if (cachedToken && tokenExpiry && Date.now() < parseInt(tokenExpiry)) {
    return cachedToken;
  }

  // 从服务器获取新 token
  const response = await fetch(`${WECHAT_API_BASE}/cgi-bin/token`, {
    method: 'POST',
    body: JSON.stringify({
      grant_type: 'client_credential',
      appid: appId,
      secret: appSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`获取 access_token 失败: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`微信 API 错误: ${data.errcode} - ${data.errmsg}`);
  }

  // 缓存 token（提前 5 分钟过期）
  const expiryTime = Date.now() + (data.expires_in - 300) * 1000;
  localStorage.setItem(TOKEN_CACHE_KEY, data.access_token);
  localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());

  return data.access_token;
}

/**
 * 清除缓存的 token
 */
export function clearWeChatTokenCache(): void {
  localStorage.removeItem(TOKEN_CACHE_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
}

/**
 * 获取平台配置（AppID 和 AppSecret）
 */
async function getWeChatConfig(): Promise<{ appId: string; appSecret: string }> {
  const platforms = getPlatforms();
  const wechatPlatform = platforms.find((p: { code: string }) => p.code === 'wechat');

  if (!wechatPlatform) {
    throw new Error('未找到微信公众号平台配置');
  }

  const apiValues = wechatPlatform.apiValues || {};
  const appId = apiValues.appId;
  const appSecret = apiValues.appSecret;

  if (!appId || !appSecret) {
    throw new Error('请先在设置中配置微信公众号 AppID 和 AppSecret');
  }

  return { appId, appSecret };
}

// ─── Upload Material (图片/视频) ─────────────────────────────────────────────

/**
 * 上传永久素材（图片）
 */
export async function uploadWeChatImage(
  file: File
): Promise<WeChatUploadResponse> {
  const { appId, appSecret } = await getWeChatConfig();
  const token = await getWeChatAccessToken(appId, appSecret);

  const formData = new FormData();
  formData.append('media', file);

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/material/add_material?access_token=${token}&type=image`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(`上传图片失败: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`微信 API 错误: ${data.errcode} - ${data.errmsg}`);
  }

  return {
    media_id: data.media_id,
    url: data.url,
  };
}

// ─── Draft Management ────────────────────────────────────────────────────────

/**
 * 保存草稿到微信草稿箱
 */
export async function saveWeChatDraft(
  articles: WeChatNewsItem[]
): Promise<string> {
  const { appId, appSecret } = await getWeChatConfig();
  const token = await getWeChatAccessToken(appId, appSecret);

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/draft/add?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({
        articles,
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`保存草稿失败: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`微信 API 错误: ${data.errcode} - ${data.errmsg}`);
  }

  return data.media_id;
}

/**
 * 获取草稿列表
 */
export async function getWeChatDraftList(
  offset: number = 0,
  count: number = 20
): Promise<WeChatDraftListResponse> {
  const { appId, appSecret } = await getWeChatConfig();
  const token = await getWeChatAccessToken(appId, appSecret);

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/draft/batchget?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({
        offset,
        count,
        no_content: 0, // 返回完整内容
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`获取草稿列表失败: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`微信 API 错误: ${data.errcode} - ${data.errmsg}`);
  }

  return {
    total_count: data.total_count,
    item_count: data.item_count,
    item: data.item || [],
  };
}

/**
 * 删除草稿
 */
export async function deleteWeChatDraft(mediaId: string): Promise<void> {
  const { appId, appSecret } = await getWeChatConfig();
  const token = await getWeChatAccessToken(appId, appSecret);

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/draft/delete?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({
        media_id: mediaId,
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`删除草稿失败: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`微信 API 错误: ${data.errcode} - ${data.errmsg}`);
  }
}

/**
 * 更新草稿
 */
export async function updateWeChatDraft(
  mediaId: string,
  index: number,
  article: WeChatNewsItem
): Promise<void> {
  const { appId, appSecret } = await getWeChatConfig();
  const token = await getWeChatAccessToken(appId, appSecret);

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/draft/update?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({
        media_id: mediaId,
        index,
        articles: article,
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`更新草稿失败: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`微信 API 错误: ${data.errcode} - ${data.errmsg}`);
  }
}

// ── Free Publish (发布) ─────────────────────────────────────────────────────

/**
 * 发布草稿（群发）
 */
export async function publishWeChatDraft(
  mediaId: string
): Promise<number> {
  const { appId, appSecret } = await getWeChatConfig();
  const token = await getWeChatAccessToken(appId, appSecret);

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/freepublish/submit?access_token=${token}`,
    {
      method: 'POST',
      body: JSON.stringify({
        media_id: mediaId,
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error(`发布失败: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.errcode) {
    throw new Error(`微信 API 错误: ${data.errcode} - ${data.errmsg}`);
  }

  return data.publish_id;
}
