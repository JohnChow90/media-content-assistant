'use client';

import { useState } from 'react';
import { Clock, Edit, Trash2 } from 'lucide-react';
import { getPlatformByCode } from '@/lib/constants/platforms';
import type { Schedule } from '@/lib/types';

interface ScheduleItemProps {
  schedule: Schedule;
  onEdit: (schedule: Schedule) => void;
  onDelete?: (schedule: Schedule) => void;
}

export function ScheduleItem({ schedule, onEdit, onDelete }: ScheduleItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const platform = getPlatformByCode(schedule.platform);

  const platformColor = platform?.color ?? '#6b7280';

  return (
    <div
      className="group relative flex items-center gap-1.5 rounded-md px-2 py-1 text-xs cursor-pointer transition-colors"
      style={{
        backgroundColor: `${platformColor}15`,
        borderLeft: `3px solid ${platformColor}`,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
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

      {/* 悬停时显示操作按钮 */}
      {isHovered && (
        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          <button
            className="inline-flex size-5 items-center justify-center rounded hover:bg-foreground/10"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(schedule);
            }}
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
            >
              <Trash2 className="size-3 text-muted-foreground hover:text-destructive" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
