'use client';

import { useState, useMemo, useCallback } from 'react';
import type { Schedule } from '@/lib/types';
import {
  getSchedules,
  createSchedule as storeCreateSchedule,
  updateSchedule as storeUpdateSchedule,
  deleteSchedule as storeDeleteSchedule,
} from '@/lib/store/schedules';

interface SchedulesFilters {
  date?: string;
  platform?: string;
}

interface UseSchedulesReturn {
  schedules: Schedule[];
  isLoading: boolean;
  mutate: () => void;
}

/**
 * 获取排期列表，支持按日期和平台筛选。
 */
export function useSchedules(filters?: SchedulesFilters): UseSchedulesReturn {
  const [version, setVersion] = useState(0);

  const schedules = useMemo(() => {
    void version;
    if (typeof window === 'undefined') return [];

    let result = getSchedules();

    if (filters?.date) {
      result = result.filter((s) => s.date === filters.date);
    }

    if (filters?.platform) {
      result = result.filter((s) => s.platform === filters.platform);
    }

    result.sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return a.time.localeCompare(b.time);
    });

    return result;
  }, [filters, version]);

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  return { schedules, isLoading: false, mutate };
}

type CreateScheduleData = Omit<Schedule, 'id'>;

interface UseCreateScheduleReturn {
  create: (data: CreateScheduleData) => Schedule;
}

/**
 * 创建排期，返回创建函数。
 */
export function useCreateSchedule(): UseCreateScheduleReturn {
  const create = useCallback((data: CreateScheduleData): Schedule => {
    if (typeof window === 'undefined') {
      throw new Error('Cannot create schedule on the server side');
    }
    return storeCreateSchedule(data);
  }, []);

  return { create };
}

type UpdateScheduleData = Partial<Omit<Schedule, 'id'>>;

interface UseUpdateScheduleReturn {
  update: (id: string, data: UpdateScheduleData) => Schedule | undefined;
}

/**
 * 更新排期，返回更新函数。
 */
export function useUpdateSchedule(): UseUpdateScheduleReturn {
  const update = useCallback((id: string, data: UpdateScheduleData): Schedule | undefined => {
    if (typeof window === 'undefined') {
      throw new Error('Cannot update schedule on the server side');
    }
    return storeUpdateSchedule(id, data);
  }, []);

  return { update };
}

interface UseDeleteScheduleReturn {
  remove: (id: string) => Schedule[];
}

/**
 * 删除排期，返回删除函数。
 */
export function useDeleteSchedule(): UseDeleteScheduleReturn {
  const remove = useCallback((id: string): Schedule[] => {
    if (typeof window === 'undefined') {
      throw new Error('Cannot delete schedule on the server side');
    }
    return storeDeleteSchedule(id);
  }, []);

  return { remove };
}
