'use client';

import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText } from 'lucide-react';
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
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
        <FileText className="size-10 stroke-1" />
        <p className="text-sm">
          {searchQuery ? '没有找到匹配的文章' : '暂无文章'}
        </p>
        {!searchQuery && (
          <p className="text-xs">点击「新建文章」开始创建</p>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map((article) => (
        <Link key={article.id} href={`/knowledge/${article.id}`}>
          <Card className="h-full cursor-pointer transition-all duration-200 hover:shadow-card-hover shadow-card border-border/60">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="line-clamp-2 leading-snug">
                  {article.title}
                </CardTitle>
                <Badge variant="secondary" className="shrink-0 text-xs font-medium">
                  {article.category}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="line-clamp-3 text-sm text-muted-foreground">
                {(article.content || '').replace(/[#*`>\-\[\]()!|]/g, '').slice(0, 100)}
              </p>
            </CardContent>
            <CardFooter className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {article.tags.slice(0, 3).map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs font-medium">
                    {tag}
                  </Badge>
                ))}
                {article.tags.length > 3 && (
                  <span className="text-xs text-muted-foreground">
                    +{article.tags.length - 3}
                  </span>
                )}
              </div>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {format(new Date(article.updatedAt), 'yyyy-MM-dd')}
              </span>
            </CardFooter>
          </Card>
        </Link>
      ))}
    </div>
  );
}
