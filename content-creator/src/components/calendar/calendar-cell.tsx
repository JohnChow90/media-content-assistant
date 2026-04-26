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
        'flex flex-col border-b border-r border-black/[0.03] last:border-r-0 min-h-[100px] p-1',
        !isCurrentMonth && 'opacity-30'
      )}
    >
      {/* 日期数字 */}
      <div className="flex items-center justify-center py-1">
        <span
          className={cn(
            'text-xs font-medium',
            !isCurrentMonth && 'text-muted-foreground/30',
            isCurrentMonth && !isTodayDate && 'text-foreground/70',
            isTodayDate && 'text-foreground font-semibold'
          )}
        >
          {dayNumber}
        </span>
        {isTodayDate && (
          <span className="ml-0.5 w-1 h-1 rounded-full bg-foreground" />
        )}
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
          <span className="text-[10px] text-muted-foreground px-1.5">
            +{schedules.length - 3} 更多
          </span>
        )}
      </div>

      {/* 点击空白区域创建排期 */}
      <button
        className="flex-1 min-h-[16px] cursor-pointer hover:bg-black/[0.02] rounded transition-colors"
        onClick={() => onCreate(date)}
        aria-label={`在 ${date.toLocaleDateString('zh-CN')} 创建排期`}
      />
    </div>
  );
}
