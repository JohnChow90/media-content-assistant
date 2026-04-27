'use client';

import { useMemo } from 'react';
import {
  startOfWeek,
  addDays,
  eachDayOfInterval,
  format,
  isToday,
  isSameDay,
} from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarCell } from './calendar-cell';
import type { Schedule } from '@/lib/types';

const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '日'];
const TOTAL_DAYS = 35; // 7 columns x 5 rows

interface ScheduleCalendarProps {
  schedules: Schedule[];
  currentDate: Date;
  onEdit: (schedule: Schedule) => void;
  onCreate: (date: Date) => void;
  onDelete?: (schedule: Schedule) => void;
}

export function ScheduleCalendar({
  schedules,
  currentDate,
  onEdit,
  onCreate,
  onDelete,
}: ScheduleCalendarProps) {
  const { days, schedulesByDate, label } = useMemo(() => {
    // Start from the Monday of the week containing currentDate
    const calendarStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const calendarEnd = addDays(calendarStart, TOTAL_DAYS - 1);
    const allDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    // Build date label for the header
    const startLabel = format(calendarStart, 'M月d日');
    const endLabel = format(calendarEnd, 'M月d日');
    const viewLabel = `${startLabel} - ${endLabel}`;

    // Group schedules by date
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

    return { days: allDays, schedulesByDate: map, label: viewLabel };
  }, [currentDate, schedules]);

  return (
    <div className="rounded-2xl border border-black/[0.06] overflow-hidden">
      {/* 星期头部 */}
      <div className="grid grid-cols-7 border-b border-black/[0.06] bg-muted/20">
        {DAY_NAMES.map((name, index) => (
          <div
            key={name}
            className={cn(
              'flex items-center justify-center py-2.5 text-xs font-medium tracking-wide',
              (index === 5 || index === 6) ? 'text-muted-foreground/50' : 'text-muted-foreground'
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
          const isCurrentMonth = true; // All days are in the visible range

          return (
            <CalendarCell
              key={day.toISOString()}
              date={day}
              schedules={daySchedules}
              isToday={isToday(day)}
              isCurrentMonth={isCurrentMonth}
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
