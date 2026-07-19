'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  subDays,
  addDays,
  format,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { ScheduleCalendar } from '@/components/calendar/schedule-calendar';
import { ScheduleForm, type ScheduleFormData } from '@/components/calendar/schedule-form';
import { PlatformFilter } from '@/components/calendar/platform-filter';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import {
  useSchedules,
  useCreateSchedule,
  useUpdateSchedule,
  useDeleteSchedule,
} from '@/lib/hooks/use-schedules';
import { seedData } from '@/lib/store/seed';
import type { Schedule } from '@/lib/types';

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [defaultDate, setDefaultDate] = useState<string | undefined>(undefined);
  const [platformFilter, setPlatformFilter] = useState<string | null>(null);
  const [deletingSchedule, setDeletingSchedule] = useState<Schedule | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { schedules, mutate } = useSchedules(
    platformFilter ? { platform: platformFilter } : undefined
  );
  const { create } = useCreateSchedule();
  const { update } = useUpdateSchedule();
  const { remove } = useDeleteSchedule();

  useEffect(() => {
    seedData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      mutate();
    }, 100);
    return () => clearTimeout(timer);
  }, [mutate]);

  const handlePrevWeek = useCallback(() => {
    setCurrentDate((prev) => subDays(prev, 7));
  }, []);

  const handleNextWeek = useCallback(() => {
    setCurrentDate((prev) => addDays(prev, 7));
  }, []);

  const handleToday = useCallback(() => {
    setCurrentDate(new Date());
  }, []);

  const handleCreate = useCallback(
    (data: ScheduleFormData) => {
      create({
        title: data.title,
        platform: data.platform,
        date: data.date,
        time: data.time,
        status: 'draft',
        notes: data.notes,
        topicId: '',
      });
      mutate();
    },
    [create, mutate]
  );

  const handleEdit = useCallback(
    (data: ScheduleFormData) => {
      if (!editingSchedule) return;
      update(editingSchedule.id, {
        title: data.title,
        platform: data.platform,
        date: data.date,
        time: data.time,
        notes: data.notes,
      });
      setEditingSchedule(null);
      setShowEditDialog(false);
      mutate();
    },
    [editingSchedule, update, mutate]
  );

  const handleEditClick = useCallback((schedule: Schedule) => {
    setEditingSchedule(schedule);
    setShowEditDialog(true);
  }, []);

  const handleDeleteClick = useCallback((schedule: Schedule) => {
    setDeletingSchedule(schedule);
    setShowDeleteConfirm(true);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (!deletingSchedule) return;
    remove(deletingSchedule.id);
    setDeletingSchedule(null);
    mutate();
  }, [deletingSchedule, remove, mutate]);

  const handleDayCreate = useCallback((date: Date) => {
    setDefaultDate(format(date, 'yyyy-MM-dd'));
    setShowCreateDialog(true);
  }, []);

  const handleOpenCreateDialog = useCallback(() => {
    setDefaultDate(undefined);
    setShowCreateDialog(true);
  }, []);

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      <PageHeader title="排期日历" description="管理内容发布排期">
        <Button onClick={handleOpenCreateDialog} className="btn-press">
          <Plus className="size-4" />
          新建排期
        </Button>
      </PageHeader>

      <PlatformFilter selected={platformFilter} onChange={setPlatformFilter} />

      {/* 月份导航：圆角胶囊容器 */}
      <div
        className="flex items-center gap-1 p-1 rounded-2xl w-fit"
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
        }}
      >
        <button
          type="button"
          onClick={handlePrevWeek}
          className="p-2 rounded-lg cursor-pointer btn-press shrink-0"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--muted-foreground)',
          }}
          aria-label="上一周"
        >
          <ChevronLeft size={20} strokeWidth={1.75} />
        </button>
        <span
          className="px-3 shrink-0 font-display"
          style={{
            fontSize: 20,
            fontWeight: 500,
            color: 'var(--foreground)',
          }}
        >
          {format(currentDate, 'yyyy年MM月')}
        </span>
        <button
          type="button"
          onClick={handleNextWeek}
          className="p-2 rounded-lg cursor-pointer btn-press shrink-0"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--muted-foreground)',
          }}
          aria-label="下一周"
        >
          <ChevronRight size={20} strokeWidth={1.75} />
        </button>
        <Button variant="ghost" size="sm" onClick={handleToday} className="btn-press">
          今天
        </Button>
      </div>

      <ScheduleCalendar
        schedules={schedules}
        currentDate={currentDate}
        onEdit={handleEditClick}
        onCreate={handleDayCreate}
        onDelete={handleDeleteClick}
      />

      <ScheduleForm
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        defaultDate={defaultDate}
        onSubmit={handleCreate}
      />

      <ScheduleForm
        open={showEditDialog}
        onOpenChange={(open) => {
          setShowEditDialog(open);
          if (!open) setEditingSchedule(null);
        }}
        schedule={editingSchedule}
        onSubmit={handleEdit}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="删除排期"
        description={`确定要删除排期「${deletingSchedule?.title || ''}」吗？此操作不可撤销。`}
        onConfirm={handleDeleteConfirm}
        variant="destructive"
      />
    </div>
  );
}
