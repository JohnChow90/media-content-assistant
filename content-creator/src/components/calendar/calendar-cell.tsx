'use client';

import { cn } from '@/lib/utils';
import { ScheduleItem } from './schedule-item';
import type { Schedule } from '@/lib/types';

interface CalendarCellProps {
  date: Date;
  schedules: Schedule[];
  isToday: boolean;
  onEdit: (schedule: Schedule) => void;
  onCreate: (date: Date) => void;
  onDelete?: (schedule: Schedule) => void;
}

export function CalendarCell({
  date,
  schedules,
  isToday: isTodayDate,
  onEdit,
  onCreate,
  onDelete,
}: CalendarCellProps) {
  const dayNumber = date.getDate();

  return (
    <div
      className={cn(
        'flex flex-col border-r border-border last:border-r-0 min-h-[120px]',
        isTodayDate && 'bg-primary/5'
      )}
    >
      {/* 日期数字 */}
      <div className="flex items-center justify-center py-1.5">
        <span
          className={cn(
            'inline-flex size-7 items-center justify-center rounded-full text-sm font-medium',
            isTodayDate && 'bg-primary text-primary-foreground'
          )}
        >
          {dayNumber}
        </span>
      </div>

      {/* 排期列表 */}
      <div className="flex flex-1 flex-col gap-1 px-1.5 pb-1.5">
        {schedules.map((schedule) => (
          <ScheduleItem
            key={schedule.id}
            schedule={schedule}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>

      {/* 点击空白区域创建排期 */}
      <button
        className="flex-1 min-h-[24px] cursor-pointer hover:bg-muted/50 rounded transition-colors"
        onClick={() => onCreate(date)}
        aria-label={`在 ${date.toLocaleDateString('zh-CN')} 创建排期`}
      />
    </div>
  );
}
