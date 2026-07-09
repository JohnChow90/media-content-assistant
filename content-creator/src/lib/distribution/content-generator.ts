/**
 * 多平台分发 - AI 内容生成引擎
 *
 * 将微信文章原文通过 AI 适配为各平台文案风格。
 * 复用了 /api/ai/chat 的流式接口，支持并发生成。
 */

import {
  getPlatformConfig,
  type PlatformType,
  type PlatformContent,
  type PlatformStatus,
} from './types';

// ─── 获取 AI 配置 ──────────────────────────────────────────────────────────

interface AIConfig {
  activeModelId: string;
  provider: string;
  apiKey?: string;
  endpoint?: string;
  modelCode?: string;
}

function getAIConfig(): AIConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('cc_ai_settings');
    if (!raw) return null;
    const settings = JSON.parse(raw);
    const modelId = settings.activeModelId || settings.models?.[0]?.id;
    const model = settings.models?.find((m: { id: string }) => m.id === modelId);
    if (!model) return null;
    return {
      activeModelId: modelId || model.id,
      provider: model.provider || 'qwen',
      apiKey: model.apiKey,
      endpoint: model.endpoint,
      modelCode: model.modelCode || model.id,
    };
  } catch {
    return null;
  }
}

// ─── 核心生成函数 ──────────────────────────────────────────────────────────

/**
 * 为单篇文章生成单个平台适配文案（非流式，一次性返回）
 */
export async function generateForPlatform(
  sourceTitle: string,
  sourceContent: string,
  platform: PlatformType,
  signal?: AbortSignal,
): Promise<PlatformContent> {
  const config = getPlatformConfig(platform);
  if (!config) {
    return {
      platform,
      platformLabel: platform,
      content: '',
      status: 'error',
      error: `未知平台: ${platform}`,
      wordCount: 0,
      maxLength: 0,
      prompt: '',
    };
  }

  const aiConfig = getAIConfig();
  if (!aiConfig) {
    return {
      platform: config.code,
      platformLabel: config.label,
      content: '',
      status: 'error',
      error: 'AI 模型未配置，请先在系统设置中添加 AI 模型',
      wordCount: 0,
      maxLength: config.maxLength,
      prompt: config.systemPrompt,
    };
  }

  const userMessage = `请将以下文章改写成 ${config.label} 风格的文案。\n\n【文章标题】\n${sourceTitle}\n\n【文章正文】\n${sourceContent}`;

  try {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
        model: aiConfig.modelCode || aiConfig.activeModelId,
        provider: aiConfig.provider,
        apiKey: aiConfig.apiKey,
        endpoint: aiConfig.endpoint,
        systemPrompt: config.systemPrompt,
        toolsEnabled: false,
      }),
    });

    if (!response.ok) {
      let errorMsg = `API 请求失败 (${response.status})`;
      try {
        const errData = await response.json();
        errorMsg = errData.error || errorMsg;
      } catch { /* ignore */ }
      return {
        platform: config.code,
        platformLabel: config.label,
        content: '',
        status: 'error',
        error: errorMsg,
        wordCount: 0,
        maxLength: config.maxLength,
        prompt: config.systemPrompt,
      };
    }

    // 读取流式响应
    if (!response.body) {
      return {
        platform: config.code,
        platformLabel: config.label,
        content: '',
        status: 'error',
        error: '响应体为空',
        wordCount: 0,
        maxLength: config.maxLength,
        prompt: config.systemPrompt,
      };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data);
          if (parsed.content) fullContent += parsed.content;
          if (parsed.error) fullContent += `\n[错误] ${parsed.error}`;
        } catch { /* ignore */ }
      }
    }

    const trimmed = fullContent.trim();
    return {
      platform: config.code,
      platformLabel: config.label,
      content: trimmed,
      status: trimmed ? 'done' : 'error',
      error: trimmed ? undefined : '生成内容为空',
      wordCount: trimmed.length,
      maxLength: config.maxLength,
      prompt: config.systemPrompt,
    };
  } catch (error) {
    const isAbort = (error as Error)?.name === 'AbortError';
    return {
      platform: config.code,
      platformLabel: config.label,
      content: '',
      status: isAbort ? 'error' : 'error',
      error: isAbort ? '已取消' : (error as Error)?.message || '生成失败',
      wordCount: 0,
      maxLength: config.maxLength,
      prompt: config.systemPrompt,
    };
  }
}

/**
 * 为单篇文章生成所有平台文案（并发执行）
 */
export async function generateAll(
  sourceTitle: string,
  sourceContent: string,
  onProgress?: (platform: PlatformType, status: PlatformStatus, content?: string) => void,
  signal?: AbortSignal,
): Promise<PlatformContent[]> {
  const platforms: PlatformType[] = ['xiaohongshu', 'zhihu', 'video', 'douyin'];

  const results = await Promise.allSettled(
    platforms.map(async (platform) => {
      onProgress?.(platform, 'generating');
      const result = await generateForPlatform(sourceTitle, sourceContent, platform, signal);
      onProgress?.(platform, result.status, result.content);
      return result;
    }),
  );

  return results.map((r) =>
    r.status === 'fulfilled'
      ? r.value
      : {
          platform: 'xiaohongshu' as PlatformType,
          platformLabel: '未知',
          content: '',
          status: 'error' as PlatformStatus,
          error: String(r.reason),
          wordCount: 0,
          maxLength: 1000,
          prompt: '',
        },
  );
}
