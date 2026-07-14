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
  { label: '总阅读量', icon: Eye },
  { label: '新增粉丝', icon: Users },
  { label: '发布文章', icon: TrendingUp },
  { label: '互动总量', icon: MessageCircle },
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
    { ...STAT_CONFIGS[0], value: formatNumber(summary.totalViews), change: 12.5 },
    { ...STAT_CONFIGS[1], value: formatNumber(summary.totalFollowers), change: 8.3 },
    { ...STAT_CONFIGS[2], value: formatNumber(publishedCount), change: 5.2 },
    { ...STAT_CONFIGS[3], value: formatNumber(totalInteractions), change: 15.7 },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/60 bg-card p-5 animate-pulse">
            <div className="h-3 w-16 bg-muted rounded" />
            <div className="mt-4 h-9 w-28 bg-muted rounded" />
            <div className="mt-3 h-3 w-20 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        const isPositive = stat.change >= 0;
        return (
          <div
            key={stat.label}
            className={`animate-in-up stagger-${index + 1} rounded-xl border border-border/60 bg-card p-5 transition-colors duration-200 hover:border-border`}
          >
            <div className="flex items-center justify-between">
              <span className="eyebrow">{stat.label}</span>
              <div className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-primary">
                <Icon className="size-4" strokeWidth={1.75} />
              </div>
            </div>
            <p
              className="mt-3 font-display text-foreground"
              style={{ fontSize: 'clamp(28px, 3vw, 36px)', fontWeight: 400, lineHeight: 1.1 }}
            >
              {stat.value}
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-xs">
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ${
                  isPositive
                    ? 'bg-[var(--success-50)] text-success'
                    : 'bg-[var(--error-50)] text-destructive'
                }`}
              >
                {isPositive ? '+' : ''}
                {stat.change}%
              </span>
              <span className="text-muted-foreground">较上周</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
