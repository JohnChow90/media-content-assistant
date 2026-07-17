/**
 * API 请求验证 Schema
 *
 * 使用 zod 对 API 请求体进行类型验证，确保请求数据合法后进入处理逻辑。
 *
 * B4 修复：
 * - endpoint 加白名单校验（防 SSRF）
 * - apiKey/content 加长度限制（防内存攻击）
 */

import { z } from 'zod';

/**
 * B4: AI endpoint 白名单
 * 仅允许已知的 AI 提供商域名，防止 SSRF 攻击。
 * 用户在设置里填的 endpoint 必须匹配这些域名之一。
 */
const ALLOWED_AI_ENDPOINT_HOSTS = [
  'api.openai.com',
  'api.deepseek.com',
  'apihub.agnes-ai.com',
  'dashscope.aliyuncs.com',
  'open.bigmodel.cn',
  'aip.baidubce.com',
  'api.moonshot.cn',
  'api.minimax.chat',
  'api.lingyiwanwu.com',
  'api.siliconflow.cn',
  'api.together.xyz',
  'api.groq.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
];

/**
 * 校验 endpoint 是否在白名单内
 * 允许 http/https，主机名必须匹配白名单（含子域名）
 */
function validateEndpoint(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_AI_ENDPOINT_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  } catch {
    return false;
  }
}

/** 聊天消息 Schema */
export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system', 'tool']),
  // B4: 单条消息内容加长度限制，防内存攻击
  content: z.string().max(100_000, '单条消息内容最多 100000 字符').nullable().default(''),
  tool_calls: z.array(z.unknown()).max(50, 'tool_calls 最多 50 个').optional(),
  tool_call_id: z.string().max(200).optional(),
  name: z.string().max(100).optional(),
});

/** 工具结果 Schema */
export const ToolResultSchema = z.object({
  tool_call_id: z.string().min(1, 'tool_call_id 不能为空').max(200),
  name: z.string().min(1, 'name 不能为空').max(100),
  result: z.string().max(100_000, '工具结果最多 100000 字符'),
});

/** AI 聊天请求 Schema */
export const ChatRequestSchema = z.object({
  messages: z
    .array(ChatMessageSchema)
    .min(1, '消息列表至少需要 1 条消息')
    .max(200, '消息列表最多 200 条'),
  model: z.string().max(200).optional(),
  provider: z.string().max(100).optional(),
  // B4: apiKey 加长度限制
  apiKey: z.string().min(10, 'apiKey 至少 10 个字符').max(500, 'apiKey 最多 500 字符').optional(),
  // B4: endpoint 白名单校验（防 SSRF）
  endpoint: z
    .string()
    .url('endpoint 必须是有效的 URL')
    .max(500, 'endpoint 最多 500 字符')
    .refine(validateEndpoint, 'endpoint 不在允许的 AI 服务商白名单内')
    .optional()
    .or(z.literal('')),
  systemPrompt: z.string().max(10000, '系统提示词最多 10000 字符').optional(),
  toolsEnabled: z.boolean().optional().default(false),
  toolResults: z.array(ToolResultSchema).max(50, 'toolResults 最多 50 个').optional(),
  pageContext: z.string().max(5000, '页面上下文最多 5000 字符').optional(),
});

/** 从 ChatRequestSchema 推导的类型 */
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

/** A1 修复：图片生成请求 Schema
 * - prompt 加长度限制（DALL-E 3 上限 4000 字符）
 * - apiKey/endpoint/model 加长度限制
 * - endpoint 由路由层用 validateEndpoint 二次校验（白名单）
 * - size/style 用枚举限制合法值（与 types/workflow.ts 的 ImageSize/ImageStyle 一致） */
export const ImageGenerateSchema = z.object({
  prompt: z.string().min(1, 'prompt 不能为空').max(4000, 'prompt 最多 4000 字符'),
  size: z.enum(['square', 'landscape_4_3', 'landscape_16_9', 'portrait_4_3']).optional(),
  style: z.enum(['realistic', 'illustration', 'minimal']).optional(),
  apiKey: z.string().min(10, 'apiKey 至少 10 个字符').max(500, 'apiKey 最多 500 字符').optional(),
  endpoint: z.string().url('endpoint 必须是有效的 URL').max(500, 'endpoint 最多 500 字符').optional().or(z.literal('')),
  model: z.string().max(200, 'model 最多 200 字符').optional(),
});

/** B12 修复：微信草稿保存请求 Schema */
export const WeChatDraftSaveSchema = z.object({
  title: z.string().min(1, 'title 不能为空').max(100, 'title 最多 100 字符'),
  content: z.string().min(1, 'content 不能为空').max(1_000_000, 'content 过长（超过 1MB）'),
  digest: z.string().max(500, 'digest 最多 500 字符').optional().default(''),
  coverImage: z.string().max(5_000_000, 'coverImage 过大（超过 5MB）').optional(),
});

/** B12 修复：微信草稿删除请求 Schema */
export const WeChatDraftDeleteSchema = z.object({
  // mediaId 格式：微信返回的 media_id 通常是字符串，长度 1-200
  mediaId: z.string().min(1, 'mediaId 不能为空').max(200, 'mediaId 格式异常'),
});

/** 导出白名单供其他模块使用 */
export { ALLOWED_AI_ENDPOINT_HOSTS, validateEndpoint };
