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
        'flex flex-col min-h-[110px] p-1.5 row-hover',
        !isCurrentMonth && 'opacity-30'
      )}
    >
      {/* 日期数字 */}
      <div className="flex justify-end">
        <span
          className="inline-flex items-center justify-center"
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 12,
            fontWeight: isTodayDate ? 600 : 400,
            color: isTodayDate
              ? 'var(--primary)'
              : 'var(--foreground)',
            minWidth: 20,
            height: 20,
            borderRadius: '50%',
            background: isTodayDate ? 'var(--brand-50)' : 'transparent',
            paddingRight: 4,
          }}
        >
          {dayNumber}
        </span>
      </div>

      {/* 排期列表 */}
      <div className="flex flex-1 flex-col gap-1 mt-1 overflow-hidden">
        {schedules.slice(0, 3).map((schedule) => (
          <ScheduleItem
            key={schedule.id}
            schedule={schedule}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
        {schedules.length > 3 && (
          <span
            className="px-1.5"
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 10,
              color: 'var(--muted-foreground)',
            }}
          >
            +{schedules.length - 3}
          </span>
        )}
      </div>

      {/* 空白点击区 */}
      <button
        className="flex-1 min-h-[12px] cursor-pointer rounded transition-colors"
        onClick={() => onCreate(date)}
        aria-label={`在 ${date.toLocaleDateString('zh-CN')} 创建排期`}
      />
    </div>
  );
}
