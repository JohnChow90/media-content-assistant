import { createClient } from '@/lib/supabase/client';
import type { 
  Topic, 
  InsertTables, 
  UpdateTables,
  Schedule,
  HotTopic,
  KnowledgeArticle,
  PlatformRule,
  ViolationWord,
  Team
} from '@/lib/supabase/database.types';
import type { TopicStatus, Priority } from '@/lib/constants/status';

const supabase = createClient();

// ─── Topics Repository ────────────────────────────────────────────────────

export const topicsRepository = {
  async getAll(teamId: string, filters?: { status?: TopicStatus; platform?: string }): Promise<Topic[]> {
    let query = supabase
      .from('topics')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.platform) {
      query = query.eq('platform', filters.platform);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Topic | null> {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async create(topic: InsertTables<'topics'>): Promise<Topic> {
    const { data, error } = await supabase
      .from('topics')
      .insert(topic)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: UpdateTables<'topics'>): Promise<Topic> {
    const { data, error } = await supabase
      .from('topics')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('topics')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async getCounts(teamId: string): Promise<Record<TopicStatus, number>> {
    const { data, error } = await supabase
      .from('topics')
      .select('status')
      .eq('team_id', teamId);
    
    if (error) throw error;

    const counts: Record<TopicStatus, number> = {
      idea: 0,
      draft: 0,
      in_progress: 0,
      review: 0,
      published: 0,
    };

    data?.forEach((item) => {
      counts[item.status as TopicStatus]++;
    });

    return counts;
  },
};

// ─── Schedules Repository ──────────────────────────────────────────────────

export const schedulesRepository = {
  async getAll(teamId: string, filters?: { dateFrom?: string; dateTo?: string; platform?: string }): Promise<Schedule[]> {
    let query = supabase
      .from('schedules')
      .select('*')
      .eq('team_id', teamId)
      .order('date', { ascending: true })
      .order('time', { ascending: true });

    if (filters?.dateFrom) {
      query = query.gte('date', filters.dateFrom);
    }
    if (filters?.dateTo) {
      query = query.lte('date', filters.dateTo);
    }
    if (filters?.platform) {
      query = query.eq('platform', filters.platform);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Schedule | null> {
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async create(schedule: InsertTables<'schedules'>): Promise<Schedule> {
    const { data, error } = await supabase
      .from('schedules')
      .insert(schedule)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: UpdateTables<'schedules'>): Promise<Schedule> {
    const { data, error } = await supabase
      .from('schedules')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('schedules')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};

// ─── Hot Topics Repository ────────────────────────────────────────────────

export const hotTopicsRepository = {
  async getAll(teamId: string | null, filters?: { platform?: string; category?: string; limit?: number }): Promise<HotTopic[]> {
    let query = supabase
      .from('hot_topics')
      .select('*')
      .order('heat', { ascending: false });

    if (teamId) {
      query = query.eq('team_id', teamId);
    }

    if (filters?.platform) {
      query = query.eq('platform', filters.platform);
    }
    if (filters?.category) {
      query = query.eq('category', filters.category);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async create(hotTopic: InsertTables<'hot_topics'>): Promise<HotTopic> {
    const { data, error } = await supabase
      .from('hot_topics')
      .insert(hotTopic)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteByTeam(teamId: string): Promise<void> {
    const { error } = await supabase
      .from('hot_topics')
      .delete()
      .eq('team_id', teamId);
    
    if (error) throw error;
  },

  async replaceAll(teamId: string, topics: InsertTables<'hot_topics'>[]): Promise<HotTopic[]> {
    const { error: deleteError } = await supabase
      .from('hot_topics')
      .delete()
      .eq('team_id', teamId);
    
    if (deleteError) throw deleteError;

    if (topics.length === 0) return [];

    const { data, error } = await supabase
      .from('hot_topics')
      .insert(topics)
      .select();
    
    if (error) throw error;
    return data;
  },
};

// ─── Knowledge Repository ──────────────────────────────────────────────────

export const knowledgeRepository = {
  async getAll(teamId: string | null, filters?: { category?: string }): Promise<KnowledgeArticle[]> {
    let query = supabase
      .from('knowledge_articles')
      .select('*')
      .order('created_at', { ascending: false });

    if (teamId) {
      query = query.eq('team_id', teamId);
    }
    if (filters?.category) {
      query = query.eq('category', filters.category);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<KnowledgeArticle | null> {
    const { data, error } = await supabase
      .from('knowledge_articles')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async create(article: InsertTables<'knowledge_articles'>): Promise<KnowledgeArticle> {
    const { data, error } = await supabase
      .from('knowledge_articles')
      .insert(article)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: UpdateTables<'knowledge_articles'>): Promise<KnowledgeArticle> {
    const { data, error } = await supabase
      .from('knowledge_articles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('knowledge_articles')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async getCategories(teamId: string | null): Promise<string[]> {
    let query = supabase
      .from('knowledge_articles')
      .select('category');

    if (teamId) {
      query = query.eq('team_id', teamId);
    }

    const { data, error } = await query;
    if (error) throw error;

    const categories = new Set(data?.map((item) => item.category).filter(Boolean));
    return Array.from(categories).sort() as string[];
  },
};

// ─── Platform Rules Repository ─────────────────────────────────────────────

export const platformRulesRepository = {
  async getAll(teamId: string | null, filters?: { platform?: string; category?: string }): Promise<PlatformRule[]> {
    let query = supabase
      .from('platform_rules')
      .select('*')
      .order('created_at', { ascending: false });

    if (teamId) {
      query = query.eq('team_id', teamId);
    }
    if (filters?.platform) {
      query = query.eq('platform', filters.platform);
    }
    if (filters?.category) {
      query = query.eq('category', filters.category);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async create(rule: InsertTables<'platform_rules'>): Promise<PlatformRule> {
    const { data, error } = await supabase
      .from('platform_rules')
      .insert(rule)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('platform_rules')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};

// ─── Violation Words Repository ────────────────────────────────────────────

export const violationWordsRepository = {
  async getAll(teamId: string | null, filters?: { platform?: string; level?: 'forbidden' | 'caution' | 'warning' }): Promise<ViolationWord[]> {
    let query = supabase
      .from('violation_words')
      .select('*')
      .order('word', { ascending: true });

    if (teamId) {
      query = query.eq('team_id', teamId);
    }
    if (filters?.platform) {
      query = query.eq('platform', filters.platform);
    }
    if (filters?.level) {
      query = query.eq('level', filters.level);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async search(teamId: string | null, query: string): Promise<ViolationWord[]> {
    let dbQuery = supabase
      .from('violation_words')
      .select('*')
      .or(`word.ilike.%${query}%,description.ilike.%${query}%`);

    if (teamId) {
      dbQuery = dbQuery.eq('team_id', teamId);
    }

    const { data, error } = await dbQuery;
    if (error) throw error;
    return data || [];
  },

  async create(word: InsertTables<'violation_words'>): Promise<ViolationWord> {
    const { data, error } = await supabase
      .from('violation_words')
      .insert(word)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('violation_words')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};

// ─── Teams Repository ──────────────────────────────────────────────────────

export const teamsRepository = {
  async getById(id: string): Promise<Team | null> {
    const { data, error } = await supabase
      .from('teams')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async getBySlug(slug: string): Promise<Team | null> {
    const { data, error } = await supabase
      .from('teams')
      .select('*')
      .eq('slug', slug)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async getUserTeams(userId: string): Promise<Team[]> {
    const { data, error } = await supabase
      .from('team_members')
      .select('teams(*)')
      .eq('user_id', userId);
    
    if (error) throw error;
    return data?.map((item) => {
      const team = item.teams;
      if (team && typeof team === 'object' && !Array.isArray(team)) {
        return team as Team;
      }
      return null;
    }).filter((t): t is Team => t !== null) || [];
  },

  async create(team: InsertTables<'teams'>): Promise<Team> {
    const { data, error } = await supabase
      .from('teams')
      .insert(team)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async addMember(teamId: string, userId: string, role: 'owner' | 'admin' | 'member' = 'member'): Promise<void> {
    const { error } = await supabase
      .from('team_members')
      .insert({ team_id: teamId, user_id: userId, role });
    
    if (error) throw error;
  },
};
