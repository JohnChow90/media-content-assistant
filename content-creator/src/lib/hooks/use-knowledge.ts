'use client';

import { useState, useMemo, useCallback } from 'react';
import type { KnowledgeArticle } from '@/lib/types';
import {
  getArticles,
  getArticle,
  addArticle as storeAddArticle,
  updateArticle as storeUpdateArticle,
  deleteArticle as storeDeleteArticle,
  getCategories,
} from '@/lib/store/knowledge';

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

  const articles = useMemo(() => {
    void version;
    if (typeof window === 'undefined') return [];
    return getArticles(filters);
  }, [filters, version]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { articles, isLoading: false, mutate };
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

  const article = useMemo(() => {
    void version;
    if (typeof window === 'undefined' || !id) return undefined;
    return getArticle(id);
  }, [id, version]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { article, isLoading: false, mutate };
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
    if (typeof window === 'undefined') {
      throw new Error('Cannot create article on the server side');
    }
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
    if (typeof window === 'undefined') {
      throw new Error('Cannot update article on the server side');
    }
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
    if (typeof window === 'undefined') {
      throw new Error('Cannot delete article on the server side');
    }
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

  const categories = useMemo(() => {
    void version;
    if (typeof window === 'undefined') return [];
    return getCategories();
  }, [version]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { categories, isLoading: false, mutate };
}
