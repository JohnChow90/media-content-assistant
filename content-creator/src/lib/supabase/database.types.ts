export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          display_name: string | null;
          avatar_url: string | null;
          is_pro: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          display_name?: string | null;
          avatar_url?: string | null;
          is_pro?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          is_pro?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      teams: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          avatar_url: string | null;
          owner_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          avatar_url?: string | null;
          owner_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          avatar_url?: string | null;
          owner_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      team_members: {
        Row: {
          id: string;
          team_id: string;
          user_id: string;
          role: 'owner' | 'admin' | 'member';
          joined_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          user_id: string;
          role?: 'owner' | 'admin' | 'member';
          joined_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          user_id?: string;
          role?: 'owner' | 'admin' | 'member';
          joined_at?: string;
        };
      };
      topics: {
        Row: {
          id: string;
          team_id: string;
          title: string;
          description: string;
          content: string;
          status: 'idea' | 'draft' | 'in_progress' | 'review' | 'published';
          priority: 'low' | 'medium' | 'high';
          platform: string;
          tags: string[];
          hot_topic_id: string | null;
          scheduled_date: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          title: string;
          description?: string;
          content?: string;
          status?: 'idea' | 'draft' | 'in_progress' | 'review' | 'published';
          priority?: 'low' | 'medium' | 'high';
          platform?: string;
          tags?: string[];
          hot_topic_id?: string | null;
          scheduled_date?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          title?: string;
          description?: string;
          content?: string;
          status?: 'idea' | 'draft' | 'in_progress' | 'review' | 'published';
          priority?: 'low' | 'medium' | 'high';
          platform?: string;
          tags?: string[];
          hot_topic_id?: string | null;
          scheduled_date?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      schedules: {
        Row: {
          id: string;
          team_id: string;
          topic_id: string | null;
          title: string;
          platform: string;
          date: string;
          time: string;
          status: 'pending' | 'published' | 'cancelled';
          notes: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          topic_id?: string | null;
          title: string;
          platform?: string;
          date: string;
          time?: string;
          status?: 'pending' | 'published' | 'cancelled';
          notes?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          topic_id?: string | null;
          title?: string;
          platform?: string;
          date?: string;
          time?: string;
          status?: 'pending' | 'published' | 'cancelled';
          notes?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      hot_topics: {
        Row: {
          id: string;
          team_id: string | null;
          title: string;
          summary: string;
          source: string | null;
          platform: string | null;
          heat: number;
          category: string | null;
          url: string | null;
          tags: string[];
          fetched_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          team_id?: string | null;
          title: string;
          summary?: string;
          source?: string | null;
          platform?: string | null;
          heat?: number;
          category?: string | null;
          url?: string | null;
          tags?: string[];
          fetched_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string | null;
          title?: string;
          summary?: string;
          source?: string | null;
          platform?: string | null;
          heat?: number;
          category?: string | null;
          url?: string | null;
          tags?: string[];
          fetched_at?: string;
          created_at?: string;
        };
      };
      knowledge_articles: {
        Row: {
          id: string;
          team_id: string | null;
          title: string;
          content: string;
          category: string;
          tags: string[];
          author_id: string | null;
          view_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id?: string | null;
          title: string;
          content: string;
          category?: string;
          tags?: string[];
          author_id?: string | null;
          view_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string | null;
          title?: string;
          content?: string;
          category?: string;
          tags?: string[];
          author_id?: string | null;
          view_count?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      platform_rules: {
        Row: {
          id: string;
          team_id: string | null;
          platform: string;
          title: string;
          content: string;
          category: string;
          source_url: string | null;
          effective_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id?: string | null;
          platform: string;
          title: string;
          content: string;
          category?: string;
          source_url?: string | null;
          effective_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string | null;
          platform?: string;
          title?: string;
          content?: string;
          category?: string;
          source_url?: string | null;
          effective_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      violation_words: {
        Row: {
          id: string;
          team_id: string | null;
          word: string;
          level: 'forbidden' | 'caution' | 'warning';
          platform: string | null;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          team_id?: string | null;
          word: string;
          level?: 'forbidden' | 'caution' | 'warning';
          platform?: string | null;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string | null;
          word?: string;
          level?: 'forbidden' | 'caution' | 'warning';
          platform?: string | null;
          description?: string | null;
          created_at?: string;
        };
      };
      analytics_records: {
        Row: {
          id: string;
          team_id: string;
          date: string;
          platform: string;
          views: number;
          likes: number;
          comments: number;
          shares: number;
          followers: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          date: string;
          platform: string;
          views?: number;
          likes?: number;
          comments?: number;
          shares?: number;
          followers?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          date?: string;
          platform?: string;
          views?: number;
          likes?: number;
          comments?: number;
          shares?: number;
          followers?: number;
          created_at?: string;
        };
      };
      team_ai_settings: {
        Row: {
          id: string;
          team_id: string;
          default_model: string | null;
          system_prompt: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          default_model?: string | null;
          system_prompt?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          default_model?: string | null;
          system_prompt?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

export type InsertTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];

export type UpdateTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];

// Convenience types
export type Profile = Tables<'profiles'>;
export type Team = Tables<'teams'>;
export type TeamMember = Tables<'team_members'>;
export type Topic = Tables<'topics'>;
export type Schedule = Tables<'schedules'>;
export type HotTopic = Tables<'hot_topics'>;
export type KnowledgeArticle = Tables<'knowledge_articles'>;
export type PlatformRule = Tables<'platform_rules'>;
export type ViolationWord = Tables<'violation_words'>;
export type AnalyticsRecord = Tables<'analytics_records'>;
export type TeamAISettings = Tables<'team_ai_settings'>;
