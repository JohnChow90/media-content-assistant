'use client';

import { useState } from 'react';
import { seedData } from '@/lib/store/seed';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { TrendChart } from '@/components/dashboard/trend-chart';
import { PlatformComparison } from '@/components/dashboard/platform-comparison';
import { RecentArticles } from '@/components/dashboard/recent-articles';
import { HotTopicPreview } from '@/components/dashboard/hot-topic-preview';

export default function DashboardPage() {
  const [dataKey] = useState(() => {
    if (typeof window !== 'undefined') {
      seedData();
    }
    return 1;
  });

  return (
    <div className="space-y-8 animate-in-fade">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">仪表盘</h1>
        <p className="mt-1 text-sm text-muted-foreground">多平台内容运营数据总览</p>
      </div>

      <StatsCards key={`stats-${dataKey}`} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendChart key={`trend-${dataKey}`} />
        </div>
        <div className="lg:col-span-1">
          <HotTopicPreview key={`topics-${dataKey}`} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <PlatformComparison key={`comparison-${dataKey}`} />
        <RecentArticles key={`articles-${dataKey}`} />
      </div>
    </div>
  );
}
