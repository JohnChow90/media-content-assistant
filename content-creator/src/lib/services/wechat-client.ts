/**
 * 微信草稿客户端封装
 *
 * B5 修复：原 wechat-api.ts 直接在客户端持有 AppSecret（存 localStorage），
 * 任何 XSS 都能偷走等于公众号被接管。现在改为通过服务端 API 路由调用，
 * 客户端不再接触 AppSecret。
 *
 * 对应服务端路由：
 * - GET  /api/wechat/draft/list   → getDraftList
 * - POST /api/wechat/draft/save   → saveDraft
 * - POST /api/wechat/draft/delete → deleteDraft
 */

// ─── 类型定义（从原 wechat-api.ts 迁移，供前端使用） ──────────────────────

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

export interface WeChatDraft {
  media_id: string;
  update_time: number;
  content: {
    news_item: WeChatNewsItem[];
    create_time: number;
    update_time: number;
  };
}

export interface WeChatDraftListResponse {
  total_count: number;
  item_count: number;
  item: WeChatDraft[];
}

// ─── 客户端封装（通过服务端 API 路由） ──────────────────────────────────

/**
 * 获取微信草稿列表
 */
export async function getWeChatDraftList(
  offset: number = 0,
  count: number = 20,
): Promise<WeChatDraftListResponse> {
  const res = await fetch(
    `/api/wechat/draft/list?offset=${offset}&count=${count}`,
    { method: 'GET' },
  );
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || '获取草稿列表失败');
  }
  // 服务端返回的 data 是微信原始响应
  return data.data as WeChatDraftListResponse;
}

/**
 * 删除微信草稿
 */
export async function deleteWeChatDraft(mediaId: string): Promise<void> {
  const res = await fetch('/api/wechat/draft/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mediaId }),
  });
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || '删除草稿失败');
  }
}

/**
 * 保存草稿到微信草稿箱
 */
export async function saveWeChatDraft(
  title: string,
  content: string,
  digest: string = '',
  coverImage?: string,
): Promise<string> {
  const res = await fetch('/api/wechat/draft/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content, digest, coverImage }),
  });
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || '保存草稿失败');
  }
  return data.mediaId as string;
}

/**
 * 发布草稿（群发）
 *
 * 注意：当前服务端未实现 freepublish 路由，此函数暂不可用。
 * 保留接口以便前端代码无需大改，调用时会抛错。
 */
export async function publishWeChatDraft(_mediaId: string): Promise<number> {
  throw new Error('发布功能尚未实现，请到微信公众平台手动发布');
}
