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

const BAR_COLORS = [
  'var(--brand-500)',
  'var(--chart-1)',
  'var(--warning)',
  'var(--success)',
];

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
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>平台对比</CardTitle>
          <CardDescription>各平台核心指标对比</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] animate-pulse bg-muted/50 rounded-xl" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle>平台对比</CardTitle>
        <CardDescription>各平台核心指标对比</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="" className="stroke-border/50" />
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
              labelStyle={{ color: 'var(--foreground)', fontWeight: 600 }}
              contentStyle={{
                border: '1px solid var(--border)',
                borderRadius: '12px',
                boxShadow: 'var(--shadow-card)',
                background: 'var(--popover)',
              }}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            {['阅读量', '点赞数', '评论数', '分享数'].map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                fill={BAR_COLORS[i]}
                radius={[4, 4, 0, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
