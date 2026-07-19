/**
 * 轻量用户系统（Pro 升级版新增）
 *
 * 设计目标：
 * - 不依赖任何外部服务（无 Supabase / 无后端）
 * - 本地账号：邮箱 + bcrypt-like 简易哈希（仅用于"软隔离"，非安全用途）
 * - 主渠道选择：用户首次使用时选择 1 个主渠道（免费使用）
 * - Pro 状态：是否升级 Pro（解锁其他渠道分发）
 *
 * 数据持久化：localStorage，key = 'cc_user_profile'
 *
 * 注意：这是"轻量"方案，Pro 状态是软锁，清浏览器可绕过。
 * 未来接 Supabase 后这部分逻辑会被替换。
 */

import { emitStoreChange } from './store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

// ─── 类型 ───────────────────────────────────────────────────────

/** 支持的全部渠道 */
export type PlatformCode =
  | 'wechat'        // 微信公众号
  | 'xiaohongshu'   // 小红书
  | 'zhihu'         // 知乎
  | 'shipinhao'     // 视频号
  | 'douyin'        // 抖音短视频
  | 'toutiao';      // 头条号

/** 渠道显示信息 */
export interface PlatformMeta {
  code: PlatformCode;
  label: string;
  /** lucide 图标名（在组件里映射） */
  icon: string;
  /** 渠道简介 */
  description: string;
}

/** 用户资料 */
export interface UserProfile {
  /** 本地用户 ID（uuid 风格） */
  id: string;
  /** 邮箱 */
  email: string;
  /** 显示名 */
  displayName: string;
  /** 密码哈希（简易，非安全用途） */
  passwordHash: string;
  /** 主渠道（首次选择后写入） */
  primaryPlatform: PlatformCode | null;
  /** 是否 Pro 用户 */
  isPro: boolean;
  /** Pro 激活时间 */
  proActivatedAt: string | null;
  /** 注册时间 */
  createdAt: string;
  /** 最近登录时间 */
  lastLoginAt: string | null;
}

// ─── 常量 ───────────────────────────────────────────────────────

const STORAGE_KEY = 'cc_user_profile';

/** 全部 6 个渠道的元数据 */
export const ALL_PLATFORMS: PlatformMeta[] = [
  {
    code: 'wechat',
    label: '微信公众号',
    icon: 'FileText',
    description: '长文深度内容，适合观点输出和品牌沉淀',
  },
  {
    code: 'xiaohongshu',
    label: '小红书',
    icon: 'Megaphone',
    description: '种草风短文，emoji + 话题标签，女性用户为主',
  },
  {
    code: 'zhihu',
    label: '知乎',
    icon: 'MessageSquare',
    description: '深度长文，逻辑论证，专业感',
  },
  {
    code: 'shipinhao',
    label: '视频号',
    icon: 'Video',
    description: '口播脚本，画面提示，情绪递进',
  },
  {
    code: 'douyin',
    label: '抖音短视频',
    icon: 'Smartphone',
    description: '前 3 秒钩子 + 分镜，30-60 秒短视频',
  },
  {
    code: 'toutiao',
    label: '头条号',
    icon: 'Newspaper',
    description: '信息流风格，标题吸引，3000-5000 字',
  },
];

/** 根据 code 获取渠道元数据 */
export function getPlatformMeta(code: PlatformCode): PlatformMeta | undefined {
  return ALL_PLATFORMS.find((p) => p.code === code);
}

// ─── 简易哈希（非安全用途，仅做软隔离） ─────────────────────────

/**
 * 简单哈希函数，把密码转成一串字符。
 * 不是加密安全的，仅用于本地"账号"的概念性隔离。
 */
function simpleHash(input: string): string {
  let hash = 0;
  const salted = `cc_salt_${input}_v1`;
  for (let i = 0; i < salted.length; i++) {
    const char = salted.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `h_${Math.abs(hash).toString(36)}_${salted.length}`;
}

// ─── 存储读写 ───────────────────────────────────────────────────

function readFromStorage(): UserProfile | null {
  // B17: 统一用 getFromStorage（已处理 SSR / JSON 解析失败 / typeof window 检测）
  return getFromStorage<UserProfile | null>(STORAGE_KEY, null);
}

export function writeToStorage(profile: UserProfile | null): void {
  if (typeof window === 'undefined') return;
  if (profile === null) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    // B17: 统一用 setToStorage（配额不足会抛 QuotaExceededError，由调用方处理）
    setToStorage(STORAGE_KEY, profile);
  }
  // A8 修复：之前借用 'workflows' 通道（因 StoreKey 没有 'user-profile'）
  // 会导致用户登录/登出时错误刷新工作流列表。现在 StoreKey 已补全。
  emitStoreChange('user-profile');
}

// ─── 对外 API ───────────────────────────────────────────────────

/** 获取当前用户 */
export function getCurrentUser(): UserProfile | null {
  return readFromStorage();
}

/**
 * 注册新账号
 * @returns 成功返回用户，失败抛错
 */
export function registerAccount(
  email: string,
  password: string,
  displayName?: string,
): UserProfile {
  const existing = readFromStorage();
  if (existing && existing.email === email) {
    throw new Error('该邮箱已注册');
  }

  const profile: UserProfile = {
    id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    email: email.trim().toLowerCase(),
    displayName: displayName?.trim() || email.split('@')[0],
    passwordHash: simpleHash(password),
    primaryPlatform: null,
    isPro: false,
    proActivatedAt: null,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };

  writeToStorage(profile);
  return profile;
}

/**
 * 登录
 * @returns 成功返回用户，失败抛错
 */
export function signIn(email: string, password: string): UserProfile {
  const profile = readFromStorage();
  if (!profile || profile.email !== email.trim().toLowerCase()) {
    throw new Error('账号不存在，请先注册');
  }
  if (profile.passwordHash !== simpleHash(password)) {
    throw new Error('密码错误');
  }
  profile.lastLoginAt = new Date().toISOString();
  writeToStorage(profile);
  return profile;
}

/** 登出（仅清当前用户，保留数据） */
export function signOut(): void {
  writeToStorage(null);
}

/**
 * 设置主渠道（首次 onboarding 用）
 * 已设置过则不覆盖，除非 force=true
 */
export function setPrimaryPlatform(
  platform: PlatformCode,
  force = false,
): UserProfile {
  const profile = readFromStorage();
  if (!profile) throw new Error('未登录');
  if (profile.primaryPlatform && !force) {
    throw new Error('主渠道已设置，如需修改请到设置页');
  }
  profile.primaryPlatform = platform;
  writeToStorage(profile);
  return profile;
}

/**
 * 激活 Pro（当前阶段手动激活，未来接支付回调）
 *
 * 双写策略：
 * - localStorage cc_user_profile（本地模式兼容）
 * - Supabase profiles.is_pro（Supabase 模式）
 */
export async function activatePro(
  /** Supabase auth user ID（Supabase 模式下传入，用于更新 profiles 表） */
  supabaseUserId?: string,
): Promise<UserProfile> {
  const profile = readFromStorage();
  if (!profile) throw new Error('未登录');
  profile.isPro = true;
  profile.proActivatedAt = new Date().toISOString();
  writeToStorage(profile);

  // 如果提供了 Supabase userId，同步更新 profiles 表
  if (supabaseUserId) {
    try {
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();
      await supabase.from('profiles').update({ is_pro: true }).eq('id', supabaseUserId);
    } catch {
      // localStorage 优先，Supabase 同步失败不影响体验
    }
  }

  return profile;
}

/** 取消 Pro */
export function deactivatePro(): UserProfile {
  const profile = readFromStorage();
  if (!profile) throw new Error('未登录');
  profile.isPro = false;
  profile.proActivatedAt = null;
  writeToStorage(profile);
  return profile;
}

/**
 * 判断指定渠道是否可免费使用
 * - 主渠道免费
 * - Pro 用户所有渠道免费
 */
export function isPlatformFree(
  platform: PlatformCode,
  profile: UserProfile | null = readFromStorage(),
): boolean {
  if (!profile) return false;
  if (profile.isPro) return true;
  return profile.primaryPlatform === platform;
}

/** 用户是否已完成 onboarding（选了主渠道） */
export function isOnboardingComplete(
  profile: UserProfile | null = readFromStorage(),
): boolean {
  return !!profile && !!profile.primaryPlatform;
}
