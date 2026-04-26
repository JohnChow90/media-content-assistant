'use client';

import { useMemo } from 'react';
import { getTopics } from '@/lib/store/topics';
import { TopicStatus, TOPIC_STATUS_LABELS } from '@/lib/constants/status';
import { getPlatformByCode } from '@/lib/constants/platforms';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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

export function RecentArticles() {
  const mounted = useMounted();

  const articles = useMemo(() => {
    if (!mounted) return [];
    const topics = getTopics();
    return topics
      .filter((t) => t.status === TopicStatus.Published)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 5);
  }, [mounted]);

  if (!mounted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>最近发布</CardTitle>
          <CardDescription>已发布的文章列表</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="h-4 w-40 bg-muted rounded" />
                <div className="h-4 w-16 bg-muted rounded" />
                <div className="h-4 w-24 bg-muted rounded" />
                <div className="h-4 w-12 bg-muted rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>最近发布</CardTitle>
        <CardDescription>已发布的文章列表</CardDescription>
      </CardHeader>
      <CardContent>
        {articles.length === 0 ? (
          <div className="flex items-center justify-center h-[180px] text-muted-foreground text-sm">
            暂无已发布文章
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>标题</TableHead>
                <TableHead>平台</TableHead>
                <TableHead>发布时间</TableHead>
                <TableHead>状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {articles.map((article) => {
                const platform = getPlatformByCode(article.platform);
                return (
                  <TableRow key={article.id}>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {article.title}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5 py-0"
                        style={{
                          backgroundColor: platform
                            ? `${platform.color}15`
                            : undefined,
                          color: platform?.color,
                          borderColor: platform
                            ? `${platform.color}30`
                            : undefined,
                        }}
                      >
                        {platform?.name || article.platform}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(article.updatedAt), 'yyyy-MM-dd HH:mm')}
                    </TableCell>
                    <TableCell>
                      <Badge variant="default" className="bg-green-100 text-green-700 border-green-200">
                        {TOPIC_STATUS_LABELS[article.status]}
                      </Badge>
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
