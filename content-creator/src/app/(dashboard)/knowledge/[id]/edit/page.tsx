'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TagInput } from '@/components/shared/tag-input';
import { ArticleEditor } from '@/components/knowledge/article-editor';
import { useKnowledgeArticle, useUpdateArticle, useCategories } from '@/lib/hooks/use-knowledge';
import { seedData } from '@/lib/store/seed';
import { ArrowLeft, Save, FileText } from 'lucide-react';

export default function EditKnowledgeArticlePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { article, isLoading } = useKnowledgeArticle(id);
  const { update } = useUpdateArticle();
  const { categories, mutate: mutateCategories } = useCategories();

  // 文章加载后填充表单
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [content, setContent] = useState('');
  const filledArticleIdRef = useRef<string | null>(null);

  // 初始化种子数据
  useEffect(() => {
    seedData();
  }, []);

  // 种子数据写入后刷新分类列表
  useEffect(() => {
    const timer = setTimeout(() => {
      mutateCategories();
    }, 100);
    return () => clearTimeout(timer);
  }, [mutateCategories]);

  // 文章加载后填充表单（使用 setTimeout 回调避免同步 setState）
  useEffect(() => {
    if (article && filledArticleIdRef.current !== article.id) {
      filledArticleIdRef.current = article.id;
      // 使用 queueMicrotask 延迟 setState，避免同步 effect 中的级联渲染
      queueMicrotask(() => {
        setTitle(article.title);
        setCategory(article.category);
        setTags(article.tags);
        setContent(article.content);
      });
    }
  }, [article]);

  const handleSave = useCallback(() => {
    if (!title.trim()) {
      alert('请输入文章标题');
      return;
    }
    if (!category) {
      alert('请选择文章分类');
      return;
    }
    if (!content.trim()) {
      alert('请输入文章内容');
      return;
    }

    update(id, {
      title: title.trim(),
      category,
      tags,
      content,
    });

    router.push(`/knowledge/${id}`);
  }, [id, title, category, tags, content, update, router]);

  const handleCancel = useCallback(() => {
    router.push(`/knowledge/${id}`);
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
        <Button variant="ghost" onClick={handleCancel}>
          <ArrowLeft className="size-4" />
          取消
        </Button>
        <Button onClick={handleSave}>
          <Save className="size-4" />
          保存修改
        </Button>
      </div>

      {/* 编辑表单 */}
      <div className="flex flex-col gap-6">
        {/* 标题 */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">文章标题</label>
          <Input
            placeholder="请输入文章标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* 分类 + 标签 */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">分类</label>
            <Select value={category} onValueChange={(v) => setCategory(v ?? '')}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="选择分类" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">标签</label>
            <TagInput tags={tags} onChange={setTags} />
          </div>
        </div>

        {/* 内容编辑器 */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">文章内容</label>
          <ArticleEditor content={content} onChange={setContent} />
        </div>
      </div>
    </div>
  );
}
