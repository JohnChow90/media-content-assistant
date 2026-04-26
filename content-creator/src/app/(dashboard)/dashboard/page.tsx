'use client';

import { useState, useEffect } from 'react';
import { seedData } from '@/lib/store/seed';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { TrendChart } from '@/components/dashboard/trend-chart';
import { PlatformComparison } from '@/components/dashboard/platform-comparison';
import { RecentArticles } from '@/components/dashboard/recent-articles';
import { HotTopicPreview } from '@/components/dashboard/hot-topic-preview';

export default function DashboardPage() {
  // 用 key 控制：seedData 完成后递增，强制子组件重新挂载读取最新数据
  const [dataKey, setDataKey] = useState(0);

  useEffect(() => {
    seedData();
    // seedData 是同步写入 localStorage 的，立即递增 key 即可
    setDataKey((prev) => prev + 1);
  }, []);

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">仪表盘</h1>
        <p className="text-muted-foreground">多平台内容运营数据总览</p>
      </div>

      {/* 统计卡片 - 4列 */}
      <StatsCards key={`stats-${dataKey}`} />

      {/* 阅读趋势 (2/3) + 热门话题 (1/3) */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendChart key={`trend-${dataKey}`} />
        </div>
        <div className="lg:col-span-1">
          <HotTopicPreview key={`topics-${dataKey}`} />
        </div>
      </div>

      {/* 平台对比 (1/2) + 最近发布 (1/2) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <PlatformComparison key={`comparison-${dataKey}`} />
        <RecentArticles key={`articles-${dataKey}`} />
      </div>
    </div>
  );
}
