/**
 * API 请求验证 Schema
 *
 * 使用 zod 对 API 请求体进行类型验证，确保请求数据合法后进入处理逻辑。
 */

import { z } from 'zod';

/** 聊天消息 Schema */
export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system', 'tool']),
  content: z.string().nullable().default(''),
  tool_calls: z.array(z.unknown()).optional(),
  tool_call_id: z.string().optional(),
  name: z.string().optional(),
});

/** 工具结果 Schema */
export const ToolResultSchema = z.object({
  tool_call_id: z.string().min(1, 'tool_call_id 不能为空'),
  name: z.string().min(1, 'name 不能为空'),
  result: z.string(),
});

/** AI 聊天请求 Schema */
export const ChatRequestSchema = z.object({
  messages: z
    .array(ChatMessageSchema)
    .min(1, '消息列表至少需要 1 条消息')
    .max(200, '消息列表最多 200 条'),
  model: z.string().optional(),
  provider: z.string().optional(),
  apiKey: z.string().optional(),
  endpoint: z.string().url('endpoint 必须是有效的 URL').optional().or(z.literal('')),
  systemPrompt: z.string().max(10000, '系统提示词最多 10000 字符').optional(),
  toolsEnabled: z.boolean().optional().default(false),
  toolResults: z.array(ToolResultSchema).optional(),
  pageContext: z.string().max(5000, '页面上下文最多 5000 字符').optional(),
});

/** 从 ChatRequestSchema 推导的类型 */
export type ChatRequest = z.infer<typeof ChatRequestSchema>;
