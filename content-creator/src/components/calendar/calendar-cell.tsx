'use client';

import { cn } from '@/lib/utils';
import { ScheduleItem } from './schedule-item';
import type { Schedule } from '@/lib/types';

interface CalendarCellProps {
  date: Date;
  schedules: Schedule[];
  isToday: boolean;
  isCurrentMonth: boolean;
  onEdit: (schedule: Schedule) => void;
  onCreate: (date: Date) => void;
  onDelete?: (schedule: Schedule) => void;
}

export function CalendarCell({
  date,
  schedules,
  isToday: isTodayDate,
  isCurrentMonth,
  onEdit,
  onCreate,
  onDelete,
}: CalendarCellProps) {
  const dayNumber = date.getDate();

  return (
    <div
      className={cn(
        'flex flex-col border-b border-r border-black/[0.04] last:border-r-0 min-h-[120px] p-1',
        !isCurrentMonth && 'opacity-30'
      )}
    >
      {/* 日期数字 */}
      <div className="flex items-center justify-center py-0.5">
        <span
          className={cn(
            'inline-flex size-6 items-center justify-center rounded-full text-xs',
            !isCurrentMonth && 'text-muted-foreground/30',
            isCurrentMonth && !isTodayDate && 'text-foreground/60',
            isTodayDate && 'bg-foreground text-background font-semibold'
          )}
        >
          {dayNumber}
        </span>
      </div>

      {/* 排期列表 */}
      <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
        {schedules.slice(0, 3).map((schedule) => (
          <ScheduleItem
            key={schedule.id}
            schedule={schedule}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
        {schedules.length > 3 && (
          <span className="text-[10px] text-muted-foreground/70 px-1.5 py-0.5 font-medium">
            +{schedules.length - 3} 更多
          </span>
        )}
      </div>

      {/* 空白点击区 */}
      <button
        className="flex-1 min-h-[12px] cursor-pointer hover:bg-black/[0.02] rounded transition-colors"
        onClick={() => onCreate(date)}
        aria-label={`在 ${date.toLocaleDateString('zh-CN')} 创建排期`}
      />
    </div>
  );
}
