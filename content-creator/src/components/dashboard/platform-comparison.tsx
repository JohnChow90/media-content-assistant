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
import { useMounted } from '@/lib/hooks/use-mounted';

export function PlatformComparison() {
  const mounted = useMounted();

  const chartData = useMemo(() => {
    if (!mounted) return [];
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
  }, [mounted]);

  if (!mounted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>平台对比</CardTitle>
          <CardDescription>各平台核心指标对比</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] animate-pulse bg-muted rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>平台对比</CardTitle>
        <CardDescription>各平台核心指标对比</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="" className="stroke-black/[0.04]" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11 }}
              className="text-muted-foreground"
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              className="text-muted-foreground"
              axisLine={false}
              tickLine={false}
              tickFormatter={(value: number) =>
                value >= 10000 ? `${(value / 10000).toFixed(0)}万` : value.toString()
              }
            />
            <Tooltip
              formatter={(value) => Number(value ?? 0).toLocaleString('zh-CN')}
              labelStyle={{ color: 'oklch(0.13 0 0)' }}
              contentStyle={{ border: '1px solid oklch(0.93 0 0)', borderRadius: '12px', boxShadow: 'none' }}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="阅读量" fill="#3B82F6" radius={[3, 3, 0, 0]} />
            <Bar dataKey="点赞数" fill="#F59E0B" radius={[3, 3, 0, 0]} />
            <Bar dataKey="评论数" fill="#10B981" radius={[3, 3, 0, 0]} />
            <Bar dataKey="分享数" fill="#8B5CF6" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
