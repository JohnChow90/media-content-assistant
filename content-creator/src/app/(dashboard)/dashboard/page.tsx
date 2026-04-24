'use client';

import { useEffect } from 'react';
import { seedData } from '@/lib/store/seed';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { TrendChart } from '@/components/dashboard/trend-chart';
import { PlatformComparison } from '@/components/dashboard/platform-comparison';
import { RecentArticles } from '@/components/dashboard/recent-articles';
import { HotTopicPreview } from '@/components/dashboard/hot-topic-preview';

export default function DashboardPage() {
  useEffect(() => {
    seedData();
  }, []);

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">仪表盘</h1>
        <p className="text-muted-foreground">多平台内容运营数据总览</p>
      </div>

      {/* 统计卡片 - 4列 */}
      <StatsCards />

      {/* 阅读趋势 (2/3) + 热门话题 (1/3) */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendChart />
        </div>
        <div className="lg:col-span-1">
          <HotTopicPreview />
        </div>
      </div>

      {/* 平台对比 (1/2) + 最近发布 (1/2) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <PlatformComparison />
        <RecentArticles />
      </div>
    </div>
  );
}
