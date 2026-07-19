'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import type { Schedule } from '@/lib/types';
import {
  getSchedules,
  createSchedule as storeCreateSchedule,
  updateSchedule as storeUpdateSchedule,
  deleteSchedule as storeDeleteSchedule,
} from '@/lib/store/schedules';
import { useMounted } from './use-mounted';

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
  const mounted = useMounted();

  const mutate = useCallback(() => {
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'schedules') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => window.removeEventListener('cc:store-change', handler);
  }, [mutate]);

  // B6 修复：解构 filters 为原始类型依赖
  const date = filters?.date;
  const platform = filters?.platform;

  const schedules = useMemo(() => {
    void version;
    if (!mounted) return [];

    let result = getSchedules();

    if (date) {
      result = result.filter((s) => s.date === date);
    }

    if (platform) {
      result = result.filter((s) => s.platform === platform);
    }

    result.sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return a.time.localeCompare(b.time);
    });

    return result;
  }, [date, platform, version, mounted]);

  return { schedules, isLoading: !mounted, mutate };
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
    return storeDeleteSchedule(id);
  }, []);

  return { remove };
}
