'use client';

import { useMemo } from 'react';
import { getAnalyticsSummary } from '@/lib/store/analytics';
import { PLATFORMS } from '@/lib/constants/platforms';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export function PlatformComparison() {
  const chartData = useMemo(() => {
    return PLATFORMS.map((platform) => {
      const summary = getAnalyticsSummary(platform.code);
      return {
        name: platform.name,
        阅读量: summary.totalViews,
        点赞数: summary.totalLikes,
        评论数: summary.totalComments,
        分享数: summary.totalShares,
      };
    });
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>平台对比</CardTitle>
        <CardDescription>各平台核心指标对比</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 12 }}
              className="text-muted-foreground"
            />
            <YAxis
              tick={{ fontSize: 12 }}
              className="text-muted-foreground"
              tickFormatter={(value: number) =>
                value >= 10000 ? `${(value / 10000).toFixed(0)}万` : value.toString()
              }
            />
            <Tooltip
              formatter={(value) => Number(value ?? 0).toLocaleString('zh-CN')}
              labelStyle={{ color: '#374151' }}
            />
            <Legend />
            <Bar dataKey="阅读量" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="点赞数" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            <Bar dataKey="评论数" fill="#10B981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="分享数" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
