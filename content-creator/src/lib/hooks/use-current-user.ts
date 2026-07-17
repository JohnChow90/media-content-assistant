'use client';

/**
 * useCurrentUser Hook（Pro 升级版新增）
 *
 * 订阅 user-store 的变化，提供响应式的用户状态。
 * 监听 'cc:store-change' 事件自动刷新。
 *
 * 兼容性：如果基础版 auth-context 已经创建了 cc_local_user，
 * 但 cc_user_profile 还不存在，会自动迁移一份过来，
 * 让用户不用重新注册就能用 Pro 功能。
 */

import { useState, useEffect, useCallback } from 'react';
import {
  getCurrentUser,
  registerAccount,
  type UserProfile,
} from '@/lib/store/user-store';

export interface UseCurrentUser {
  user: UserProfile | null;
  /** 是否已加载（避免 SSR 闪烁） */
  ready: boolean;
  /** 是否已完成 onboarding（选了主渠道） */
  isOnboarded: boolean;
  /** 是否 Pro */
  isPro: boolean;
  /** 手动刷新 */
  refresh: () => void;
}

/**
 * 检查基础版的 cc_local_user，如果有就迁移到 cc_user_profile
 * 这样用户用基础版登录后，Pro 功能也能识别到用户身份
 */
function migrateLocalUserIfNeeded(): UserProfile | null {
  if (typeof window === 'undefined') return null;

  // 已经有 cc_user_profile 就不迁移
  const existing = getCurrentUser();
  if (existing) return existing;

  // 检查基础版的 cc_local_user
  try {
    const raw = localStorage.getItem('cc_local_user');
    if (!raw) return null;
    const localUser = JSON.parse(raw);
    if (!localUser?.email) return null;

    // 用基础版的邮箱注册一个 Pro 版账号
    // 密码用固定值，因为基础版登录时不校验密码
    return registerAccount(localUser.email, 'cc_default_password_from_local');
  } catch {
    return null;
  }
}

export function useCurrentUser(): UseCurrentUser {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(() => {
    // 先尝试迁移基础版用户
    migrateLocalUserIfNeeded();
    setUser(getCurrentUser());
    setReady(true);
  }, []);

  // B19: SSR-safe 客户端用户初始化，加 eslint-disable 规避 react-hooks/set-state-in-effect
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    // 监听 store 变化（A8 修复后 user-store 用 'user-profile' 通道）
    // 必须过滤 store 名，否则 chat-history 等其他 store 变化会
    // 同步触发 refresh → setState，撞上别的组件渲染周期导致报错
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'user-profile') refresh();
    };
    window.addEventListener('cc:store-change', handler);
    // 页面重新可见时刷新（处理多 tab 场景）
    const visibilityHandler = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', visibilityHandler);
    return () => {
      window.removeEventListener('cc:store-change', handler);
      document.removeEventListener('visibilitychange', visibilityHandler);
    };
  }, [refresh]);

  return {
    user,
    ready,
    isOnboarded: !!user?.primaryPlatform,
    isPro: !!user?.isPro,
    refresh,
  };
}
