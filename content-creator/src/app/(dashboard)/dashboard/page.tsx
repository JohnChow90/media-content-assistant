'use client';

import { useState, useMemo } from 'react';
import { seedData } from '@/lib/store/seed';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { TrendChart } from '@/components/dashboard/trend-chart';
import { PlatformComparison } from '@/components/dashboard/platform-comparison';
import { RecentArticles } from '@/components/dashboard/recent-articles';
import { HotTopicPreview } from '@/components/dashboard/hot-topic-preview';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 9) return '早上好';
  if (hour < 12) return '上午好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export default function DashboardPage() {
  const [dataKey] = useState(() => {
    if (typeof window !== 'undefined') {
      seedData();
    }
    return 1;
  });

  const greeting = useMemo(() => getGreeting(), []);

  return (
    <div className="space-y-8 animate-in-fade">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">
          {greeting} 👋
        </h1>
        <p className="text-sm text-muted-foreground">
          多平台内容运营数据总览
        </p>
      </div>

      {/* Stats Cards */}
      <StatsCards key={`stats-${dataKey}`} />

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendChart key={`trend-${dataKey}`} />
        </div>
        <div className="lg:col-span-1">
          <HotTopicPreview key={`topics-${dataKey}`} />
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <PlatformComparison key={`comparison-${dataKey}`} />
        <RecentArticles key={`articles-${dataKey}`} />
      </div>
    </div>
  );
}
