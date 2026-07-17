/**
 * IndexedDB 图片存储
 *
 * B1 修复：base64 图片占空间大（1K 图 200KB-1MB），存 localStorage 会撑爆 5-10MB 配额。
 * 改用 IndexedDB（容量几百 MB 起步）存图片数据，localStorage 只存元数据。
 *
 * 设计：
 * - IndexedDB store: cc_images，key 为图片 id，value 为 { id, data, mime, createdAt }
 * - DraftImage.url 仍保留兼容性：
 *   - 存 IndexedDB 后，url 改为 "idb://img_xxx" 形式
 *   - 读取时用 resolveImageUrl() 转回 base64（用于显示/导出）
 *   - 写入时用 isBase64Image() 判断是否需要迁移
 */

const DB_NAME = 'cc_image_db';
const DB_VERSION = 1;
const STORE_NAME = 'images';

// 判断是否为 base64 图片（需要迁移到 IndexedDB）
export function isBase64Image(url: string): boolean {
  return url.startsWith('data:image/');
}

// 判断是否为 IndexedDB 引用
export function isIdbImage(url: string): boolean {
  return url.startsWith('idb://');
}

// 生成 IndexedDB 引用
function makeIdbRef(id: string): string {
  return `idb://${id}`;
}

// 从引用中提取 id
function extractIdbId(url: string): string {
  return url.replace('idb://', '');
}

// 打开数据库
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB 不可用'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

interface StoredImage {
  id: string;
  data: string; // base64 data URL
  createdAt: string;
}

/**
 * 把 base64 图片存入 IndexedDB，返回 idb:// 引用
 * 如果不是 base64 图片，直接返回原 url
 */
export async function storeImage(url: string): Promise<string> {
  if (!isBase64Image(url)) return url;

  try {
    const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredImage = {
        id,
        data: url,
        createdAt: new Date().toISOString(),
      };
      store.add(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return makeIdbRef(id);
  } catch (err) {
    console.warn('[image-storage] 存入 IndexedDB 失败，降级用 base64:', err);
    return url; // 降级：返回原 base64
  }
}

/**
 * 把 idb:// 引用解析回 base64 data URL（用于显示/导出）
 * 如果不是 IndexedDB 引用，直接返回原 url
 */
export async function resolveImageUrl(url: string): Promise<string> {
  if (!isIdbImage(url)) return url;

  try {
    const id = extractIdbId(url);
    const db = await openDb();
    const result = await new Promise<StoredImage | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as StoredImage | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result?.data || url;
  } catch (err) {
    console.warn('[image-storage] 从 IndexedDB 读取失败:', err);
    return url;
  }
}

/**
 * 批量解析图片 URL（并行加速）
 */
export async function resolveImageUrls(urls: string[]): Promise<string[]> {
  return Promise.all(urls.map(resolveImageUrl));
}

/**
 * 删除 IndexedDB 中的图片
 */
export async function deleteImage(url: string): Promise<void> {
  if (!isIdbImage(url)) return;
  try {
    const id = extractIdbId(url);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // 删除失败不阻塞
  }
}

/**
 * 批量删除图片
 */
export async function deleteImages(urls: string[]): Promise<void> {
  await Promise.all(urls.map(deleteImage));
}

/**
 * D19+D20: 清空 IndexedDB 中的所有图片
 *
 * clearDrafts / clearAllData 调用，避免 localStorage 清空后 IndexedDB 残留孤儿图片。
 * 失败不抛错（避免阻塞数据清理流程），仅 console.error。
 */
export async function clearAllImages(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[image-storage] clearAllImages 失败:', e);
    }
  }
}

/**
 * 迁移草稿的图片到 IndexedDB
 * 在 createDraft / updateDraft 写入 localStorage 前调用
 * 返回迁移后的草稿（图片 url 改为 idb:// 引用）
 */
export async function migrateDraftImages<T extends {
  coverImage?: string;
  images?: Array<{ url: string }>;
}>(draft: T): Promise<T> {
  const coverImage = draft.coverImage;
  const images = draft.images;

  const [newCover, ...newImages] = await Promise.all([
    coverImage ? storeImage(coverImage) : Promise.resolve(coverImage),
    ...(images || []).map(async (img) => ({
      ...img,
      url: await storeImage(img.url),
    })),
  ]);

  return {
    ...draft,
    coverImage: newCover,
    images: newImages,
  };
}
