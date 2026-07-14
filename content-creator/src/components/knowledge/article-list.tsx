'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { FileText, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import type { KnowledgeArticle } from '@/lib/types';

interface ArticleListProps {
  articles: KnowledgeArticle[];
  searchQuery?: string;
}

export function ArticleList({ articles, searchQuery }: ArticleListProps) {
  const filtered = searchQuery
    ? articles.filter(
        (a) =>
          a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : articles;

  if (filtered.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16 rounded-2xl"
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
          <FileText size={22} strokeWidth={1.75} />
        </div>
        <p
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 14,
            color: 'var(--foreground)',
            fontWeight: 500,
          }}
        >
          {searchQuery ? '没有找到匹配的文章' : '暂无文章'}
        </p>
        <p style={{ fontFamily: 'var(--font-serif)', fontSize: 13 }}>
          {searchQuery ? '换个关键词试试' : '点击「新建文档」开始创建'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {filtered.map((article) => (
        <Link
          key={article.id}
          href={`/knowledge/${article.id}`}
          className="group block w-full text-left rounded-xl p-5 cursor-pointer btn-press"
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
          }}
        >
          {/* 元信息行 */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge variant="brand">{article.category}</Badge>
            <span
              className="shrink-0 whitespace-nowrap"
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: 12,
                color: 'var(--muted-foreground)',
              }}
            >
              {format(new Date(article.updatedAt), 'yyyy-MM-dd')}
            </span>
            <div className="ml-auto flex items-center gap-1 flex-wrap">
              {article.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="outline" className="text-[10px]">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          {/* 标题 */}
          <h3
            className="truncate mb-2"
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 16,
              fontWeight: 600,
              color: 'var(--foreground)',
            }}
          >
            {article.title}
          </h3>

          {/* 摘要 */}
          <p
            className="line-clamp-2"
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 14,
              color: 'var(--muted-foreground)',
              lineHeight: 1.6,
            }}
          >
            {(article.content || '').replace(/[#*`>\-\[\]()!|]/g, '').slice(0, 140)}
          </p>

          {/* 阅读全文提示 */}
          <div
            className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 12,
              color: 'var(--primary)',
              fontWeight: 500,
            }}
          >
            阅读全文
            <ChevronRight size={13} strokeWidth={1.75} />
          </div>
        </Link>
      ))}
    </div>
  );
}
