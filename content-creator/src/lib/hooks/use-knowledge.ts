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

  const articles = useMemo(() => {
    void version;
    if (!mounted) return [];
    return getArticles(filters);
  }, [filters, version, mounted]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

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

  const article = useMemo(() => {
    void version;
    if (!mounted || !id) return undefined;
    return getArticle(id);
  }, [id, version, mounted]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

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

  const categories = useMemo(() => {
    void version;
    if (!mounted) return [];
    return getCategories();
  }, [version, mounted]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { categories, isLoading: !mounted, mutate };
}
