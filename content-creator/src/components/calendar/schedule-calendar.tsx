'use client';

import { useMemo } from 'react';
import {
  startOfWeek,
  addDays,
  eachDayOfInterval,
  format,
  isToday,
} from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarCell } from './calendar-cell';
import type { Schedule } from '@/lib/types';

const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '日'];
const TOTAL_DAYS = 35;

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
  const { days, schedulesByDate } = useMemo(() => {
    const calendarStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const calendarEnd = addDays(calendarStart, TOTAL_DAYS - 1);
    const allDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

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
  }, [currentDate, schedules]);

  return (
    <div className="rounded-2xl border border-border/60 overflow-hidden shadow-card">
      <div className="grid grid-cols-7 border-b border-border/60 bg-muted/20">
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

      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const daySchedules = schedulesByDate.get(dateStr) ?? [];
          const isCurrentMonth = true;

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
