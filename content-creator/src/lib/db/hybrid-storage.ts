import { useAuth } from '@/lib/supabase/auth-context';
import { topicsRepository, schedulesRepository } from '@/lib/db/repository';
import * as localTopics from '@/lib/store/topics';
import * as localSchedules from '@/lib/store/schedules';
import type { Topic, Schedule } from '@/lib/supabase/database.types';
import type { TopicStatus, Priority } from '@/lib/constants/status';

type LocalTopic = {
  id: string;
  title: string;
  description: string;
  status: TopicStatus;
  priority: Priority;
  platform: string;
  tags: string[];
  hotTopicId?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  scheduledDate?: string;
};

type LocalSchedule = {
  id: string;
  topicId: string;
  title: string;
  platform: string;
  date: string;
  time: string;
  status: string;
  notes: string;
};

function isDatabaseAvailable(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !!(url && key && url !== 'your-supabase-project-url');
}

function convertLocalToDbTopic(local: LocalTopic, teamId: string): Omit<Topic, 'created_by'> {
  return {
    id: local.id,
    team_id: teamId,
    title: local.title,
    description: local.description,
    content: local.content,
    status: local.status as Topic['status'],
    priority: local.priority as Topic['priority'],
    platform: local.platform,
    tags: local.tags,
    hot_topic_id: local.hotTopicId || null,
    scheduled_date: local.scheduledDate || null,
    created_at: local.createdAt,
    updated_at: local.updatedAt,
  };
}

function convertDbToLocalTopic(db: Topic): LocalTopic {
  return {
    id: db.id,
    title: db.title,
    description: db.description,
    status: db.status as TopicStatus,
    priority: db.priority as Priority,
    platform: db.platform,
    tags: db.tags || [],
    hotTopicId: db.hot_topic_id || undefined,
    content: db.content,
    createdAt: db.created_at,
    updatedAt: db.updated_at,
    scheduledDate: db.scheduled_date || undefined,
  };
}

function convertDbToLocalSchedule(db: Schedule): LocalSchedule {
  return {
    id: db.id,
    topicId: db.topic_id || '',
    title: db.title,
    platform: db.platform,
    date: db.date,
    time: db.time,
    status: db.status,
    notes: db.notes,
  };
}

export function useTopicsStorage() {
  const { team } = useAuth();
  const useDb = isDatabaseAvailable() && team;

  return {
    async getAll(filters?: { status?: TopicStatus; platform?: string }): Promise<LocalTopic[]> {
      if (useDb && team) {
        const data = await topicsRepository.getAll(team.id, filters);
        return data.map(convertDbToLocalTopic);
      }
      return localTopics.getTopics();
    },

    async getById(id: string): Promise<LocalTopic | null> {
      if (useDb && team) {
        const data = await topicsRepository.getById(id);
        return data ? convertDbToLocalTopic(data) : null;
      }
      return localTopics.getTopicById(id) || null;
    },

    async create(data: Omit<LocalTopic, 'id' | 'createdAt' | 'updatedAt'>): Promise<LocalTopic> {
      if (useDb && team) {
        const dbTopic = await topicsRepository.create({
          team_id: team.id,
          title: data.title,
          description: data.description,
          content: data.content,
          status: data.status as Topic['status'],
          priority: data.priority as Topic['priority'],
          platform: data.platform,
          tags: data.tags,
          hot_topic_id: data.hotTopicId || null,
          scheduled_date: data.scheduledDate || null,
        });
        return convertDbToLocalTopic(dbTopic);
      }
      return localTopics.createTopic(data);
    },

    async update(id: string, updates: Partial<Omit<LocalTopic, 'id' | 'createdAt'>>): Promise<LocalTopic | null> {
      if (useDb && team) {
        const dbTopic = await topicsRepository.update(id, {
          title: updates.title,
          description: updates.description,
          content: updates.content,
          status: updates.status as Topic['status'],
          priority: updates.priority as Topic['priority'],
          platform: updates.platform,
          tags: updates.tags,
          scheduled_date: updates.scheduledDate || null,
        });
        return convertDbToLocalTopic(dbTopic);
      }
      return localTopics.updateTopic(id, updates) || null;
    },

    async delete(id: string): Promise<void> {
      if (useDb && team) {
        await topicsRepository.delete(id);
      } else {
        localTopics.deleteTopic(id);
      }
    },

    async getCounts(): Promise<Record<TopicStatus, number>> {
      if (useDb && team) {
        return topicsRepository.getCounts(team.id);
      }
      return localTopics.getTopicCounts();
    },
  };
}

export function useSchedulesStorage() {
  const { team } = useAuth();
  const useDb = isDatabaseAvailable() && team;

  return {
    async getAll(filters?: { dateFrom?: string; dateTo?: string; platform?: string }): Promise<LocalSchedule[]> {
      if (useDb && team) {
        const data = await schedulesRepository.getAll(team.id, filters);
        return data.map(convertDbToLocalSchedule);
      }
      return localSchedules.getSchedules();
    },

    async create(data: Omit<LocalSchedule, 'id'>): Promise<LocalSchedule> {
      if (useDb && team) {
        const dbSchedule = await schedulesRepository.create({
          team_id: team.id,
          topic_id: data.topicId || null,
          title: data.title,
          platform: data.platform,
          date: data.date,
          time: data.time,
          status: data.status as Schedule['status'],
          notes: data.notes,
        });
        return convertDbToLocalSchedule(dbSchedule);
      }
      return localSchedules.createSchedule(data);
    },

    async update(id: string, updates: Partial<Omit<LocalSchedule, 'id'>>): Promise<LocalSchedule | null> {
      if (useDb && team) {
        const dbSchedule = await schedulesRepository.update(id, {
          title: updates.title,
          platform: updates.platform,
          date: updates.date,
          time: updates.time,
          status: updates.status as Schedule['status'],
          notes: updates.notes,
        });
        return convertDbToLocalSchedule(dbSchedule);
      }
      return localSchedules.updateSchedule(id, updates) || null;
    },

    async delete(id: string): Promise<void> {
      if (useDb && team) {
        await schedulesRepository.delete(id);
      } else {
        localSchedules.deleteSchedule(id);
      }
    },
  };
}

export { isDatabaseAvailable };
