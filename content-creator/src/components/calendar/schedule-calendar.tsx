'use client';

import { useMemo } from 'react';
import {
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
} from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarCell } from './calendar-cell';
import type { Schedule } from '@/lib/types';

const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

interface ScheduleCalendarProps {
  schedules: Schedule[];
  weekStart: Date;
  onEdit: (schedule: Schedule) => void;
  onCreate: (date: Date) => void;
  onDelete?: (schedule: Schedule) => void;
}

export function ScheduleCalendar({
  schedules,
  weekStart,
  onEdit,
  onCreate,
  onDelete,
}: ScheduleCalendarProps) {
  const weekEnd = useMemo(() => endOfWeek(weekStart, { weekStartsOn: 1 }), [weekStart]);

  const days = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart, weekEnd]
  );

  // 按日期分组排期
  const schedulesByDate = useMemo(() => {
    const map = new Map<string, Schedule[]>();
    for (const schedule of schedules) {
      const dateStr = schedule.date;
      const existing = map.get(dateStr) ?? [];
      existing.push(schedule);
      map.set(dateStr, existing);
    }
    // 每天内按时间排序
    for (const items of map.values()) {
      items.sort((a, b) => a.time.localeCompare(b.time));
    }
    return map;
  }, [schedules]);

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      {/* 星期头部 */}
      <div className="grid grid-cols-7 bg-muted/50 border-b border-border">
        {days.map((day, index) => {
          const today = isToday(day);
          return (
            <div
              key={day.toISOString()}
              className={cn(
                'flex flex-col items-center py-2 text-sm',
                today && 'bg-primary/5'
              )}
            >
              <span
                className={cn(
                  'text-xs font-medium',
                  (index === 5 || index === 6) && 'text-muted-foreground'
                )}
              >
                {DAY_NAMES[index]}
              </span>
              <span
                className={cn(
                  'text-lg font-semibold',
                  today && 'text-primary'
                )}
              >
                {format(day, 'd')}
              </span>
              <span className="text-xs text-muted-foreground">
                {format(day, 'M/d')}
              </span>
            </div>
          );
        })}
      </div>

      {/* 日历主体 */}
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const daySchedules = schedulesByDate.get(dateStr) ?? [];

          return (
            <CalendarCell
              key={day.toISOString()}
              date={day}
              schedules={daySchedules}
              isToday={isToday(day)}
              onEdit={onEdit}
              onCreate={onCreate}
              onDelete={onDelete}
            />
          );
        })}
      </div>
    </div>
  );
}
