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
  'oklch(0.50 0.18 265)',
  'oklch(0.62 0.16 155)',
  'oklch(0.60 0.14 300)',
  'oklch(0.70 0.14 75)',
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
              labelStyle={{ color: 'oklch(0.17 0.02 260)', fontWeight: 600 }}
              contentStyle={{
                border: '1px solid oklch(0.915 0.008 265)',
                borderRadius: '12px',
                boxShadow: '0 4px 12px oklch(0.45 0.05 265 / 0.08)',
                background: 'oklch(1 0 0)',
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
