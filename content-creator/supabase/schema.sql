-- ============================================
-- Media Content Assistant - Database Schema
-- Platform: Supabase (PostgreSQL)
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. Users & Teams
-- ============================================

-- Profiles (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  is_pro BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teams
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  avatar_url TEXT,
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team Members
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(team_id, user_id)
);

-- ============================================
-- 2. Topics (选题规划)
-- ============================================

CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  content TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'idea' CHECK (status IN ('idea', 'draft', 'in_progress', 'review', 'published')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  platform TEXT NOT NULL DEFAULT 'wechat',
  tags TEXT[] DEFAULT '{}',
  hot_topic_id UUID,
  scheduled_date DATE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for common queries
CREATE INDEX idx_topics_team_id ON topics(team_id);
CREATE INDEX idx_topics_status ON topics(team_id, status);
CREATE INDEX idx_topics_platform ON topics(team_id, platform);

-- ============================================
-- 3. Schedules (排期日历)
-- ============================================

CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'wechat',
  date DATE NOT NULL,
  time TIME DEFAULT '09:00:00',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'cancelled')),
  notes TEXT DEFAULT '',
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for calendar queries
CREATE INDEX idx_schedules_team_date ON schedules(team_id, date);
CREATE INDEX idx_schedules_topic ON schedules(topic_id);

-- ============================================
-- 4. Hot Topics (热点话题)
-- ============================================

CREATE TABLE hot_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT DEFAULT '',
  source TEXT,
  platform TEXT,
  heat INTEGER DEFAULT 0,
  category TEXT,
  url TEXT,
  tags TEXT[] DEFAULT '{}',
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_hot_topics_team ON hot_topics(team_id);
CREATE INDEX idx_hot_topics_category ON hot_topics(category);

-- ============================================
-- 5. Knowledge Base (运营宝典)
-- ============================================

CREATE TABLE knowledge_articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT DEFAULT '未分类',
  tags TEXT[] DEFAULT '{}',
  author_id UUID REFERENCES profiles(id),
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_knowledge_team ON knowledge_articles(team_id);
CREATE INDEX idx_knowledge_category ON knowledge_articles(team_id, category);

-- ============================================
-- 6. Platform Rules (平台规则)
-- ============================================

CREATE TABLE platform_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT DEFAULT '内容规范',
  source_url TEXT,
  effective_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rules_team_platform ON platform_rules(team_id, platform);

-- Violation Words (违规词库)
CREATE TABLE violation_words (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'caution' CHECK (level IN ('forbidden', 'caution', 'warning')),
  platform TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_violation_team ON violation_words(team_id);
CREATE INDEX idx_violation_word ON violation_words(team_id, word);

-- ============================================
-- 7. Analytics (数据分析 - 可选)
-- ============================================

CREATE TABLE analytics_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  platform TEXT NOT NULL,
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  followers INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(team_id, date, platform)
);

CREATE INDEX idx_analytics_team_date ON analytics_records(team_id, date);

-- ============================================
-- 8. AI Settings (团队级AI配置)
-- ============================================

CREATE TABLE team_ai_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID UNIQUE NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  default_model TEXT,
  system_prompt TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Row Level Security (RLS) Policies
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE hot_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE violation_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_ai_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can only read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Teams: Users can view teams they belong to
CREATE POLICY "Users can view their teams" ON teams
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = teams.id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create teams" ON teams
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

-- Team Members: Users can view members of their teams
CREATE POLICY "Users can view team members" ON team_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE tm.team_id = team_members.team_id
      AND tm.user_id = auth.uid()
    )
  );

-- Topics: Team members can CRUD
CREATE POLICY "Team members can view topics" ON topics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = topics.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can insert topics" ON topics
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = topics.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can update topics" ON topics
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = topics.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can delete topics" ON topics
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = topics.team_id
      AND team_members.user_id = auth.uid()
    )
  );

-- Schedules: Team members can CRUD
CREATE POLICY "Team members can view schedules" ON schedules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = schedules.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can insert schedules" ON schedules
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = schedules.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can update schedules" ON schedules
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = schedules.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can delete schedules" ON schedules
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = schedules.team_id
      AND team_members.user_id = auth.uid()
    )
  );

-- Similar policies for other tables...
-- (Hot topics, Knowledge, Rules, Analytics - same pattern)

CREATE POLICY "Team members can view hot topics" ON hot_topics
  FOR SELECT USING (
    team_id IS NULL OR EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = hot_topics.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can manage hot topics" ON hot_topics
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = hot_topics.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can view knowledge" ON knowledge_articles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = knowledge_articles.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can manage knowledge" ON knowledge_articles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = knowledge_articles.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can view rules" ON platform_rules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = platform_rules.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can manage rules" ON platform_rules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = platform_rules.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can view violation words" ON violation_words
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = violation_words.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can manage violation words" ON violation_words
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = violation_words.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can view analytics" ON analytics_records
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = analytics_records.team_id
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can manage analytics" ON analytics_records
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE team_members.team_id = analytics_records.team_id
      AND team_members.user_id = auth.uid()
    )
  );

-- ============================================
-- Functions & Triggers
-- ============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_topics_updated_at BEFORE UPDATE ON topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_schedules_updated_at BEFORE UPDATE ON schedules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_knowledge_updated_at BEFORE UPDATE ON knowledge_articles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rules_updated_at BEFORE UPDATE ON platform_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_team_ai_settings_updated_at BEFORE UPDATE ON team_ai_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-create personal team for new users
CREATE OR REPLACE FUNCTION create_personal_team()
RETURNS TRIGGER AS $$
DECLARE
  team_slug TEXT;
  new_team_id UUID;
BEGIN
  team_slug := 'personal-' || NEW.id::text;
  
  INSERT INTO public.teams (name, slug, owner_id)
  VALUES ('个人空间', team_slug, NEW.id)
  RETURNING id INTO new_team_id;
  
  INSERT INTO public.team_members (team_id, user_id, role)
  VALUES (new_team_id, NEW.id, 'owner');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created
  AFTER INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION create_personal_team();
