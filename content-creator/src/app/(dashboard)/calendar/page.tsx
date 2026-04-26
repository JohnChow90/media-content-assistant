'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  startOfMonth,
  addMonths,
  subMonths,
  format,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  const [currentMonth, setCurrentMonth] = useState<Date>(() =>
    startOfMonth(new Date())
  );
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

  // 初始化种子数据
  useEffect(() => {
    seedData();
  }, []);

  // 种子数据写入后刷新列表
  useEffect(() => {
    const timer = setTimeout(() => {
      mutate();
    }, 100);
    return () => clearTimeout(timer);
  }, [mutate]);

  const handlePrevMonth = useCallback(() => {
    setCurrentMonth((prev) => subMonths(prev, 1));
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentMonth((prev) => addMonths(prev, 1));
  }, []);

  const handleToday = useCallback(() => {
    setCurrentMonth(startOfMonth(new Date()));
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

  const monthLabel = format(currentMonth, 'yyyy年M月', { locale: zhCN });

  return (
    <div className="flex flex-col gap-6">
      {/* 页面头部 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">排期日历</h1>
          <p className="text-sm text-muted-foreground">管理内容发布排期</p>
        </div>
        <Button onClick={handleOpenCreateDialog}>
          <Plus className="size-4" />
          新建排期
        </Button>
      </div>

      {/* 平台筛选 */}
      <PlatformFilter selected={platformFilter} onChange={setPlatformFilter} />

      {/* 月导航 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={handlePrevMonth} aria-label="上一月">
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={handleNextMonth} aria-label="下一月">
            <ChevronRight className="size-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleToday}>
            今天
          </Button>
        </div>
        <span className="text-sm font-medium text-foreground">{monthLabel}</span>
      </div>

      {/* 日历 */}
      <ScheduleCalendar
        schedules={schedules}
        currentMonth={currentMonth}
        onEdit={handleEditClick}
        onCreate={handleDayCreate}
        onDelete={handleDeleteClick}
      />

      {/* 新建排期对话框 */}
      <ScheduleForm
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        defaultDate={defaultDate}
        onSubmit={handleCreate}
      />

      {/* 编辑排期对话框 */}
      <ScheduleForm
        open={showEditDialog}
        onOpenChange={(open) => {
          setShowEditDialog(open);
          if (!open) setEditingSchedule(null);
        }}
        schedule={editingSchedule}
        onSubmit={handleEdit}
      />

      {/* 删除确认对话框 */}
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
