'use client';

import { Clock, Edit, Trash2 } from 'lucide-react';
import { getPlatformByCode } from '@/lib/constants/platforms';
import type { Schedule } from '@/lib/types';

interface ScheduleItemProps {
  schedule: Schedule;
  onEdit: (schedule: Schedule) => void;
  onDelete?: (schedule: Schedule) => void;
}

export function ScheduleItem({ schedule, onEdit, onDelete }: ScheduleItemProps) {
  const platform = getPlatformByCode(schedule.platform);
  const platformColor = platform?.color ?? '#6b7280';

  return (
    <div
      className="group relative flex items-center gap-1.5 rounded-md px-2 py-1 text-xs cursor-pointer transition-colors"
      style={{
        backgroundColor: `${platformColor}12`,
        borderLeft: `3px solid ${platformColor}`,
      }}
      onClick={() => onEdit(schedule)}
    >
      <Clock
        className="size-3 shrink-0"
        style={{ color: platformColor }}
      />
      <span className="truncate font-medium" style={{ color: platformColor }}>
        {schedule.time}
      </span>
      <span className="truncate text-foreground/80">{schedule.title}</span>

      {/* 操作按钮 */}
      <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 sm:opacity-100">
        <button
          className="inline-flex size-5 items-center justify-center rounded hover:bg-foreground/10"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(schedule);
          }}
          aria-label="编辑排期"
        >
          <Edit className="size-3 text-muted-foreground" />
        </button>
        {onDelete && (
          <button
            className="inline-flex size-5 items-center justify-center rounded hover:bg-destructive/10"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(schedule);
            }}
            aria-label="删除排期"
          >
            <Trash2 className="size-3 text-muted-foreground hover:text-destructive" />
          </button>
        )}
      </div>
    </div>
  );
}
