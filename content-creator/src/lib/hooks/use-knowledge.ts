'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import type { KnowledgeArticle } from '@/lib/types';
import {
  getArticles,
  getArticle,
  addArticle as storeAddArticle,
  updateArticle as storeUpdateArticle,
  deleteArticle as storeDeleteArticle,
  getCategories,
} from '@/lib/store/knowledge';
import { useMounted } from './use-mounted';

interface KnowledgeFilters {
  category?: string;
}

interface UseKnowledgeArticlesReturn {
  articles: KnowledgeArticle[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取知识文章列表，支持按分类筛选。
 */
export function useKnowledgeArticles(filters?: KnowledgeFilters): UseKnowledgeArticlesReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'knowledge') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  // B6 修复：解构 filters 为原始类型依赖
  const category = filters?.category;

  const articles = useMemo(() => {
    void version;
    if (!mounted) return [];
    return getArticles(category ? { category } : undefined);
  }, [category, version, mounted]);

  return { articles, isLoading: !mounted, mutate };
}

interface UseKnowledgeArticleReturn {
  article: KnowledgeArticle | undefined;
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 根据 ID 获取单篇知识文章。
 */
export function useKnowledgeArticle(id: string | null): UseKnowledgeArticleReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'knowledge') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  const article = useMemo(() => {
    void version;
    if (!mounted || !id) return undefined;
    return getArticle(id);
  }, [id, version, mounted]);

  return { article, isLoading: !mounted, mutate };
}

type CreateArticleData = Omit<KnowledgeArticle, 'id' | 'createdAt' | 'updatedAt'>;

interface UseCreateArticleReturn {
  create: (data: CreateArticleData) => KnowledgeArticle;
}

/**
 * 创建知识文章，返回创建函数。
 */
export function useCreateArticle(): UseCreateArticleReturn {
  const create = useCallback((data: CreateArticleData): KnowledgeArticle => {
    return storeAddArticle(data);
  }, []);

  return { create };
}

type UpdateArticleData = Partial<Omit<KnowledgeArticle, 'id' | 'createdAt'>>;

interface UseUpdateArticleReturn {
  update: (id: string, data: UpdateArticleData) => KnowledgeArticle | undefined;
}

/**
 * 更新知识文章，返回更新函数。
 */
export function useUpdateArticle(): UseUpdateArticleReturn {
  const update = useCallback((id: string, data: UpdateArticleData): KnowledgeArticle | undefined => {
    return storeUpdateArticle(id, data);
  }, []);

  return { update };
}

interface UseDeleteArticleReturn {
  remove: (id: string) => boolean;
}

/**
 * 删除知识文章，返回删除函数。
 */
export function useDeleteArticle(): UseDeleteArticleReturn {
  const remove = useCallback((id: string): boolean => {
    return storeDeleteArticle(id);
  }, []);

  return { remove };
}

interface UseCategoriesReturn {
  categories: string[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取所有知识文章分类。
 */
export function useCategories(): UseCategoriesReturn {
  const [version, setVersion] = useState(0);
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'knowledge') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  const categories = useMemo(() => {
    void version;
    if (!mounted) return [];
    return getCategories();
  }, [version, mounted]);

  return { categories, isLoading: !mounted, mutate };
}
