import type { Schedule } from '@/lib/types';
import { emitStoreChange } from './store-events';

const STORAGE_KEY = 'cc_schedules';

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 存储空间不足时静默失败
  }
}

/** 获取所有排期 */
export function getSchedules(): Schedule[] {
  return getFromStorage<Schedule[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取单个排期 */
export function getScheduleById(id: string): Schedule | undefined {
  const schedules = getSchedules();
  return schedules.find((s) => s.id === id);
}

/** 创建排期 */
export function createSchedule(data: Omit<Schedule, 'id'>): Schedule {
  const schedules = getSchedules();
  const newSchedule: Schedule = {
    ...data,
    id: `sched_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  };
  schedules.unshift(newSchedule);
  setToStorage(STORAGE_KEY, schedules);
  emitStoreChange('schedules');
  return newSchedule;
}

/** 更新排期 */
export function updateSchedule(
  id: string,
  updates: Partial<Omit<Schedule, 'id'>>
): Schedule | undefined {
  const schedules = getSchedules();
  const index = schedules.findIndex((s) => s.id === id);
  if (index === -1) return undefined;

  schedules[index] = { ...schedules[index], ...updates };
  setToStorage(STORAGE_KEY, schedules);
  emitStoreChange('schedules');
  return schedules[index];
}

/** 删除排期 */
export function deleteSchedule(id: string): Schedule[] {
  const schedules = getSchedules();
  const filtered = schedules.filter((s) => s.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  emitStoreChange('schedules');
  return filtered;
}

/** 清空所有排期 */
export function clearSchedules(): void {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('schedules');
}
