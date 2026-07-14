'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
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
    <div className="flex flex-col gap-6 animate-fade-up">
      <PageHeader title="运营宝典" description="内容运营知识库">
        <Button onClick={() => router.push('/knowledge/new')} className="btn-press">
          <Plus className="size-4" />
          新建文档
        </Button>
      </PageHeader>

      <div className="flex gap-6">
        {/* 左侧：分类树 */}
        <aside
          className="hidden md:block shrink-0"
          style={{ width: 220 }}
        >
          <div
            className="rounded-2xl p-4 sticky top-4"
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
            }}
          >
            <CategoryTree
              categories={categories}
              selected={selectedCategory}
              onSelect={handleCategorySelect}
            />
          </div>
        </aside>

        {/* 右侧：搜索 + 文章列表 */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* 搜索框 */}
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 size-4 shrink-0"
              style={{ color: 'var(--muted-foreground)' }}
            />
            <Input
              placeholder="搜索文章标题或摘要..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              style={{
                background: 'var(--card)',
                borderColor: 'var(--border)',
              }}
            />
          </div>

          {/* 结果统计 */}
          <div
            className="flex items-center justify-between"
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 12,
              color: 'var(--muted-foreground)',
            }}
          >
            <span>
              共 {articles.length} 篇文章
              {selectedCategory && (
                <span
                  className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg"
                  style={{
                    background: 'var(--brand-50)',
                    color: 'var(--primary)',
                    fontWeight: 500,
                  }}
                >
                  {selectedCategory}
                </span>
              )}
            </span>
          </div>

          {isLoading ? (
            <div
              className="flex flex-col items-center justify-center gap-3 py-16"
              style={{ color: 'var(--muted-foreground)' }}
            >
              <BookOpen
                className="size-10 animate-pulse"
                style={{ color: 'var(--primary)', opacity: 0.4 }}
              />
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13 }}>
                加载中...
              </p>
            </div>
          ) : (
            <ArticleList articles={articles} searchQuery={searchQuery} />
          )}
        </div>
      </div>
    </div>
  );
}
