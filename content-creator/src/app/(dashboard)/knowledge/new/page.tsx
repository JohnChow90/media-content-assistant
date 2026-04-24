'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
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
import { useCreateArticle, useCategories } from '@/lib/hooks/use-knowledge';
import { seedData } from '@/lib/store/seed';
import { ArrowLeft, Save } from 'lucide-react';

export default function NewKnowledgeArticlePage() {
  const router = useRouter();
  const { create } = useCreateArticle();
  const { categories, mutate: mutateCategories } = useCategories();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [content, setContent] = useState('');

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

    create({
      title: title.trim(),
      category,
      tags,
      content,
    });

    router.push('/knowledge');
  }, [title, category, tags, content, create, router]);

  const handleCancel = useCallback(() => {
    if (title || content) {
      if (!window.confirm('确定要放弃编辑吗？未保存的内容将丢失。')) {
        return;
      }
    }
    router.push('/knowledge');
  }, [title, content, router]);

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
          保存文章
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
