'use client';

/**
 * useCurrentUser Hook（Pro 升级版新增）
 *
 * 订阅 user-store 的变化，提供响应式的用户状态。
 * 监听 'cc:store-change' 事件自动刷新。
 *
 * 兼容性：
 * - 本地模式（无 Supabase）：从 localStorage cc_user_profile 读取
 * - Supabase 模式：从 auth context 读取，自动同步到 localStorage
 *
 * 数据优先级：Supabase profiles.is_pro（优先） > localStorage cc_user_profile
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/supabase/auth-context';
import {
  getCurrentUser,
  registerAccount,
  writeToStorage,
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
 * 旧版迁移：cc_local_user → cc_user_profile
 * P3 修复后 auth-context 已统一用 user-store，但保留迁移逻辑兼容老用户
 */
function migrateLocalUserIfNeeded(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  const existing = getCurrentUser();
  if (existing) return existing;
  try {
    const raw = localStorage.getItem('cc_local_user');
    if (!raw) return null;
    const localUser = JSON.parse(raw);
    if (!localUser?.email) return null;
    // 旧版 cc_local_user 无密码字段，迁移时用 email 作默认密码
    // 用户后续可登录时用 email 当密码进入系统
    return registerAccount(localUser.email, localUser.email);
  } catch {
    return null;
  }
}

/**
 * 从 auth context 创建本地 UserProfile（Supabase 模式下使用）
 * 这样前端组件（分布页、onboarding 弹窗）能保持一致的 user 对象
 */
function createProfileFromAuth(
  authUser: { id: string; email?: string | null },
  isPro: boolean,
): UserProfile {
  return {
    id: authUser.id,
    email: authUser.email || '',
    displayName: authUser.email?.split('@')[0] || '用户',
    passwordHash: '',
    primaryPlatform: null, // localStorage 中已有则保留，没有则 null（触发 onboarding）
    isPro,
    proActivatedAt: isPro ? new Date().toISOString() : null,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };
}

export function useCurrentUser(): UseCurrentUser {
  const { isConfigured, isPro: supabaseIsPro, user: authUser } = useAuth();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(() => {
    // 先尝试迁移基础版用户
    migrateLocalUserIfNeeded();

    if (isConfigured && authUser) {
      // ─── Supabase 模式 ──────────────────────────────────
      const localUser = getCurrentUser();

      if (localUser) {
        // 已有本地 profile：用服务端 isPro 覆盖
        localUser.isPro = supabaseIsPro;
        // 同步写回 localStorage，保持一致性
        writeToStorage(localUser);
        setUser(localUser);
      } else {
        // 无本地 profile（刚注册的 Supabase 用户）：从 auth context 创建
        const profile = createProfileFromAuth(authUser, supabaseIsPro);
        writeToStorage(profile);
        setUser(profile);
      }
    } else {
      // ─── 本地模式 ──────────────────────────────────────
      setUser(getCurrentUser());
    }

    setReady(true);
  }, [isConfigured, supabaseIsPro, authUser]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'user-profile') refresh();
    };
    window.addEventListener('cc:store-change', handler);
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
