'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, BookOpen } from 'lucide-react';
import { CategoryTree } from '@/components/knowledge/category-tree';
import { ArticleList } from '@/components/knowledge/article-list';
import { useKnowledgeArticles, useCategories } from '@/lib/hooks/use-knowledge';
import { seedData } from '@/lib/store/seed';

export default function KnowledgePage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { articles, isLoading, mutate } = useKnowledgeArticles(
    selectedCategory ? { category: selectedCategory } : undefined
  );
  const { categories, mutate: mutateCategories } = useCategories();

  // 初始化种子数据
  useEffect(() => {
    seedData();
  }, []);

  // 种子数据写入后刷新列表
  useEffect(() => {
    const timer = setTimeout(() => {
      mutate();
      mutateCategories();
    }, 100);
    return () => clearTimeout(timer);
  }, [mutate, mutateCategories]);

  const handleCategorySelect = useCallback((category: string | null) => {
    setSelectedCategory(category);
    setSearchQuery('');
  }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* 页面头部 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">运营宝典</h1>
          <p className="text-sm text-muted-foreground">内容运营知识库</p>
        </div>
        <Button onClick={() => router.push('/knowledge/new')}>
          <Plus className="size-4" />
          新建文章
        </Button>
      </div>

      {/* 主体内容：左侧分类 + 右侧文章列表 */}
      <div className="flex flex-col gap-6 md:flex-row">
        {/* 左侧分类树 */}
        <aside className="w-full shrink-0 md:w-56">
          <div className="sticky top-24 rounded-xl border bg-card p-4">
            <CategoryTree
              categories={categories}
              selected={selectedCategory}
              onSelect={handleCategorySelect}
            />
          </div>
        </aside>

        {/* 右侧文章列表 */}
        <div className="flex flex-1 flex-col gap-4">
          {/* 搜索栏 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索文章..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* 文章列表 */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
              <BookOpen className="size-10 animate-pulse" />
              <p className="text-sm">加载中...</p>
            </div>
          ) : (
            <ArticleList articles={articles} searchQuery={searchQuery} />
          )}
        </div>
      </div>
    </div>
  );
}
