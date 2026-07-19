/**
 * 内部草稿箱 Store
 *
 * 管理文章草稿的增删改查，支持图片、排期关联、微信同步状态。
 * 数据存储在 localStorage，key 为 cc_drafts。
 *
 * B1 修复：base64 图片改存 IndexedDB，localStorage 只存 idb:// 引用。
 * createDraft / updateDraft 改为 async，写入前自动迁移图片。
 * UI 读取时用 getDraftsWithResolvedImages / getDraftByIdWithResolvedImages
 * 把 idb:// 引用解析回 base64 用于显示。
 */

import type { Draft, DraftImage, DraftStatus } from '@/lib/types/workflow';
import { emitStoreChange } from './store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';
import {
  migrateDraftImages,
  resolveImageUrl,
  deleteImages,
} from '@/lib/utils/image-storage';

const STORAGE_KEY = 'cc_drafts';

/** 获取所有草稿（localStorage 原始数据，图片 url 可能是 idb:// 引用） */
export function getDrafts(): Draft[] {
  return getFromStorage<Draft[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取单个草稿（localStorage 原始数据） */
export function getDraftById(id: string): Draft | undefined {
  return getDrafts().find((d) => d.id === id);
}

/**
 * 获取所有草稿并解析图片 URL（用于 UI 显示）
 * 把 idb:// 引用解析回 base64 data URL
 */
export async function getDraftsWithResolvedImages(): Promise<Draft[]> {
  const drafts = getDrafts();
  return Promise.all(
    drafts.map(async (d) => {
      const [coverImage, images] = await Promise.all([
        d.coverImage ? resolveImageUrl(d.coverImage) : Promise.resolve(d.coverImage),
        Promise.all(
          d.images.map(async (img) => ({
            ...img,
            url: await resolveImageUrl(img.url),
          })),
        ),
      ]);
      return { ...d, coverImage, images };
    }),
  );
}

/**
 * 根据 ID 获取单个草稿并解析图片 URL（用于 UI 显示）
 */
export async function getDraftByIdWithResolvedImages(
  id: string,
): Promise<Draft | undefined> {
  const draft = getDraftById(id);
  if (!draft) return undefined;
  const [coverImage, images] = await Promise.all([
    draft.coverImage ? resolveImageUrl(draft.coverImage) : Promise.resolve(draft.coverImage),
    Promise.all(
      draft.images.map(async (img) => ({
        ...img,
        url: await resolveImageUrl(img.url),
      })),
    ),
  ]);
  return { ...draft, coverImage, images };
}

/**
 * 创建草稿
 *
 * B1: 写入前先把 base64 图片迁移到 IndexedDB，localStorage 只存 idb:// 引用
 */
export async function createDraft(
  data: Omit<Draft, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Draft> {
  // 迁移图片到 IndexedDB
  const migrated = await migrateDraftImages(data);

  const drafts = getDrafts();
  const now = new Date().toISOString();
  const newDraft: Draft = {
    ...migrated,
    id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  };
  drafts.unshift(newDraft);
  setToStorage(STORAGE_KEY, drafts);
  emitStoreChange('drafts');
  return newDraft;
}

/**
 * 更新草稿
 *
 * B1: 如果 updates 含图片，先迁移到 IndexedDB
 * P7 修复：处理 coverImage 为 null（用户主动清空封面图）的边界情况
 */
export async function updateDraft(
  id: string,
  updates: Partial<Omit<Draft, 'id' | 'createdAt'>>,
): Promise<Draft | undefined> {
  const drafts = getDrafts();
  const index = drafts.findIndex((d) => d.id === id);
  if (index === -1) return undefined;

  // 如果 updates 含图片字段，先迁移
  let migratedUpdates = updates;
  if (updates.coverImage !== undefined || updates.images !== undefined) {
    const current = drafts[index];

    // P7: coverImage 可能是 string | null | undefined
    // - undefined：保持原值
    // - null：用户主动清空
    // - string：新图片（可能是 base64 需迁移）
    const coverImage =
      updates.coverImage !== undefined ? updates.coverImage : current.coverImage;
    const images =
      updates.images !== undefined ? updates.images : current.images;

    // P7: 只有 coverImage 是非空字符串时才走迁移，null/undefined 直接透传
    if (coverImage || (images && images.length > 0)) {
      const migrated = await migrateDraftImages({
        coverImage: coverImage ?? undefined,
        images: images ?? [],
      });
      migratedUpdates = {
        ...updates,
        coverImage: migrated.coverImage,
        images: migrated.images,
      };
    } else {
      // coverImage 为 null（清空封面）或 images 为空数组
      migratedUpdates = {
        ...updates,
        coverImage: coverImage, // null 或 undefined
        images: images ?? [],
      };
    }
  }

  drafts[index] = {
    ...drafts[index],
    ...migratedUpdates,
    updatedAt: new Date().toISOString(),
  };
  setToStorage(STORAGE_KEY, drafts);
  emitStoreChange('drafts');
  return drafts[index];
}

/** 删除草稿（同时清理 IndexedDB 中的图片） */
export async function deleteDraft(id: string): Promise<Draft[]> {
  const drafts = getDrafts();
  const draft = drafts.find((d) => d.id === id);
  // B1: 清理 IndexedDB 中的图片
  if (draft) {
    const urls = [
      draft.coverImage,
      ...draft.images.map((img) => img.url),
    ].filter((u): u is string => !!u);
    await deleteImages(urls);
  }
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
export async function updateDraftStatus(
  id: string,
  status: DraftStatus,
): Promise<Draft | undefined> {
  const updates: Partial<Draft> = { status };
  if (status === 'published') {
    updates.publishedAt = new Date().toISOString();
  }
  return updateDraft(id, updates);
}

/** 添加配图到草稿 */
export async function addImageToDraft(
  draftId: string,
  image: Omit<DraftImage, 'id'>,
): Promise<Draft | undefined> {
  const draft = getDraftById(draftId);
  if (!draft) return undefined;
  const newImage: DraftImage = {
    ...image,
    id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  };
  return updateDraft(draftId, { images: [...draft.images, newImage] });
}

/** 标记微信草稿同步状态 */
export async function markWeChatSynced(
  draftId: string,
  wechatMediaId: string,
): Promise<Draft | undefined> {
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
export async function clearDrafts(): Promise<void> {
  setToStorage(STORAGE_KEY, []);
  // D19: 同时清空 IndexedDB 中的图片，避免 localStorage 清空后残留孤儿图片
  const { clearAllImages } = await import('@/lib/utils/image-storage');
  await clearAllImages();
  emitStoreChange('drafts');
}
