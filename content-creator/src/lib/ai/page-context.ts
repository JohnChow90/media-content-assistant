/**
 * 页面上下文映射
 * 将路由路径映射为 AI 可理解的页面描述和结构化数据
 */

import { getTopics } from '@/lib/store/topics';
import { getHotTopics } from '@/lib/store/hot-topics';
import { getSchedules } from '@/lib/store/schedules';
import { getArticles } from '@/lib/store/knowledge';
import { getRules } from '@/lib/store/platform-rules';

const PAGE_CONTEXT_MAP: Record<string, { description: string; dataKey: string }> = {
  '/': { description: '首页仪表盘，展示数据概览和运营统计', dataKey: 'analytics' },
  '/dashboard': { description: '首页仪表盘，展示数据概览和运营统计', dataKey: 'analytics' },
  '/topics': { description: '选题规划页面，可创建/编辑/删除选题，支持看板和列表两种视图', dataKey: 'topics' },
  '/hot-topics': { description: '热点追踪页面，查看各平台热点话题，选择热点可生成选题', dataKey: 'hotTopics' },
  '/calendar': { description: '排期日历页面，管理内容发布排期，支持按周滚动查看', dataKey: 'schedules' },
  '/platform-rules': { description: '平台规则页面，查看各平台运营规则和违规词库', dataKey: 'rules' },
  '/knowledge': { description: '运营知识库页面，查看和学习运营相关的文章和技巧', dataKey: 'knowledge' },
  '/settings': { description: '系统设置页面，配置 AI 模型、平台 API 等', dataKey: 'none' },
};

/** 获取当前页面的上下文（描述 + 相关数据摘要） */
export function getPageContext(pathname: string): string {
  // 处理动态路由（如 /knowledge/[id]）
  for (const [pattern, ctx] of Object.entries(PAGE_CONTEXT_MAP)) {
    if (pathname === pattern) {
      return ctx.description;
    }
    if (pattern.includes('[') && pathname.startsWith(pattern.split('[')[0])) {
      return ctx.description;
    }
  }
  return `未知页面（${pathname}）`;
}

/** 获取当前页面的结构化数据（JSON 字符串，用于注入到 API 请求中） */
export function getPageContextData(pathname: string): string | undefined {
  for (const [pattern, ctx] of Object.entries(PAGE_CONTEXT_MAP)) {
    if (pathname === pattern || (pattern.includes('[') && pathname.startsWith(pattern.split('[')[0]))) {
      switch (ctx.dataKey) {
        case 'topics': {
          const topics = getTopics();
          if (topics.length === 0) return undefined;
          return JSON.stringify({
            context: '用户当前在选题规划页面，以下是当前所有选题：',
            topics: topics.map((t) => ({
              id: t.id,
              title: t.title,
              status: t.status,
              platform: t.platform,
              priority: t.priority,
            })),
          });
        }
        case 'hotTopics': {
          const hotTopics = getHotTopics();
          if (hotTopics.length === 0) return undefined;
          return JSON.stringify({
            context: '用户当前在热点追踪页面，以下是当前热点话题：',
            hotTopics: hotTopics.slice(0, 10).map((t) => ({
              title: t.title,
              platform: t.platform,
              category: t.category,
              heat: t.heat,
            })),
          });
        }
        case 'schedules': {
          const schedules = getSchedules();
          if (schedules.length === 0) return undefined;
          return JSON.stringify({
            context: '用户当前在排期日历页面，以下是当前排期：',
            schedules: schedules.map((s) => ({
              title: s.title,
              platform: s.platform,
              date: s.date,
              time: s.time,
              status: s.status,
            })),
          });
        }
        case 'knowledge': {
          const articles = getArticles();
          if (articles.length === 0) return undefined;
          return JSON.stringify({
            context: '用户当前在运营知识库页面，以下是知识库文章列表：',
            articles: articles.slice(0, 5).map((a) => ({
              title: a.title,
              category: a.category,
            })),
          });
        }
        case 'rules': {
          const rules = getRules();
          if (rules.length === 0) return undefined;
          return JSON.stringify({
            context: '用户当前在平台规则页面，以下是平台规则列表：',
            rules: rules.map((r) => ({
              title: r.title,
              platform: r.platform,
              category: r.category,
            })),
          });
        }
        default:
          return undefined;
      }
    }
  }
  return undefined;
}
