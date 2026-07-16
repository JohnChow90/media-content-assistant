/**
 * 分发封面图生成服务（Pro 升级版新增）
 *
 * 为小红书、头条号生成符合平台风格的封面图。
 * 复用 /api/image/generate 路由，失败不阻塞分发流程。
 */

import type { PlatformType } from './types';
import type { ImageSize } from '@/lib/types/workflow';
import {
  getXiaohongshuCoverPrompt,
  getToutiaoCoverPrompt,
} from '@/lib/ai/prompts';

export interface CoverImageResult {
  /** 图片 URL（data URL 或 http URL） */
  url: string;
  /** 修订后的 prompt（DALL-E 3 会返回） */
  revisedPrompt?: string;
  /** 错误信息（失败时） */
  error?: string;
}

/**
 * 根据平台和内容生成封面图
 *
 * @param platform 目标平台
 * @param title 文章标题
 * @param contentDigest 内容摘要（前 200 字）
 * @returns 封面图结果（含 url 或 error）
 */
export async function generatePlatformCover(
  platform: PlatformType,
  title: string,
  contentDigest: string,
): Promise<CoverImageResult> {
  // 只有小红书和头条号支持封面图
  if (platform !== 'xiaohongshu' && platform !== 'toutiao') {
    return { url: '', error: '该平台不支持封面图生成' };
  }

  // 从 localStorage 读取图片 API 配置
  // 优先用 imageApiKey/imageEndpoint/imageModel（图片专用配置）
  // 退回到主 apiKey（尝试调 OpenAI DALL-E 3）
  let imageApiKey: string | undefined;
  let imageEndpoint: string | undefined;
  let imageModel: string | undefined;

  try {
    const raw = localStorage.getItem('cc_ai_settings');
    if (raw) {
      const settings = JSON.parse(raw);
      // 图片专用配置（新增字段）
      imageApiKey = settings.imageApiKey || settings.models?.[0]?.apiKey;
      imageEndpoint = settings.imageEndpoint;
      imageModel = settings.imageModel || 'agnes-image-2.1-flash';
    }
  } catch { /* ignore */ }

  if (!imageApiKey) {
    return {
      url: '',
      error: '未配置图片生成 API Key，请在系统设置中配置',
    };
  }

  // 生成平台对应的 prompt
  const prompt =
    platform === 'xiaohongshu'
      ? getXiaohongshuCoverPrompt(title, contentDigest)
      : getToutiaoCoverPrompt(title, contentDigest);

  // 平台对应的尺寸（小红书竖版 3:4，头条号横版 16:9）
  const size: ImageSize =
    platform === 'xiaohongshu' ? 'portrait_4_3' : 'landscape_16_9';

  try {
    const response = await fetch('/api/image/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        size,
        apiKey: imageApiKey,
        endpoint: imageEndpoint,
        model: imageModel,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return {
        url: '',
        error: errData.error || `图片生成失败 (HTTP ${response.status})`,
      };
    }

    const data = await response.json();
    if (!data.success || !data.imageUrl) {
      return {
        url: '',
        error: data.error || '图片生成返回为空',
      };
    }

    return {
      url: data.imageUrl,
      revisedPrompt: data.revisedPrompt,
    };
  } catch (error) {
    return {
      url: '',
      error: (error as Error)?.message || '图片生成请求失败',
    };
  }
}
