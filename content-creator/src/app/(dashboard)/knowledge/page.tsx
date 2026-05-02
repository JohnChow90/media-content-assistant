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

  useEffect(() => {
    seedData();
  }, []);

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
    <div className="flex flex-col gap-6 animate-in-fade">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">运营宝典</h1>
          <p className="mt-1 text-sm text-muted-foreground">内容运营知识库</p>
        </div>
        <Button onClick={() => router.push('/knowledge/new')}>
          <Plus className="size-4" />
          新建文章
        </Button>
      </div>

      <div className="flex flex-col gap-6 md:flex-row">
        <aside className="w-full shrink-0 md:w-56">
          <div className="sticky top-24 rounded-xl border border-border/60 bg-card p-4 shadow-card">
            <CategoryTree
              categories={categories}
              selected={selectedCategory}
              onSelect={handleCategorySelect}
            />
          </div>
        </aside>

        <div className="flex flex-1 flex-col gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索文章..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-muted/30 border-transparent focus-visible:border-border focus-visible:bg-background transition-colors"
            />
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
              <BookOpen className="size-10 animate-pulse text-primary/40" />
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
