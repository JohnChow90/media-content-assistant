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
  // 使用 token 替代硬编码颜色；平台色降级到 primary
  const platformColor = platform?.color ?? 'var(--primary)';
  const platformName = platform?.name ?? schedule.platform;

  return (
    <div
      className="group relative rounded-md px-1.5 py-1 text-[11px] cursor-pointer transition-colors"
      style={{
        backgroundColor: `color-mix(in srgb, ${platformColor} 10%, transparent)`,
        borderLeft: `2.5px solid ${platformColor}`,
      }}
      onClick={() => onEdit(schedule)}
    >
      {/* 第一行：平台名 + 时间 */}
      <div className="flex items-center gap-1 min-w-0">
        <Clock
          className="size-2.5 shrink-0"
          style={{ color: platformColor }}
        />
        <span
          className="truncate font-medium"
          style={{
            fontFamily: 'var(--font-sans)',
            color: platformColor,
          }}
        >
          {platformName}
        </span>
        {schedule.time && (
          <>
            <span
              className="shrink-0"
              style={{ color: 'var(--muted-foreground)', opacity: 0.5 }}
            >
              ·
            </span>
            <span
              className="truncate"
              style={{ color: platformColor }}
            >
              {schedule.time}
            </span>
          </>
        )}
      </div>

      {/* 第二行：标题 */}
      {schedule.title && (
        <div
          className="mt-0.5 truncate leading-tight"
          style={{
            fontFamily: 'var(--font-sans)',
            color: 'var(--foreground)',
            opacity: 0.75,
          }}
        >
          {schedule.title}
        </div>
      )}

      {/* 操作按钮 */}
      <div className="absolute right-0.5 top-0.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          className="inline-flex size-4 items-center justify-center rounded"
          style={{ background: 'transparent' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--muted)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
          }}
          onClick={(e) => { e.stopPropagation(); onEdit(schedule); }}
          aria-label="编辑排期"
        >
          <Edit
            className="size-2.5"
            style={{ color: 'var(--muted-foreground)' }}
          />
        </button>
        {onDelete && (
          <button
            className="inline-flex size-4 items-center justify-center rounded"
            style={{ background: 'transparent' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--error-50)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
            onClick={(e) => { e.stopPropagation(); onDelete(schedule); }}
            aria-label="删除排期"
          >
            <Trash2
              className="size-2.5"
              style={{ color: 'var(--muted-foreground)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--destructive)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--muted-foreground)';
              }}
            />
          </button>
        )}
      </div>
    </div>
  );
}
