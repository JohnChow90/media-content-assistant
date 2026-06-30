import type { KnowledgeArticle } from '@/lib/types';
import { emitStoreChange } from './store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

// ─── Constants ───────────────────────────────────────────────────────────────

const KNOWLEDGE_KEY = 'cc_knowledge';

// ─── Public API ──────────────────────────────────────────────────────────────

/** 获取所有文章，支持按分类筛选 */
export function getArticles(filters?: { category?: string }): KnowledgeArticle[] {
  const articles = getFromStorage<KnowledgeArticle[]>(KNOWLEDGE_KEY, []);
  if (!filters?.category) return articles;
  return articles.filter((a) => a.category === filters.category);
}

/** 根据 ID 获取单篇文章 */
export function getArticle(id: string): KnowledgeArticle | undefined {
  const articles = getFromStorage<KnowledgeArticle[]>(KNOWLEDGE_KEY, []);
  return articles.find((a) => a.id === id);
}

/** 新增文章 */
export function addArticle(data: Omit<KnowledgeArticle, 'id' | 'createdAt' | 'updatedAt'>): KnowledgeArticle {
  const articles = getFromStorage<KnowledgeArticle[]>(KNOWLEDGE_KEY, []);
  const now = new Date().toISOString();
  const article: KnowledgeArticle = {
    ...data,
    id: `knowledge_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  };
  articles.unshift(article);
  setToStorage(KNOWLEDGE_KEY, articles);
  emitStoreChange('knowledge');
  return article;
}

/** 更新文章 */
export function updateArticle(
  id: string,
  data: Partial<Omit<KnowledgeArticle, 'id' | 'createdAt'>>,
): KnowledgeArticle | undefined {
  const articles = getFromStorage<KnowledgeArticle[]>(KNOWLEDGE_KEY, []);
  const index = articles.findIndex((a) => a.id === id);
  if (index === -1) return undefined;

  articles[index] = {
    ...articles[index],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  setToStorage(KNOWLEDGE_KEY, articles);
  emitStoreChange('knowledge');
  return articles[index];
}

/** 删除文章 */
export function deleteArticle(id: string): boolean {
  const articles = getFromStorage<KnowledgeArticle[]>(KNOWLEDGE_KEY, []);
  const filtered = articles.filter((a) => a.id !== id);
  if (filtered.length === articles.length) return false;
  setToStorage(KNOWLEDGE_KEY, filtered);
  emitStoreChange('knowledge');
  return true;
}

/** 获取所有不重复的分类列表 */
export function getCategories(): string[] {
  const DEFAULT_CATEGORIES = ['运营技巧', '平台规则', '创作指南', '案例分析', '行业动态'];
  const articles = getFromStorage<KnowledgeArticle[]>(KNOWLEDGE_KEY, []);
  const categories = new Set([...DEFAULT_CATEGORIES, ...articles.map((a) => a.category)]);
  return Array.from(categories).sort();
}

/** 清空所有文章 */
export function clearArticles(): void {
  setToStorage(KNOWLEDGE_KEY, []);
  emitStoreChange('knowledge');
}
