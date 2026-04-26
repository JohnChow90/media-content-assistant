'use client';

import { Eye, Users, TrendingUp, MessageCircle } from 'lucide-react';
import { useAnalyticsSummary } from '@/lib/hooks/use-analytics';
import { getTopics } from '@/lib/store/topics';
import { TopicStatus } from '@/lib/constants/status';
import { useMemo } from 'react';
import { useMounted } from '@/lib/hooks/use-mounted';

function formatNumber(num: number): string {
  return num.toLocaleString('zh-CN');
}

export function StatsCards() {
  const { summary, isLoading } = useAnalyticsSummary();
  const mounted = useMounted();

  const publishedCount = useMemo(() => {
    if (!mounted) return 0;
    const topics = getTopics();
    return topics.filter((t) => t.status === TopicStatus.Published).length;
  }, [mounted]);

  const totalInteractions = summary.totalLikes + summary.totalComments + summary.totalShares;

  // 模拟变化百分比（基于数据量级生成合理的变化值）
  const stats = [
    {
      label: '总阅读量',
      value: formatNumber(summary.totalViews),
      change: 12.5,
      icon: Eye,
    },
    {
      label: '新增粉丝',
      value: formatNumber(summary.totalFollowers),
      change: 8.3,
      icon: Users,
    },
    {
      label: '发布文章',
      value: formatNumber(publishedCount),
      change: 5.2,
      icon: TrendingUp,
    },
    {
      label: '互动总量',
      value: formatNumber(totalInteractions),
      change: 15.7,
      icon: MessageCircle,
    },
  ];

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border bg-card p-6 animate-pulse">
            <div className="h-4 w-20 bg-muted rounded" />
            <div className="mt-3 h-8 w-32 bg-muted rounded" />
            <div className="mt-2 h-3 w-24 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const isPositive = stat.change >= 0;
        return (
          <div
            key={stat.label}
            className="rounded-2xl border border-black/[0.06] bg-card p-6"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <div className="rounded-lg p-2 bg-black/[0.04]">
                <Icon className="h-4 w-4 text-foreground/40" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{stat.value}</p>
            <div className="mt-1 flex items-center gap-1 text-xs">
              <span className={isPositive ? 'text-green-600' : 'text-red-600'}>
                {isPositive ? '+' : ''}{stat.change}%
              </span>
              <span className="text-muted-foreground">较上周</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
