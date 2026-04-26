'use client';

import { useMemo } from 'react';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
  isSameMonth,
} from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarCell } from './calendar-cell';
import type { Schedule } from '@/lib/types';

const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '日'];

interface ScheduleCalendarProps {
  schedules: Schedule[];
  currentMonth: Date;
  onEdit: (schedule: Schedule) => void;
  onCreate: (date: Date) => void;
  onDelete?: (schedule: Schedule) => void;
}

export function ScheduleCalendar({
  schedules,
  currentMonth,
  onEdit,
  onCreate,
  onDelete,
}: ScheduleCalendarProps) {
  const { days, schedulesByDate } = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const allDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    // 如果天数不足 35，补齐到 35 天（5行）
    // 如果超过 35 但不足 42，补齐到 42 天（6行）
    const targetDays = allDays.length <= 35 ? 35 : 42;
    while (allDays.length < targetDays) {
      const lastDay = allDays[allDays.length - 1];
      const nextDay = new Date(lastDay);
      nextDay.setDate(nextDay.getDate() + 1);
      allDays.push(nextDay);
    }

    // 按日期分组排期
    const map = new Map<string, Schedule[]>();
    for (const schedule of schedules) {
      const dateStr = schedule.date;
      const existing = map.get(dateStr) ?? [];
      existing.push(schedule);
      map.set(dateStr, existing);
    }
    for (const items of map.values()) {
      items.sort((a, b) => a.time.localeCompare(b.time));
    }

    return { days: allDays, schedulesByDate: map };
  }, [currentMonth, schedules]);

  return (
    <div className="rounded-2xl border border-black/[0.06] overflow-hidden">
      {/* 星期头部 */}
      <div className="grid grid-cols-7 border-b border-black/[0.06]">
        {DAY_NAMES.map((name, index) => (
          <div
            key={name}
            className={cn(
              'flex items-center justify-center py-3 text-xs font-medium',
              (index === 5 || index === 6) ? 'text-muted-foreground/60' : 'text-muted-foreground'
            )}
          >
            {name}
          </div>
        ))}
      </div>

      {/* 日历主体 */}
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const daySchedules = schedulesByDate.get(dateStr) ?? [];
          const isCurrentMonthDay = isSameMonth(day, currentMonth);

          return (
            <CalendarCell
              key={day.toISOString()}
              date={day}
              schedules={daySchedules}
              isToday={isToday(day)}
              isCurrentMonth={isCurrentMonthDay}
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
