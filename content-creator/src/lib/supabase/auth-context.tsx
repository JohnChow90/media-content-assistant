'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import type { Profile, Team, TeamMember } from './database.types';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  team: Team | null;
  teamRole: TeamMember['role'] | null;
  isLoading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, displayName?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function hasSupabaseConfig(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !!(url && key && !url.includes('your-'));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [teamRole, setTeamRole] = useState<TeamMember['role'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isConfigured = hasSupabaseConfig();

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

  useEffect(() => {
    if (!isConfigured) {
      setIsLoading(false);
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
      return { error: new Error('数据库未配置，无法登录') };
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
      return { error: new Error('数据库未配置，无法注册') };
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
    if (!isConfigured) return;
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
        isLoading,
        isConfigured,
        signIn,
        signUp,
        signOut,
        refreshProfile,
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
