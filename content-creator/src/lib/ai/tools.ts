/**
 * AI 工具定义层
 *
 * 定义所有可被 AI 调用的工具函数，符合 OpenAI Function Calling schema。
 * 工具分两类：
 * - 读取类：AI 可直接调用，系统自动执行
 * - 写入类：AI 调用后需用户确认，前端弹出确认框
 *
 * 由于数据存储在 localStorage（客户端），工具执行在客户端完成。
 * 工具定义（schema）在服务端发送给大模型。
 */

import { getTopics, createTopic, updateTopic as storeUpdateTopic, deleteTopic } from '@/lib/store/topics';
import { getHotTopics } from '@/lib/store/hot-topics';
import { getSchedules, createSchedule as storeCreateSchedule, updateSchedule, deleteSchedule } from '@/lib/store/schedules';
import { getArticles } from '@/lib/store/knowledge';
import { getRules, getViolationWords } from '@/lib/store/platform-rules';
import type { Topic, Schedule } from '@/lib/types';
import { TopicStatus, Priority } from '@/lib/constants/status';

// ─── 工具参数定义 ──────────────────────────────────────────────────────────

/** 创建选题的参数 */
export interface CreateTopicArgs {
  title: string;
  description: string;
  platform: string;
  tags?: string[];
  priority?: string;
  scheduledDate?: string;
  hotTopicId?: string;
}

/** 更新选题的参数 */
export interface UpdateTopicArgs {
  id: string;
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  platform?: string;
}

/** 创建排期的参数 */
export interface CreateScheduleArgs {
  topicId?: string;
  title: string;
  platform: string;
  date: string;
  time?: string;
  notes?: string;
}

// ─── 工具 Schema 定义（发送给大模型） ─────────────────────────────────────

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

/** 获取所有工具定义（用于发送给大模型） */
export function getToolDefinitions(): ToolDefinition[] {
  return [
    // ── 读取类工具 ──
    {
      type: 'function',
      function: {
        name: 'getTopics',
        description: '获取所有选题数据，包括选题标题、描述、状态、优先级、所属平台等信息。当用户询问当前有哪些选题、选题状态、选题进度时调用。',
        parameters: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              description: '按状态筛选（可选）：idea-创意中, draft-草稿, in_progress-进行中, review-审核中, published-已发布',
            },
            platform: {
              type: 'string',
              description: '按平台筛选（可选）：wechat-微信公众号',
            },
          },
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'getHotTopics',
        description: '获取当前各平台的热点话题数据，包括标题、摘要、来源、热度、分类等。当用户询问当前热点、热门话题时调用。',
        parameters: {
          type: 'object',
          properties: {
            platform: {
              type: 'string',
              description: '按平台筛选（可选）：weibo-微博, toutiao-头条, baidu-百度, zhihu-知乎, bilibili-B站',
            },
            category: {
              type: 'string',
              description: '按分类筛选（可选）：科技, 财经, 文化, 教育, 健康, 娱乐, 体育, 社会',
            },
            limit: {
              type: 'number',
              description: '返回数量限制（可选，默认全部）',
            },
          },
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'getSchedules',
        description: '获取内容发布排期数据，包括选题标题、发布平台、日期、时间、状态等。当用户询问排期、发布计划、什么时候发布时调用。',
        parameters: {
          type: 'object',
          properties: {
            dateFrom: {
              type: 'string',
              description: '起始日期（可选，格式 YYYY-MM-DD）',
            },
            dateTo: {
              type: 'string',
              description: '结束日期（可选，格式 YYYY-MM-DD）',
            },
            platform: {
              type: 'string',
              description: '按平台筛选（可选）',
            },
          },
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'getKnowledge',
        description: '获取运营知识库中的文章，包括标题、内容、分类、标签等。当用户询问运营技巧、知识、学习方法时调用。',
        parameters: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              description: '按分类筛选（可选）',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: '按标签筛选（可选）',
            },
          },
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'getPlatformRules',
        description: '获取各平台运营规则和违规词库。当用户询问平台规则、审核标准、违规词、内容规范时调用。',
        parameters: {
          type: 'object',
          properties: {
            platform: {
              type: 'string',
              description: '按平台筛选（可选）：wechat-微信公众号',
            },
            category: {
              type: 'string',
              description: '按分类筛选（可选）：内容规范, 审核标准, 原创保护, 广告规范, 运营技巧, 违规处罚',
            },
            query: {
              type: 'string',
              description: '搜索关键词（可选，用于搜索违规词）',
            },
          },
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'getAnalytics',
        description: '获取数据分析模块的信息。当前系统使用模拟数据，返回各平台的运营数据概览。当用户询问数据、阅读量、粉丝数、互动数据时调用。',
        parameters: {
          type: 'object',
          properties: {
            platform: {
              type: 'string',
              description: '按平台筛选（可选）',
            },
            dateFrom: {
              type: 'string',
              description: '起始日期（可选，格式 YYYY-MM-DD）',
            },
            dateTo: {
              type: 'string',
              description: '结束日期（可选，格式 YYYY-MM-DD）',
            },
          },
          required: [],
        },
      },
    },

    // ── 写入类工具（需用户确认） ──
    {
      type: 'function',
      function: {
        name: 'createTopics',
        description: '创建一个或多个新选题。调用后会弹出确认框，用户确认后才真正创建。当用户要求创建选题、规划选题、生成选题时调用。一次最多创建 10 个选题。',
        parameters: {
          type: 'object',
          properties: {
            topics: {
              type: 'array',
              description: '要创建的选题列表',
              items: {
                type: 'object',
                properties: {
                  title: {
                    type: 'string',
                    description: '选题标题（必填）',
                  },
                  description: {
                    type: 'string',
                    description: '选题描述/内容方向（必填）',
                  },
                  platform: {
                    type: 'string',
                    description: '目标平台（必填）：wechat-微信公众号',
                  },
                  tags: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '选题标签（可选）',
                  },
                  priority: {
                    type: 'string',
                    description: '优先级（可选）：high-高, medium-中, low-低',
                  },
                  scheduledDate: {
                    type: 'string',
                    description: '计划发布日期（可选，格式 YYYY-MM-DD）',
                  },
                },
                required: ['title', 'description', 'platform'],
              },
            },
          },
          required: ['topics'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'updateTopic',
        description: '更新一个已有选题的状态或其他信息。调用后会弹出确认框。当用户要求修改选题状态、更新选题信息时调用。',
        parameters: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: '选题 ID（必填，从 getTopics 结果中获取）',
            },
            title: {
              type: 'string',
              description: '新标题（可选）',
            },
            description: {
              type: 'string',
              description: '新描述（可选）',
            },
            status: {
              type: 'string',
              description: '新状态（可选）：idea, draft, in_progress, review, published',
            },
            priority: {
              type: 'string',
              description: '新优先级（可选）：high, medium, low',
            },
          },
          required: ['id'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'createSchedule',
        description: '创建一个发布排期。调用后会弹出确认框。当用户要求安排发布、添加排期、设置发布时间时调用。',
        parameters: {
          type: 'object',
          properties: {
            topicId: {
              type: 'string',
              description: '关联的选题 ID（可选，从 getTopics 结果中获取）',
            },
            title: {
              type: 'string',
              description: '排期标题（必填）',
            },
            platform: {
              type: 'string',
              description: '发布平台（必填）',
            },
            date: {
              type: 'string',
              description: '发布日期（必填，格式 YYYY-MM-DD）',
            },
            time: {
              type: 'string',
              description: '发布时间（可选，格式 HH:mm）',
            },
            notes: {
              type: 'string',
              description: '备注（可选）',
            },
          },
          required: ['title', 'platform', 'date'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'deleteTopic',
        description: '删除一个选题。调用后会弹出确认框。当用户要求删除选题、移除选题时调用。',
        parameters: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: '要删除的选题 ID（必填，从 getTopics 结果中获取）',
            },
          },
          required: ['id'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'updateSchedule',
        description: '更新一个已有排期的信息，如修改日期、时间、状态等。调用后会弹出确认框。当用户要求修改排期、调整发布时间时调用。',
        parameters: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: '排期 ID（必填，从 getSchedules 结果中获取）',
            },
            title: {
              type: 'string',
              description: '新标题（可选）',
            },
            date: {
              type: 'string',
              description: '新日期（可选，格式 YYYY-MM-DD）',
            },
            time: {
              type: 'string',
              description: '新时间（可选，格式 HH:mm）',
            },
            status: {
              type: 'string',
              description: '新状态（可选）：pending-待发布, published-已发布, cancelled-已取消',
            },
            notes: {
              type: 'string',
              description: '新备注（可选）',
            },
          },
          required: ['id'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'deleteSchedule',
        description: '删除一个排期。调用后会弹出确认框。当用户要求删除排期、取消排期时调用。',
        parameters: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: '要删除的排期 ID（必填，从 getSchedules 结果中获取）',
            },
          },
          required: ['id'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'getCurrentPageContext',
        description: '获取用户当前所在页面的上下文信息，包括页面名称、当前模块的数据等。当不确定用户在哪里操作时调用。',
        parameters: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
    },
  ];
}

/** 获取指定名称的工具定义 */
export function getToolByName(name: string): ToolDefinition | undefined {
  return getToolDefinitions().find((t) => t.function.name === name);
}

// ─── 工具名称分类 ──────────────────────────────────────────────────────────

/** 需要用户确认的写入类工具 */
const WRITE_TOOLS = new Set(['createTopics', 'updateTopic', 'createSchedule', 'deleteTopic', 'updateSchedule', 'deleteSchedule']);

/** 判断工具是否需要用户确认 */
export function isWriteTool(toolName: string): boolean {
  return WRITE_TOOLS.has(toolName);
}

// ─── 客户端工具执行器 ──────────────────────────────────────────────────────

/** 工具执行结果 */
export interface ToolExecutionResult {
  success: boolean;
  data?: unknown;
  error?: string;
  /** 是否需要用户确认（写入类工具） */
  requiresConfirmation?: boolean;
  /** 待确认的数据（写入类工具） */
  pendingData?: unknown;
}

/** 在客户端执行工具（读取 localStorage 数据） */
export async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<ToolExecutionResult> {
  try {
    switch (toolName) {
      case 'getTopics': {
        const topics = getTopics();
        const { status, platform } = args;
        let filtered = topics;
        if (status) filtered = filtered.filter((t) => t.status === status);
        if (platform) filtered = filtered.filter((t) => t.platform === platform);
        return {
          success: true,
          data: {
            topics: filtered,
            total: filtered.length,
            totalCount: topics.length,
          },
        };
      }

      case 'getHotTopics': {
        const hotTopics = getHotTopics();
        const { platform, category, limit } = args;
        let filtered = hotTopics;
        if (platform) filtered = filtered.filter((t) => t.platform === platform);
        if (category) filtered = filtered.filter((t) => t.category === category);
        if (limit) filtered = filtered.slice(0, Number(limit));
        return {
          success: true,
          data: {
            hotTopics: filtered,
            total: filtered.length,
          },
        };
      }

      case 'getSchedules': {
        const schedules = getSchedules();
        const { dateFrom, dateTo, platform } = args;
        let filtered = schedules;
        if (dateFrom) filtered = filtered.filter((s) => s.date >= dateFrom);
        if (dateTo) filtered = filtered.filter((s) => s.date <= dateTo);
        if (platform) filtered = filtered.filter((s) => s.platform === platform);
        return {
          success: true,
          data: {
            schedules: filtered,
            total: filtered.length,
          },
        };
      }

      case 'getKnowledge': {
        const articles = getArticles(args as { category?: string });
        return {
          success: true,
          data: {
            articles,
            total: articles.length,
          },
        };
      }

      case 'getPlatformRules': {
        const { platform, category, query } = args;
        if (query) {
          const words = getViolationWords({ platform: platform as string });
          const filtered = words.filter(
            (w) =>
              w.word.toLowerCase().includes(String(query).toLowerCase()) ||
              w.description.toLowerCase().includes(String(query).toLowerCase()),
          );
          return { success: true, data: { violationWords: filtered, total: filtered.length } };
        }
        const rules = getRules({ platform: platform as string, category: category as string });
        return {
          success: true,
          data: {
            rules,
            total: rules.length,
          },
        };
      }

      case 'getAnalytics': {
        // 当前使用模拟数据
        return {
          success: true,
          data: {
            message: '当前数据分析模块使用模拟数据。接入真实平台 API 后可获取真实阅读量、粉丝数、互动数据等。',
            simulatedData: {
              platforms: ['微信公众号'],
              note: '请在系统设置中配置微信公众号 API 以获取真实数据。当前仅支持微信公众号平台。',
            },
          },
        };
      }

      case 'getCurrentPageContext': {
        return {
          success: true,
          data: {
            message: '页面上下文由前端自动注入，无需调用此工具。请直接使用系统提供的上下文数据。',
          },
        };
      }

      // ── 写入类工具（需要确认） ──
      case 'createTopics': {
        const { topics } = args;
        if (!topics || !Array.isArray(topics) || topics.length === 0) {
          return { success: false, error: '选题列表不能为空' };
        }
        return {
          success: true,
          requiresConfirmation: true,
          pendingData: {
            type: 'createTopics',
            topics: topics as CreateTopicArgs[],
          },
        };
      }

      case 'updateTopic': {
        const { id } = args;
        if (!id) {
          return { success: false, error: '选题 ID 不能为空' };
        }
        return {
          success: true,
          requiresConfirmation: true,
          pendingData: {
            type: 'updateTopic',
            id: id as string,
            updates: args as Partial<Topic>,
          },
        };
      }

      case 'createSchedule': {
        const { title, platform, date } = args;
        if (!title || !platform || !date) {
          return { success: false, error: '标题、平台和日期为必填项' };
        }
        return {
          success: true,
          requiresConfirmation: true,
          pendingData: {
            type: 'createSchedule',
            schedule: args as unknown as CreateScheduleArgs,
          },
        };
      }

      case 'deleteTopic': {
        const { id } = args;
        if (!id) {
          return { success: false, error: '选题 ID 不能为空' };
        }
        return {
          success: true,
          requiresConfirmation: true,
          pendingData: {
            type: 'deleteTopic',
            id: id as string,
          },
        };
      }

      case 'updateSchedule': {
        const { id } = args;
        if (!id) {
          return { success: false, error: '排期 ID 不能为空' };
        }
        return {
          success: true,
          requiresConfirmation: true,
          pendingData: {
            type: 'updateSchedule',
            id: id as string,
            updates: args,
          },
        };
      }

      case 'deleteSchedule': {
        const { id } = args;
        if (!id) {
          return { success: false, error: '排期 ID 不能为空' };
        }
        return {
          success: true,
          requiresConfirmation: true,
          pendingData: {
            type: 'deleteSchedule',
            id: id as string,
          },
        };
      }

      default:
        return { success: false, error: `未知工具: ${toolName}` };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '工具执行失败',
    };
  }
}

/** 确认并执行写入操作 */
export function confirmAndExecute(
  pendingData: Record<string, unknown> & { type: string },
): ToolExecutionResult {
  try {
    switch (pendingData.type) {
      case 'createTopics': {
        const { topics } = pendingData;
        const created: Topic[] = [];
        for (const topic of topics as CreateTopicArgs[]) {
          const newTopic = createTopic({
            title: topic.title,
            description: topic.description || '',
            platform: topic.platform || 'wechat',
            status: 'idea' as TopicStatus,
            priority: (topic.priority as Topic['priority']) || 'medium',
            tags: topic.tags || [],
            hotTopicId: topic.hotTopicId,
            content: '',
            scheduledDate: topic.scheduledDate,
          });
          created.push(newTopic);
        }
        return { success: true, data: { created, count: created.length } };
      }

      case 'updateTopic': {
        const { id, updates } = pendingData;
        const updated = storeUpdateTopic(id as string, updates as Partial<Topic>);
        if (!updated) {
          return { success: false, error: '选题不存在' };
        }
        return { success: true, data: { updated } };
      }

      case 'createSchedule': {
        const { schedule } = pendingData;
        const { topicId, title, platform, date, time, notes } = schedule as CreateScheduleArgs;
        const newSchedule = storeCreateSchedule({
          topicId: topicId || '',
          title,
          platform,
          date,
          time: time || '09:00',
          status: 'pending',
          notes: notes || '',
        });
        return { success: true, data: { schedule: newSchedule } };
      }

      case 'deleteTopic': {
        const { id } = pendingData;
        const remaining = deleteTopic(id as string);
        return { success: true, data: { deleted: true, remainingCount: remaining.length } };
      }

      case 'updateSchedule': {
        const { id, updates } = pendingData;
        const updated = updateSchedule(id as string, updates as Partial<Schedule>);
        if (!updated) {
          return { success: false, error: '排期不存在' };
        }
        return { success: true, data: { updated } };
      }

      case 'deleteSchedule': {
        const { id } = pendingData;
        const remaining = deleteSchedule(id as string);
        return { success: true, data: { deleted: true, remainingCount: remaining.length } };
      }

      default:
        return { success: false, error: '未知的操作类型' };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '操作执行失败',
    };
  }
}
