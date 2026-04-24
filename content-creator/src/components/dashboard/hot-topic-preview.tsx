'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useHotTopics } from '@/lib/hooks/use-hot-topics';
import { getPlatformByCode } from '@/lib/constants/platforms';
import { Card, CardContent, CardHeader, CardTitle, CardAction } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp } from 'lucide-react';

function formatHeat(heat: number): string {
  if (heat >= 10000) {
    return `${(heat / 10000).toFixed(1)}万`;
  }
  return heat.toLocaleString('zh-CN');
}

export function HotTopicPreview() {
  const { topics, isLoading } = useHotTopics();

  const topTopics = useMemo(() => {
    return [...topics]
      .sort((a, b) => b.heat - a.heat)
      .slice(0, 5);
  }, [topics]);

  const rankColors = [
    'bg-red-500 text-white',
    'bg-orange-500 text-white',
    'bg-yellow-500 text-white',
    'bg-gray-200 text-gray-600',
    'bg-gray-200 text-gray-600',
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-orange-500" />
          热门话题
        </CardTitle>
        <CardAction>
          <Link
            href="/dashboard/hot-topics"
            className="text-sm text-primary hover:underline"
          >
            查看全部
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-6 w-6 rounded bg-muted" />
                <div className="flex-1 h-4 bg-muted rounded" />
                <div className="h-4 w-16 bg-muted rounded" />
              </div>
            ))}
          </div>
        ) : topTopics.length === 0 ? (
          <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">
            暂无热门话题
          </div>
        ) : (
          <div className="space-y-3">
            {topTopics.map((topic, index) => {
              const platform = getPlatformByCode(topic.platform);
              return (
                <div
                  key={topic.id}
                  className="flex items-center gap-3 py-1"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      rankColors[index] || rankColors[4]
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="flex-1 text-sm truncate" title={topic.title}>
                    {topic.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {platform && (
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5 py-0"
                        style={{
                          backgroundColor: `${platform.color}15`,
                          color: platform.color,
                          borderColor: `${platform.color}30`,
                        }}
                      >
                        {platform.name.replace('微信公众号', '微信').replace('今日头条', '头条')}
                      </Badge>
                    )}
                    <span className="text-xs text-orange-500 font-medium">
                      {formatHeat(topic.heat)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
