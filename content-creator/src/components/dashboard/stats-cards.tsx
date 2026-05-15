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

const STAT_CONFIGS = [
  {
    label: '总阅读量',
    icon: Eye,
    gradient: 'from-primary/12 via-primary/6 to-transparent',
    iconBg: 'bg-primary/12 text-primary',
  },
  {
    label: '新增粉丝',
    icon: Users,
    gradient: 'from-chart-2/12 via-chart-2/6 to-transparent',
    iconBg: 'bg-chart-2/12 text-chart-2',
  },
  {
    label: '发布文章',
    icon: TrendingUp,
    gradient: 'from-chart-4/12 via-chart-4/6 to-transparent',
    iconBg: 'bg-chart-4/12 text-chart-4',
  },
  {
    label: '互动总量',
    icon: MessageCircle,
    gradient: 'from-chart-3/12 via-chart-3/6 to-transparent',
    iconBg: 'bg-chart-3/12 text-chart-3',
  },
];

export function StatsCards() {
  const { summary, isLoading } = useAnalyticsSummary();
  const mounted = useMounted();

  const publishedCount = useMemo(() => {
    if (!mounted) return 0;
    const topics = getTopics();
    return topics.filter((t) => t.status === TopicStatus.Published).length;
  }, [mounted]);

  const totalInteractions = summary.totalLikes + summary.totalComments + summary.totalShares;

  const stats = [
    {
      ...STAT_CONFIGS[0],
      value: formatNumber(summary.totalViews),
      change: 12.5,
    },
    {
      ...STAT_CONFIGS[1],
      value: formatNumber(summary.totalFollowers),
      change: 8.3,
    },
    {
      ...STAT_CONFIGS[2],
      value: formatNumber(publishedCount),
      change: 5.2,
    },
    {
      ...STAT_CONFIGS[3],
      value: formatNumber(totalInteractions),
      change: 15.7,
    },
  ];

  if (isLoading) {
    return (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border bg-card p-6 animate-pulse shadow-card">
            <div className="h-4 w-20 bg-muted rounded" />
            <div className="mt-3 h-8 w-32 bg-muted rounded" />
            <div className="mt-2 h-3 w-24 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        const isPositive = stat.change >= 0;
        return (
          <div
            key={stat.label}
            className={`animate-in-up stagger-${index + 1} rounded-2xl border border-border/60 bg-gradient-to-br ${stat.gradient} p-6 shadow-card transition-all duration-300 hover:scale-[1.02] hover:shadow-card-lg cursor-default`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>
              <div className={`rounded-lg p-2 ${stat.iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight">{stat.value}</p>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ${isPositive ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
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
