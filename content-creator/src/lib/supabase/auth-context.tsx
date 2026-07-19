'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import type { Profile, Team, TeamMember } from './database.types';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  team: Team | null;
  teamRole: TeamMember['role'] | null;
  isPro: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, displayName?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshProStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function hasSupabaseConfig(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !!(url && key && !url.includes('your-'));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // C6 修复：原实现用 useState lazy initializer 读 localStorage（SSR 返回 null，
  // 客户端 hydration 后读 localStorage 返回 user，造成 hydration mismatch）。
  // 改为初始 null + useEffect 客户端加载，保证 SSR/CSR 一致。
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [teamRole, setTeamRole] = useState<TeamMember['role'] | null>(null);
  const [isLoading, setIsLoading] = useState(() => !hasSupabaseConfig() ? false : true);
  const isConfigured = hasSupabaseConfig();

  const isPro = profile?.is_pro ?? false;

  // C6: 本地模式下客户端挂载后从 localStorage 读取 user
  // P3 修复：本地模式统一走 user-store（cc_user_profile），不再读 cc_local_user
  useEffect(() => {
    if (isConfigured) return; // 配置了 supabase 时由下方 supabase init 处理
    let mounted = true;
    (async () => {
      const { getCurrentUser } = await import('@/lib/store/user-store');
      if (!mounted) return;
      const profile = getCurrentUser();
      if (profile) {
        setUser({
          id: profile.id,
          email: profile.email,
          user_metadata: { display_name: profile.displayName },
        } as unknown as User);
      }
    })();
    return () => { mounted = false; };
  }, [isConfigured]);

  const loadUserData = useCallback(async (userId: string) => {
    if (!isConfigured) return;
    try {
      const { createClient } = await import('./client');
      const supabase = createClient();

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      const { data: memberData, error: memberError } = await supabase
        .from('team_members')
        .select('*, teams(*)')
        .eq('user_id', userId)
        .order('joined_at', { ascending: true })
        .limit(1)
        .single();

      if (memberError && memberError.code !== 'PGRST116') {
        throw memberError;
      }

      if (memberData) {
        setTeam(memberData.teams as Team);
        setTeamRole(memberData.role);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }, [isConfigured]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadUserData(user.id);
    }
  }, [user, loadUserData]);

  /** 只刷新 Pro 状态（轻量，不重载整个 profile） */
  const refreshProStatus = useCallback(async () => {
    if (!isConfigured || !user) return;
    try {
      const { createClient } = await import('./client');
      const supabase = createClient();
      const { data } = await supabase
        .from('profiles')
        .select('is_pro')
        .eq('id', user.id)
        .single();
      if (data && profile) {
        setProfile({ ...profile, is_pro: data.is_pro });
      }
    } catch {
      // 静默失败，下次 refreshProfile 时会同步
    }
  }, [isConfigured, user, profile]);

  useEffect(() => {
    if (!isConfigured) {
      return;
    }

    let subscription: { unsubscribe: () => void } | null = null;

    const init = async () => {
      try {
        const { createClient } = await import('./client');
        const supabase = createClient();

        const { data: { session } } = await supabase.auth.getSession();
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadUserData(session.user.id);
        }
        setIsLoading(false);

        const { data: { subscription: sub } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            setUser(session?.user ?? null);
            if (session?.user) {
              await loadUserData(session.user.id);
            } else {
              setProfile(null);
              setTeam(null);
              setTeamRole(null);
            }
            setIsLoading(false);
          }
        );
        subscription = sub;
      } catch (error) {
        console.error('Auth init error:', error);
        setIsLoading(false);
      }
    };

    init();

    return () => {
      subscription?.unsubscribe();
    };
  }, [isConfigured, loadUserData]);

  const signIn = async (email: string, password: string) => {
    if (!isConfigured) {
      // P3 修复：本地模式统一走 user-store.signIn，校验密码哈希
      try {
        const { signIn: localSignIn } = await import('@/lib/store/user-store');
        const profile = localSignIn(email, password);
        setUser({
          id: profile.id,
          email: profile.email,
          user_metadata: { display_name: profile.displayName },
        } as unknown as User);
        return { error: null };
      } catch (error) {
        return { error: error instanceof Error ? error : new Error('登录失败') };
      }
    }
    try {
      const { createClient } = await import('./client');
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error };
    } catch (error) {
      return { error: error instanceof Error ? error : new Error('登录失败') };
    }
  };

  const signUp = async (email: string, password: string, displayName?: string) => {
    if (!isConfigured) {
      // P3 修复：本地模式统一走 user-store.registerAccount
      try {
        const { registerAccount } = await import('@/lib/store/user-store');
        const profile = registerAccount(email, password, displayName);
        setUser({
          id: profile.id,
          email: profile.email,
          user_metadata: { display_name: profile.displayName },
        } as unknown as User);
        return { error: null };
      } catch (error) {
        return { error: error instanceof Error ? error : new Error('注册失败') };
      }
    }
    try {
      const { createClient } = await import('./client');
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
        },
      });
      return { error };
    } catch (error) {
      return { error: error instanceof Error ? error : new Error('注册失败') };
    }
  };

  const signOut = async () => {
    if (!isConfigured) {
      // P3 修复：本地模式统一走 user-store.signOut，清 cc_user_profile
      // cc_local_user 是旧版残留，兼容性清理
      try {
        const { signOut: localSignOut } = await import('@/lib/store/user-store');
        localSignOut();
        localStorage.removeItem('cc_local_user');
      } catch {
        // 静默失败
      }
      setUser(null);
      setProfile(null);
      setTeam(null);
      setTeamRole(null);
      return;
    }
    try {
      const { createClient } = await import('./client');
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
    setUser(null);
    setProfile(null);
    setTeam(null);
    setTeamRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        team,
        teamRole,
        isPro,
        isLoading,
        isConfigured,
        signIn,
        signUp,
        signOut,
        refreshProfile,
        refreshProStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
