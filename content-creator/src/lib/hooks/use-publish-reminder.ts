'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getDrafts } from '@/lib/store/drafts';
import { getWorkflowRunById } from '@/lib/store/workflows';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';
import type { Draft } from '@/lib/types/workflow';

const NOTIFIED_KEY = 'cc_notified_drafts';

/** 已通知过的草稿 ID 集合（避免重复通知） */
function getNotifiedSet(): Set<string> {
  const arr = getFromStorage<string[]>(NOTIFIED_KEY, []);
  return new Set(arr);
}

function markNotified(draftId: string): void {
  const set = getNotifiedSet();
  set.add(draftId);
  setToStorage(NOTIFIED_KEY, Array.from(set));
}

/** 清除某个草稿的通知记录（草稿重新排期时调用） */
export function clearNotifiedDraft(draftId: string): void {
  const set = getNotifiedSet();
  set.delete(draftId);
  setToStorage(NOTIFIED_KEY, Array.from(set));
}

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

/** 待发布的提醒列表（用于 UI 展示） */
export interface PendingReminder {
  draftId: string;
  title: string;
  scheduledAt: Date;
  overdue: boolean;
}

/**
 * 把日期 + 时间字符串组合成 Date
 * scheduleDate: 'YYYY-MM-DD'
 * scheduleTime: 'HH:MM'
 */
function parseScheduleTime(date: string, time: string): Date | null {
  if (!date || !time) return null;
  // 用本地时区构造，避免 UTC 偏移问题
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  if (!y || !m || !d || isNaN(hh) || isNaN(mm)) return null;
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

/**
 * 到点提醒 Hook
 *
 * 工作流完成后的草稿（status === 'scheduled'）会在排期时间到时
 * 通过浏览器 Notification 提醒用户手动发布。
 *
 * 使用方式：在草稿箱页面挂载时调用此 hook。
 * 页面必须保持打开状态才会触发通知。
 */
export function usePublishReminder() {
  const router = useRouter();
  const [permission, setPermission] = useState<NotificationPermissionState>('default');
  const [pendingReminders, setPendingReminders] = useState<PendingReminder[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // C24: 跟踪所有 notification 自动关闭的 setTimeout，组件卸载时统一清理
  const notificationTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // 初始化权限状态（用 useSyncExternalStore 避免 hydration 不匹配，这里仅同步外部权限状态）
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      queueMicrotask(() => setPermission('unsupported'));
      return;
    }
    queueMicrotask(() =>
      setPermission(Notification.permission as NotificationPermissionState),
    );
  }, []);

  /** 请求通知权限 */
  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported' as NotificationPermissionState;
    }
    try {
      const result = await Notification.requestPermission();
      const state = result as NotificationPermissionState;
      setPermission(state);
      return state;
    } catch {
      setPermission('denied');
      return 'denied' as NotificationPermissionState;
    }
  }, []);

  /** 触发浏览器通知 */
  const fireNotification = useCallback(
    (draft: Draft) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;

      const title = `《${draft.title || '未命名草稿'}》排期时间到了`;
      const body = '请打开草稿箱，导出内容到公众号后台发布';
      const notification = new Notification(title, {
        body,
        tag: `draft-${draft.id}`,
        // 浏览器支持 renotify，相同 tag 不会重复弹出
        data: { draftId: draft.id },
      });

      // 点击通知跳转到草稿编辑页
      notification.onclick = () => {
        window.focus();
        router.push(`/drafts/${draft.id}/edit`);
        notification.close();
      };

      // 5 秒后自动关闭（部分浏览器需要）
      const closeTimeout = setTimeout(() => {
        try {
          notification.close();
        } catch {
          // ignore
        }
        notificationTimeoutsRef.current.delete(closeTimeout);
      }, 10000);
      notificationTimeoutsRef.current.add(closeTimeout);

      markNotified(draft.id);
    },
    [router],
  );

  /** 检查所有排期草稿，触发到期通知 */
  const checkReminders = useCallback(() => {
    if (typeof window === 'undefined') return;

    // 即使未授权通知，也更新待办列表供 UI 展示
    const drafts = getDrafts().filter((d) => d.status === 'scheduled');
    const notifiedSet = getNotifiedSet();
    const now = Date.now();
    const pending: PendingReminder[] = [];

    for (const draft of drafts) {
      // 从关联的工作流拿排期时间
      let scheduledAt: Date | null = null;
      if (draft.workflowRunId) {
        const run = getWorkflowRunById(draft.workflowRunId);
        if (run?.scheduleDate && run?.scheduleTime) {
          scheduledAt = parseScheduleTime(run.scheduleDate, run.scheduleTime);
        }
      }

      if (!scheduledAt) continue;

      const ts = scheduledAt.getTime();
      const overdue = ts <= now;

      // 已到时间且未通知过 → 触发通知
      if (overdue && !notifiedSet.has(draft.id)) {
        fireNotification(draft);
      }

      // 加入待办列表（已过期的优先展示）
      pending.push({
        draftId: draft.id,
        title: draft.title || '未命名草稿',
        scheduledAt,
        overdue,
      });
    }

    // 按时间升序，过期的排最前
    pending.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
    setPendingReminders(pending);
  }, [fireNotification]);

  // 挂载时检查一次 + 每 30 秒轮询
  useEffect(() => {
    // 用 queueMicrotask 延迟首次检查，避免 effect 内同步 setState
    queueMicrotask(checkReminders);

    intervalRef.current = setInterval(checkReminders, 30_000);

    // 监听 store 变化（草稿状态可能改变）
    const handler = () => checkReminders();
    window.addEventListener('cc:store-change', handler);

    // 页面重新可见时立即检查一次
    const visibilityHandler = () => {
      if (document.visibilityState === 'visible') {
        checkReminders();
      }
    };
    document.addEventListener('visibilitychange', visibilityHandler);

    // C24: 在 effect 内拷贝 ref，cleanup 时用拷贝的变量（避免 ref 值变化导致 cleanup 读到新值）
    const timeoutsSnapshot = notificationTimeoutsRef.current;
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      // C24: 清理所有未触发的 notification 自动关闭定时器
      for (const t of timeoutsSnapshot) {
        clearTimeout(t);
      }
      timeoutsSnapshot.clear();
      window.removeEventListener('cc:store-change', handler);
      document.removeEventListener('visibilitychange', visibilityHandler);
    };
  }, [checkReminders]);

  return {
    permission,
    requestPermission,
    pendingReminders,
    /** 手动触发一次检查 */
    checkNow: checkReminders,
  };
}
