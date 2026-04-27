/**
 * 页面上下文映射
 * 将路由路径映射为 AI 可理解的页面描述
 */

const PAGE_CONTEXT_MAP: Record<string, string> = {
  '/': '首页仪表盘，展示数据概览和运营统计',
  '/dashboard': '首页仪表盘，展示数据概览和运营统计',
  '/topics': '选题规划页面，可创建/编辑/删除选题，支持看板和列表两种视图',
  '/hot-topics': '热点追踪页面，查看各平台热点话题，选择热点可生成选题',
  '/calendar': '排期日历页面，管理内容发布排期，支持按周滚动查看',
  '/platform-rules': '平台规则页面，查看各平台运营规则和违规词库',
  '/knowledge': '运营知识库页面，查看和学习运营相关的文章和技巧',
  '/settings': '系统设置页面，配置 AI 模型、平台 API 等',
};

/** 获取当前页面的上下文描述 */
export function getPageContext(pathname: string): string {
  // 处理动态路由（如 /knowledge/[id]）
  for (const [pattern, description] of Object.entries(PAGE_CONTEXT_MAP)) {
    if (pathname === pattern) {
      return description;
    }
    // 匹配动态路由前缀
    if (pattern.includes('[') && pathname.startsWith(pattern.split('[')[0])) {
      return description;
    }
  }
  return `未知页面（${pathname}）`;
}
