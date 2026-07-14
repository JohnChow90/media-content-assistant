/**
 * 内部草稿箱 Store
 *
 * 管理文章草稿的增删改查，支持图片、排期关联、微信同步状态。
 * 数据存储在 localStorage，key 为 cc_drafts。
 */

import type { Draft, DraftImage, DraftStatus } from '@/lib/types/workflow';
import { emitStoreChange } from './store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

const STORAGE_KEY = 'cc_drafts';

/** 获取所有草稿 */
export function getDrafts(): Draft[] {
  return getFromStorage<Draft[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取单个草稿 */
export function getDraftById(id: string): Draft | undefined {
  return getDrafts().find((d) => d.id === id);
}

/** 创建草稿 */
export function createDraft(
  data: Omit<Draft, 'id' | 'createdAt' | 'updatedAt'>,
): Draft {
  const drafts = getDrafts();
  const now = new Date().toISOString();
  const newDraft: Draft = {
    ...data,
    id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  };
  drafts.unshift(newDraft);
  setToStorage(STORAGE_KEY, drafts);
  emitStoreChange('drafts');
  return newDraft;
}

/** 更新草稿 */
export function updateDraft(
  id: string,
  updates: Partial<Omit<Draft, 'id' | 'createdAt'>>,
): Draft | undefined {
  const drafts = getDrafts();
  const index = drafts.findIndex((d) => d.id === id);
  if (index === -1) return undefined;

  drafts[index] = {
    ...drafts[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  setToStorage(STORAGE_KEY, drafts);
  emitStoreChange('drafts');
  return drafts[index];
}

/** 删除草稿 */
export function deleteDraft(id: string): Draft[] {
  const drafts = getDrafts();
  const filtered = drafts.filter((d) => d.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  emitStoreChange('drafts');
  return filtered;
}

/** 按状态筛选草稿 */
export function getDraftsByStatus(status: DraftStatus): Draft[] {
  return getDrafts().filter((d) => d.status === status);
}

/** 搜索草稿 */
export function searchDrafts(query: string): Draft[] {
  const q = query.toLowerCase().trim();
  if (!q) return getDrafts();
  return getDrafts().filter(
    (d) =>
      d.title.toLowerCase().includes(q) ||
      d.content.toLowerCase().includes(q) ||
      d.tags.some((t) => t.toLowerCase().includes(q)),
  );
}

/** 更新草稿状态 */
export function updateDraftStatus(
  id: string,
  status: DraftStatus,
): Draft | undefined {
  const updates: Partial<Draft> = { status };
  if (status === 'published') {
    updates.publishedAt = new Date().toISOString();
  }
  return updateDraft(id, updates);
}

/** 添加配图到草稿 */
export function addImageToDraft(
  draftId: string,
  image: Omit<DraftImage, 'id'>,
): Draft | undefined {
  const draft = getDraftById(draftId);
  if (!draft) return undefined;
  const newImage: DraftImage = {
    ...image,
    id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  };
  return updateDraft(draftId, { images: [...draft.images, newImage] });
}

/** 标记微信草稿同步状态 */
export function markWeChatSynced(
  draftId: string,
  wechatMediaId: string,
): Draft | undefined {
  return updateDraft(draftId, { wechatMediaId });
}

/** 计算字数 */
export function countWords(content: string): number {
  // 去除 Markdown 语法后计算字数
  const plain = content
    .replace(/[#*`~>\-\[\]\(\)]/g, '')
    .replace(/\n+/g, ' ')
    .trim();
  return plain.length;
}

/** 清空所有草稿 */
export function clearDrafts(): void {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('drafts');
}
