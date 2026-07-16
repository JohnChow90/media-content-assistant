'use client';

import { useMemo } from 'react';
import { useAnalytics } from '@/lib/hooks/use-analytics';
import { useMounted } from '@/lib/hooks/use-mounted';
import { PLATFORMS } from '@/lib/constants/platforms';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { format, subDays } from 'date-fns';

export function TrendChart() {
  const { analytics, isLoading } = useAnalytics();
  const mounted = useMounted();

  const chartData = useMemo(() => {
    if (!mounted || analytics.length === 0) return [];

    const today = new Date();
    const dates: string[] = [];
    for (let i = 29; i >= 0; i--) {
      dates.push(format(subDays(today, i), 'yyyy-MM-dd'));
    }

    const dataMap: Record<string, Record<string, number>> = {};
    for (const date of dates) {
      dataMap[date] = {};
      for (const platform of PLATFORMS) {
        dataMap[date][platform.code] = 0;
      }
    }

    for (const record of analytics) {
      if (dataMap[record.date]) {
        dataMap[record.date][record.platform] =
          (dataMap[record.date][record.platform] || 0) + record.views;
      }
    }

    return dates.map((date) => ({
      date: format(new Date(date), 'MM/dd'),
      ...dataMap[date],
    }));
  }, [analytics, mounted]);

  if (isLoading) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>阅读趋势</CardTitle>
          <CardDescription>近30天各平台阅读量变化</CardDescription>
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
        <CardTitle>阅读趋势</CardTitle>
        <CardDescription>近30天各平台阅读量变化</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="" className="stroke-border/50" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11 }}
              className="text-muted-foreground"
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              className="text-muted-foreground"
              axisLine={false}
              tickLine={false}
              tickFormatter={(value: number) =>
                value >= 10000 ? `${(value / 10000).toFixed(1)}万` : value.toString()
              }
            />
            <Tooltip
              formatter={(value, name) => {
                const platform = PLATFORMS.find((p) => p.code === name);
                return [Number(value ?? 0).toLocaleString('zh-CN'), platform?.name || name];
              }}
              labelStyle={{ color: 'var(--foreground)', fontWeight: 600 }}
              contentStyle={{
                border: '1px solid var(--border)',
                borderRadius: '12px',
                boxShadow: 'var(--shadow-card)',
                background: 'var(--popover)',
              }}
            />
            <Legend
              iconType="circle"
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value: string) => {
                const platform = PLATFORMS.find((p) => p.code === value);
                return platform?.name || value;
              }}
            />
            {PLATFORMS.map((platform) => (
              <Line
                key={platform.code}
                type="monotone"
                dataKey={platform.code}
                stroke={platform.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
