'use client';

import { useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArticlePreview } from '@/components/knowledge/article-preview';
import { useKnowledgeArticle, useDeleteArticle } from '@/lib/hooks/use-knowledge';
import { Edit, Trash2, ArrowLeft, FileText } from 'lucide-react';
import { format } from 'date-fns';

export default function KnowledgeArticlePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { article, isLoading, mutate } = useKnowledgeArticle(id);
  const { remove } = useDeleteArticle();

  // 初始化种子数据
  useEffect(() => {
    import('@/lib/store/seed').then(({ seedData }) => seedData());
  }, []);

  // 种子数据写入后刷新
  useEffect(() => {
    const timer = setTimeout(() => {
      mutate();
    }, 100);
    return () => clearTimeout(timer);
  }, [mutate]);

  const handleDelete = useCallback(() => {
    if (!article) return;
    if (window.confirm(`确定要删除文章「${article.title}」吗？此操作不可撤销。`)) {
      remove(article.id);
      router.push('/knowledge');
    }
  }, [article, remove, router]);

  const handleEdit = useCallback(() => {
    router.push(`/knowledge/${id}/edit`);
  }, [router, id]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <FileText className="size-10 animate-pulse" />
        <p className="text-sm">加载中...</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-muted-foreground">
        <FileText className="size-10" />
        <p className="text-sm">文章不存在或已被删除</p>
        <Button variant="outline" onClick={() => router.push('/knowledge')}>
          <ArrowLeft className="size-4" />
          返回列表
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* 顶部操作栏 */}
      <div className="mb-6 flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.push('/knowledge')}>
          <ArrowLeft className="size-4" />
          返回列表
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleEdit}>
            <Edit className="size-4" />
            编辑
          </Button>
          <Button variant="destructive" onClick={handleDelete}>
            <Trash2 className="size-4" />
            删除
          </Button>
        </div>
      </div>

      {/* 文章头部信息 */}
      <article className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{article.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{article.category}</Badge>
            {article.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            最后更新：{format(new Date(article.updatedAt), 'yyyy-MM-dd HH:mm')}
          </p>
        </div>

        {/* 分隔线 */}
        <hr className="border-border" />

        {/* 文章内容 */}
        <ArticlePreview content={article.content} />
      </article>
    </div>
  );
}
