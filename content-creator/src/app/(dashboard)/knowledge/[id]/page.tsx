'use client';

import { useEffect, useCallback, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArticlePreview, slugifyHeading } from '@/components/knowledge/article-preview';
import { useKnowledgeArticle, useDeleteArticle, useKnowledgeArticles } from '@/lib/hooks/use-knowledge';
import { Edit, Trash2, ArrowLeft, FileText, ChevronRight, BookOpen } from 'lucide-react';
import { format } from 'date-fns';

export default function KnowledgeArticlePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { article, isLoading, mutate } = useKnowledgeArticle(id);
  const { remove } = useDeleteArticle();
  const { articles: allArticles } = useKnowledgeArticles();

  const [activeSection, setActiveSection] = useState<string>('');

  // C1 修复：原实现用 setTimeout 100ms 等 seedData 完成（race condition），
  // 改为 await seedData() 完成后立即 mutate，并监听 knowledge store 变化自动刷新
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { seedData } = await import('@/lib/store/seed');
      if (cancelled) return;
      await seedData();
      if (cancelled) return;
      mutate();
    })();
    // 监听 store 变化，seedData 写入完成后会派发事件，触发 mutate 重新读取
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'knowledge') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('cc:store-change', handler);
    };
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

  // 提取目录（从 markdown 中提取 ## 标题）
  const sections = useCallback(() => {
    if (!article) return [];
    const lines = article.content.split('\n');
    const result: { id: string; title: string }[] = [];
    for (const line of lines) {
      const m = line.match(/^##\s+(.+)$/);
      if (m) {
        const title = m[1].trim();
        const sectionId = slugifyHeading(title);
        result.push({ id: sectionId, title });
      }
    }
    return result;
  }, [article]);

  const tocSections = sections();

  const handleTocClick = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // 相关推荐：取同分类下的其它文章，最多 5 篇
  const related = article
    ? allArticles
        .filter((a) => a.id !== article.id && a.category === article.category)
        .slice(0, 5)
    : [];

  if (isLoading) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16"
        style={{ color: 'var(--muted-foreground)' }}
      >
        <FileText
          className="size-10 animate-pulse"
          style={{ color: 'var(--primary)', opacity: 0.4 }}
        />
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13 }}>
          加载中...
        </p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flex flex-col gap-6 max-w-6xl mx-auto">
        <div
          className="flex flex-col items-center justify-center gap-4 py-16 rounded-2xl"
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            color: 'var(--muted-foreground)',
          }}
        >
          <div
            className="flex items-center justify-center"
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-md)',
              background: 'var(--brand-50)',
              color: 'var(--primary)',
            }}
          >
            <BookOpen size={22} strokeWidth={1.75} />
          </div>
          <p
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              color: 'var(--foreground)',
              fontWeight: 500,
            }}
          >
            文章不存在或已被删除
          </p>
          <Button
            variant="outline"
            onClick={() => router.push('/knowledge')}
            className="btn-press"
          >
            <ArrowLeft className="size-4" />
            返回列表
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto animate-fade-up">
      {/* 面包屑 */}
      <nav
        className="flex items-center gap-2 min-w-0"
        aria-label="Breadcrumb"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/knowledge')}
          className="btn-press shrink-0"
        >
          <ArrowLeft className="size-3.5" />
          返回
        </Button>
        <ChevronRight
          size={14}
          strokeWidth={1.75}
          className="shrink-0"
          style={{ color: 'var(--muted-foreground)', opacity: 0.5 }}
        />
        <Link
          href="/knowledge"
          className="truncate"
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 13,
            color: 'var(--muted-foreground)',
          }}
        >
          运营宝典
        </Link>
        <ChevronRight
          size={14}
          strokeWidth={1.75}
          className="shrink-0"
          style={{ color: 'var(--muted-foreground)', opacity: 0.5 }}
        />
        <span
          className="truncate"
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 13,
            color: 'var(--foreground)',
            fontWeight: 500,
          }}
        >
          {article.title}
        </span>
      </nav>

      <div className="flex gap-8">
        {/* 左侧：目录 TOC（桌面端） */}
        {tocSections.length > 0 && (
          <aside
            className="hidden lg:block shrink-0"
            style={{ width: 200 }}
          >
            <div
              className="sticky top-4 rounded-2xl p-5"
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
              }}
            >
              <p
                className="mb-4 eyebrow"
                style={{ fontFamily: 'var(--font-sans)', fontWeight: 600 }}
              >
                目录
              </p>
              <ul className="flex flex-col gap-1">
                {tocSections.map((section, idx) => {
                  const isActive = activeSection === section.id;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        onClick={() => handleTocClick(section.id)}
                        className="w-full text-left flex items-start gap-2 px-2 py-1.5 rounded-lg cursor-pointer btn-press"
                        style={{
                          background: isActive ? 'var(--brand-50)' : 'transparent',
                          border: 'none',
                        }}
                      >
                        <span
                          className="shrink-0 mt-0.5 tabular-nums"
                          style={{
                            fontFamily: 'var(--font-sans)',
                            fontSize: 12,
                            fontWeight: 600,
                            color: isActive
                              ? 'var(--primary)'
                              : 'var(--muted-foreground)',
                          }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="truncate"
                          style={{
                            fontFamily: 'var(--font-sans)',
                            fontSize: 13,
                            color: isActive
                              ? 'var(--primary)'
                              : 'var(--muted-foreground)',
                            fontWeight: isActive ? 500 : 400,
                          }}
                        >
                          {section.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        )}

        {/* 中间：文章主体 */}
        <div className="flex-1 min-w-0">
          <article
            className="rounded-2xl p-6 sm:p-8 lg:p-10"
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
            }}
          >
            {/* 标题 */}
            <h1
              className="font-display mb-4"
              style={{
                fontSize: 'clamp(24px, 3vw, 32px)',
                fontWeight: 500,
                color: 'var(--foreground)',
                lineHeight: 1.3,
                textWrap: 'balance',
              }}
            >
              {article.title}
            </h1>

            {/* 元信息 */}
            <div
              className="flex items-center gap-3 mb-8 pb-6 flex-wrap"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <Badge variant="brand">{article.category}</Badge>
              {article.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              <span
                className="ml-auto shrink-0"
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: 12,
                  color: 'var(--muted-foreground)',
                }}
              >
                最后更新：{format(new Date(article.updatedAt), 'yyyy-MM-dd HH:mm')}
              </span>
            </div>

            {/* 正文 */}
            <div
              className="max-w-[720px] mx-auto font-serif"
              style={{
                fontSize: 16,
                lineHeight: 1.8,
                color: 'var(--card-foreground)',
              }}
            >
              <ArticlePreview content={article.content} />
            </div>
          </article>
        </div>

        {/* 右侧：操作按钮 + 相关推荐 */}
        <aside
          className="hidden lg:block shrink-0"
          style={{ width: 240 }}
        >
          <div className="sticky top-4 flex flex-col gap-4">
            {/* 操作按钮 */}
            <div className="flex flex-col gap-2">
              <Button variant="default" onClick={handleEdit} className="btn-press">
                <Edit className="size-4" />
                编辑
              </Button>
              <Button
                variant="outline"
                onClick={handleDelete}
                className="btn-press"
              >
                <Trash2 className="size-4" />
                删除
              </Button>
            </div>

            {/* 相关推荐 */}
            {related.length > 0 && (
              <div
                className="rounded-2xl p-5"
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                }}
              >
                <p
                  className="mb-4 eyebrow flex items-center gap-1.5"
                  style={{ fontFamily: 'var(--font-sans)', fontWeight: 600 }}
                >
                  <BookOpen size={13} strokeWidth={1.75} />
                  相关推荐
                </p>
                <ul className="flex flex-col gap-3">
                  {related.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/knowledge/${r.id}`}
                        className="block w-full text-left rounded-lg p-2 cursor-pointer btn-press group"
                        style={{ background: 'transparent' }}
                      >
                        <span
                          className="block mb-1 line-clamp-2"
                          style={{
                            fontFamily: 'var(--font-sans)',
                            fontSize: 13,
                            fontWeight: 500,
                            color: 'var(--foreground)',
                            lineHeight: 1.4,
                          }}
                        >
                          {r.title}
                        </span>
                        <span
                          className="inline-flex items-center gap-1"
                          style={{
                            fontFamily: 'var(--font-sans)',
                            fontSize: 11,
                            color: 'var(--muted-foreground)',
                          }}
                        >
                          <ChevronRight
                            size={11}
                            strokeWidth={1.75}
                            className="shrink-0"
                          />
                          {r.category}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* 移动端：操作按钮 + 相关推荐 */}
      <div className="lg:hidden flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="default" size="sm" onClick={handleEdit} className="btn-press">
            <Edit className="size-3.5" />
            编辑
          </Button>
          <Button variant="outline" size="sm" onClick={handleDelete} className="btn-press">
            <Trash2 className="size-3.5" />
            删除
          </Button>
        </div>
        {related.length > 0 && (
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
            }}
          >
            <p
              className="mb-3 eyebrow"
              style={{ fontFamily: 'var(--font-sans)', fontWeight: 600 }}
            >
              相关推荐
            </p>
            <ul className="flex flex-col gap-2">
              {related.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/knowledge/${r.id}`}
                    className="block w-full text-left rounded-lg p-2 cursor-pointer btn-press"
                    style={{ background: 'transparent' }}
                  >
                    <span
                      className="block mb-0.5 line-clamp-2"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: 13,
                        fontWeight: 500,
                        color: 'var(--foreground)',
                        lineHeight: 1.4,
                      }}
                    >
                      {r.title}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: 11,
                        color: 'var(--muted-foreground)',
                      }}
                    >
                      {r.category}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
