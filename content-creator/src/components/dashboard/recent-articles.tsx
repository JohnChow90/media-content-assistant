'use client';

import { useMemo } from 'react';
import { getArticleStats } from '@/lib/store/article-stats';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { format } from 'date-fns';
import { useMounted } from '@/lib/hooks/use-mounted';
import { Eye } from 'lucide-react';

function formatNumber(num: number): string {
  return num.toLocaleString('zh-CN');
}

export function RecentArticles() {
  const mounted = useMounted();

  const articles = useMemo(() => {
    if (!mounted) return [];
    // 从 cc_article_stats 读取（来源：公众号后台"内容概况"报表）
    // 按发表日期倒序，最多展示 10 篇
    return getArticleStats()
      .slice()
      .sort((a, b) => b.publishDate.localeCompare(a.publishDate))
      .slice(0, 10);
  }, [mounted]);

  if (!mounted) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>最近发布</CardTitle>
          <CardDescription>已发表文章及对应阅读量</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="h-4 w-40 bg-muted/50 rounded" />
                <div className="h-4 w-16 bg-muted/50 rounded" />
                <div className="h-4 w-24 bg-muted/50 rounded" />
                <div className="h-4 w-12 bg-muted/50 rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle>最近发布</CardTitle>
        <CardDescription>
          {articles.length > 0
            ? `近 ${articles.length} 篇文章的阅读量（来自公众号"内容概况"报表）`
            : '已发表文章及对应阅读量'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {articles.length === 0 ? (
          <div className="flex items-center justify-center h-[180px] text-muted-foreground text-sm">
            暂无文章数据，请到「设置 → 数据管理」上传公众号内容概况报表
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>标题</TableHead>
                <TableHead>发表日期</TableHead>
                <TableHead className="text-right">阅读量</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {articles.map((article, idx) => {
                const date = new Date(article.publishDate);
                return (
                  <TableRow key={`${article.title}-${idx}`}>
                    <TableCell className="font-medium max-w-[320px] truncate" title={article.title}>
                      {article.title}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums whitespace-nowrap">
                      {isValidDate(date) ? format(date, 'yyyy-MM-dd') : article.publishDate}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Eye className="size-3 text-muted-foreground" />
                        {formatNumber(article.views)}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function isValidDate(d: Date): boolean {
  return !isNaN(d.getTime());
}
