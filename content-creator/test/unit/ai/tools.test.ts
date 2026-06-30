/**
 * tools.ts 单元测试
 *
 * 覆盖工具定义、工具分类、工具执行器、确认执行器四大模块。
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  getToolDefinitions,
  getToolByName,
  isWriteTool,
  executeTool,
  confirmAndExecute,
} from '@/lib/ai/tools';
import { createTopic } from '@/lib/store/topics';
import { createSchedule, getSchedules } from '@/lib/store/schedules';
import { TopicStatus, Priority } from '@/lib/constants/status';

// ─── 测试辅助 ────────────────────────────────────────────────────────────────

/** 清理 localStorage 并重新播种测试数据 */
function seedTestData() {
  localStorage.clear();
  createTopic({
    title: '测试选题 1',
    description: '描述 1',
    platform: 'wechat',
    status: TopicStatus.Idea,
    priority: Priority.High,
    tags: ['测试'],
    hotTopicId: undefined,
    content: '',
    scheduledDate: undefined,
  });
  createTopic({
    title: '测试选题 2',
    description: '描述 2',
    platform: 'wechat',
    status: TopicStatus.InProgress,
    priority: Priority.Medium,
    tags: ['测试'],
    hotTopicId: undefined,
    content: '',
    scheduledDate: undefined,
  });
  createSchedule({
    topicId: 'test-topic',
    title: '测试排期',
    platform: 'wechat',
    date: '2025-07-01',
    time: '09:00',
    status: 'pending',
    notes: '',
  });
}

// ─── 工具定义测试 ────────────────────────────────────────────────────────────

describe('getToolDefinitions()', () => {
  it('返回所有工具定义的列表', () => {
    const tools = getToolDefinitions();
    expect(Array.isArray(tools)).toBe(true);
    // 6 个读取工具 + 6 个写入工具 + getCurrentPageContext
    expect(tools.length).toBeGreaterThanOrEqual(12);
  });

  it('每个工具定义符合 ToolDefinition 结构', () => {
    const tools = getToolDefinitions();
    for (const tool of tools) {
      expect(tool).toHaveProperty('type', 'function');
      expect(tool).toHaveProperty('function');
      expect(tool.function).toHaveProperty('name');
      expect(tool.function).toHaveProperty('description');
      expect(tool.function).toHaveProperty('parameters');
      expect(tool.function.parameters).toHaveProperty('type', 'object');
      expect(tool.function.parameters).toHaveProperty('properties');
    }
  });

  it('每个工具的名称是唯一的', () => {
    const tools = getToolDefinitions();
    const names = tools.map((t) => t.function.name);
    const uniqueNames = new Set(names);
    expect(uniqueNames.size).toBe(names.length);
  });

  it('包含所有必需的工具', () => {
    const tools = getToolDefinitions();
    const names = tools.map((t) => t.function.name);
    expect(names).toContain('getTopics');
    expect(names).toContain('getHotTopics');
    expect(names).toContain('getSchedules');
    expect(names).toContain('getKnowledge');
    expect(names).toContain('getPlatformRules');
    expect(names).toContain('getAnalytics');
    expect(names).toContain('createTopics');
    expect(names).toContain('updateTopic');
    expect(names).toContain('createSchedule');
    expect(names).toContain('deleteTopic');
    expect(names).toContain('updateSchedule');
    expect(names).toContain('deleteSchedule');
    expect(names).toContain('getCurrentPageContext');
  });
});

// ─── getToolByName 测试 ──────────────────────────────────────────────────────

describe('getToolByName()', () => {
  it('通过名称找到已定义的工具', () => {
    const tool = getToolByName('getTopics');
    expect(tool).toBeDefined();
    expect(tool?.function.name).toBe('getTopics');
  });

  it('对于不存在的工具名返回 undefined', () => {
    const tool = getToolByName('nonExistentTool');
    expect(tool).toBeUndefined();
  });

  it('大小写敏感', () => {
    const tool = getToolByName('gettopics');
    expect(tool).toBeUndefined();
  });
});

// ─── isWriteTool 测试 ────────────────────────────────────────────────────────

describe('isWriteTool()', () => {
  it('写入类工具返回 true', () => {
    expect(isWriteTool('createTopics')).toBe(true);
    expect(isWriteTool('updateTopic')).toBe(true);
    expect(isWriteTool('createSchedule')).toBe(true);
    expect(isWriteTool('deleteTopic')).toBe(true);
    expect(isWriteTool('updateSchedule')).toBe(true);
    expect(isWriteTool('deleteSchedule')).toBe(true);
  });

  it('读取类工具返回 false', () => {
    expect(isWriteTool('getTopics')).toBe(false);
    expect(isWriteTool('getHotTopics')).toBe(false);
    expect(isWriteTool('getSchedules')).toBe(false);
    expect(isWriteTool('getKnowledge')).toBe(false);
    expect(isWriteTool('getPlatformRules')).toBe(false);
    expect(isWriteTool('getAnalytics')).toBe(false);
    expect(isWriteTool('getCurrentPageContext')).toBe(false);
  });

  it('未知工具名返回 false', () => {
    expect(isWriteTool('unknownTool')).toBe(false);
  });
});

// ─── executeTool 测试 ────────────────────────────────────────────────────────

describe('executeTool()', () => {
  beforeEach(() => {
    seedTestData();
  });

  describe('getTopics', () => {
    it('返回所有选题', async () => {
      const result = await executeTool('getTopics', {});
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      const data = result.data as { topics: unknown[]; total: number };
      expect(data.topics).toHaveLength(2);
      expect(data.total).toBe(2);
    });

    it('按状态筛选选题', async () => {
      const result = await executeTool('getTopics', { status: 'idea' });
      expect(result.success).toBe(true);
      const data = result.data as { topics: unknown[]; total: number };
      expect(data.topics).toHaveLength(1);
      expect(data.total).toBe(1);
    });

    it('按平台筛选（无匹配）', async () => {
      const result = await executeTool('getTopics', { platform: 'douyin' });
      expect(result.success).toBe(true);
      const data = result.data as { topics: unknown[]; total: number };
      expect(data.topics).toHaveLength(0);
      expect(data.total).toBe(0);
      expect((data as Record<string, unknown>).totalCount).toBe(2);
    });
  });

  describe('getHotTopics', () => {
    it('返回空列表（无 seed 数据）', async () => {
      const result = await executeTool('getHotTopics', {});
      expect(result.success).toBe(true);
      const data = result.data as { hotTopics: unknown[]; total: number };
      expect(Array.isArray(data.hotTopics)).toBe(true);
      expect(data.total).toBe(0);
    });

    it('limit 参数有效', async () => {
      const result = await executeTool('getHotTopics', { limit: 5 });
      expect(result.success).toBe(true);
    });
  });

  describe('getSchedules', () => {
    it('返回所有排期', async () => {
      const result = await executeTool('getSchedules', {});
      expect(result.success).toBe(true);
      const data = result.data as { schedules: unknown[]; total: number };
      expect(data.schedules).toHaveLength(1);
      expect(data.total).toBe(1);
    });

    it('按日期范围筛选', async () => {
      const result = await executeTool('getSchedules', { dateFrom: '2025-06-01', dateTo: '2025-06-30' });
      expect(result.success).toBe(true);
      const data = result.data as { schedules: unknown[] };
      expect(data.schedules).toHaveLength(0);
    });
  });

  describe('getKnowledge', () => {
    it('返回空列表', async () => {
      const result = await executeTool('getKnowledge', {});
      expect(result.success).toBe(true);
      const data = result.data as { articles: unknown[]; total: number };
      expect(Array.isArray(data.articles)).toBe(true);
    });
  });

  describe('getPlatformRules', () => {
    it('返回规则列表', async () => {
      const result = await executeTool('getPlatformRules', {});
      expect(result.success).toBe(true);
      const data = result.data as { rules: unknown[]; total: number };
      expect(Array.isArray(data.rules)).toBe(true);
    });
  });

  describe('createTopics（写入类 - 返回待确认）', () => {
    it('返回 requiresConfirmation: true', async () => {
      const result = await executeTool('createTopics', {
        topics: [{ title: '新选题', description: '描述', platform: 'wechat' }],
      });
      expect(result.success).toBe(true);
      expect(result.requiresConfirmation).toBe(true);
      expect(result.pendingData).toBeDefined();
    });

    it('空选题列表返回错误', async () => {
      const result = await executeTool('createTopics', { topics: [] });
      expect(result.success).toBe(false);
      expect(result.error).toContain('不能为空');
    });

    it('缺少 topics 参数返回错误', async () => {
      const result = await executeTool('createTopics', {});
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('updateTopic（写入类）', () => {
    it('缺少 ID 返回错误', async () => {
      const result = await executeTool('updateTopic', {});
      expect(result.success).toBe(false);
      expect(result.error).toContain('ID');
    });

    it('有 ID 时返回待确认', async () => {
      const result = await executeTool('updateTopic', { id: 'topic-1', status: 'draft' });
      expect(result.success).toBe(true);
      expect(result.requiresConfirmation).toBe(true);
    });
  });

  describe('deleteTopic（写入类）', () => {
    it('缺少 ID 返回错误', async () => {
      const result = await executeTool('deleteTopic', {});
      expect(result.success).toBe(false);
      expect(result.error).toContain('ID');
    });
  });

  describe('createSchedule（写入类）', () => {
    it('缺少必填字段返回错误', async () => {
      const result = await executeTool('createSchedule', { title: '标题' });
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('完整参数返回待确认', async () => {
      const result = await executeTool('createSchedule', {
        title: '新排期',
        platform: 'wechat',
        date: '2025-07-15',
      });
      expect(result.success).toBe(true);
      expect(result.requiresConfirmation).toBe(true);
    });
  });

  describe('未知工具', () => {
    it('返回错误', async () => {
      const result = await executeTool('unknownTool', {});
      expect(result.success).toBe(false);
      expect(result.error).toContain('未知工具');
    });
  });
});

// ─── confirmAndExecute 测试 ──────────────────────────────────────────────────

describe('confirmAndExecute()', () => {
  beforeEach(() => {
    seedTestData();
  });

  describe('createTopics', () => {
    it('创建新选题', () => {
      const result = confirmAndExecute({
        type: 'createTopics',
        topics: [{ title: '确认创建', description: '确认描述', platform: 'wechat' }],
      });
      expect(result.success).toBe(true);
      const data = result.data as { created: unknown[]; count: number };
      expect(data.count).toBe(1);
      expect(data.created).toHaveLength(1);
    });

    it('一次创建多个选题', () => {
      const result = confirmAndExecute({
        type: 'createTopics',
        topics: [
          { title: '选题 A', description: '描述 A', platform: 'wechat', priority: 'high' },
          { title: '选题 B', description: '描述 B', platform: 'wechat', priority: 'medium' },
          { title: '选题 C', description: '描述 C', platform: 'wechat', priority: 'low' },
        ],
      });
      expect(result.success).toBe(true);
      const data = result.data as { count: number };
      expect(data.count).toBe(3);
    });
  });

  describe('updateTopic', () => {
    it('更新已存在的选题', () => {
      // 先创建一个选题，然后更新它
      const createResult = confirmAndExecute({
        type: 'createTopics',
        topics: [{ title: '待更新', description: '原始描述', platform: 'wechat' }],
      });
      const created = (createResult.data as { created: { id: string }[] }).created;
      const topicId = created[0].id;

      const result = confirmAndExecute({
        type: 'updateTopic',
        id: topicId,
        updates: { title: '已更新标题', status: 'draft' as const },
      });
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('更新不存在的选题返回错误', () => {
      const result = confirmAndExecute({
        type: 'updateTopic',
        id: 'non-existent-id',
        updates: { title: '不会成功' },
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain('不存在');
    });
  });

  describe('createSchedule', () => {
    it('创建新排期', () => {
      const result = confirmAndExecute({
        type: 'createSchedule',
        schedule: {
          topicId: '',
          title: '确认排期',
          platform: 'wechat',
          date: '2025-07-20',
          time: '10:00',
          notes: '测试备注',
        },
      });
      expect(result.success).toBe(true);
      const data = result.data as { schedule: Record<string, unknown> };
      expect(data.schedule).toHaveProperty('id');
      expect(data.schedule).toHaveProperty('title', '确认排期');
    });
  });

  describe('deleteTopic', () => {
    it('删除已存在的选题', () => {
      const createResult = confirmAndExecute({
        type: 'createTopics',
        topics: [{ title: '待删除', description: '将被删除', platform: 'wechat' }],
      });
      const created = (createResult.data as { created: { id: string }[] }).created;
      const topicId = created[0].id;

      const result = confirmAndExecute({ type: 'deleteTopic', id: topicId });
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('deleted', true);
    });
  });

  describe('updateSchedule', () => {
    it('更新排期日期', () => {
      const schedules = getSchedules();
      const scheduleId = schedules.length > 0 ? schedules[0].id : 'sched_test';
      const result = confirmAndExecute({
        type: 'updateSchedule',
        id: scheduleId,
        updates: { date: '2025-08-01' },
      });
      expect(result.success).toBe(true);
    });
  });

  describe('deleteSchedule', () => {
    it('删除排期', () => {
      const schedules = getSchedules();
      const scheduleId = schedules.length > 0 ? schedules[0].id : 'sched_test';
      const result = confirmAndExecute({ type: 'deleteSchedule', id: scheduleId });
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('deleted', true);
    });
  });

  describe('未知类型', () => {
    it('返回错误', () => {
      const result = confirmAndExecute({ type: 'unknownType', id: 'x' });
      expect(result.success).toBe(false);
      expect(result.error).toContain('未知');
    });
  });
});
