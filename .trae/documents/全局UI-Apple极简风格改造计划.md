# 全局 UI Apple 极简风格改造计划

## 摘要

将 content-creator 项目的全局 UI 调整为 Apple 官网风格的极简设计，同时引入真实平台 Logo、优化热点追踪卡片布局、改造排期日历为月视图 7×5 样式。

## 设计方向

**Apple 极简风格核心特征：**
- **字体**：SF Pro Display（标题）/ SF Pro Text（正文），中文使用苹方（PingFang SC）
- **色彩**：纯黑白灰为主，极少彩色点缀，大量留白
- **圆角**：大圆角（12-20px），柔和的卡片边缘
- **阴影**：极轻的投影或无投影，依靠边框和背景色区分层级
- **间距**：宽松的呼吸感，内容区域之间留有充足空间
- **动效**：流畅的过渡动画，hover 时微妙的变化
- **侧边栏**：从深色 `slate-900` 改为浅灰/白色半透明毛玻璃风格

## 当前状态分析

### 问题 1：平台 Logo
- 当前使用 lucide 图标名称字符串（`MessageCircle`、`Newspaper` 等）
- `PlatformIcon` 组件使用首字母 + 彩色圆形
- 需要引入微信公众号、头条号、百家号、企鹅号的真实 SVG Logo

### 问题 2：热点追踪卡片布局
- 当前使用 `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`
- 卡片内容密集：复选框、标题、摘要、热度、来源、分类、平台、标签、外链全部挤在一个小卡片中
- 缺乏呼吸感，内容可能重叠

### 问题 3：排期日历
- 当前为周视图（7×1），仅显示一周 7 天
- 需要改为月视图（7×5），显示完整月份

## 修改方案

### 修改 1：全局样式 - globals.css

**文件**：`src/app/globals.css`

**修改内容**：
- 更新 CSS 变量为 Apple 风格的黑白灰色系
- `--background`: 纯白 `oklch(1 0 0)` → `oklch(0.995 0 0)`（微暖白）
- `--foreground`: 深黑 `oklch(0.145 0 0)` → `oklch(0.13 0 0)`
- `--card`: 纯白 → 带极淡灰 `oklch(0.995 0 0)`
- `--border`: 更淡的边框 `oklch(0.92 0 0)` → `oklch(0.94 0 0)`
- `--muted`: 更淡 `oklch(0.97 0 0)` → `oklch(0.975 0 0)`
- `--radius`: 从 `0.625rem` 增大到 `0.75rem`（12px）
- 添加苹方字体栈：`--font-sans: "PingFang SC", -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", sans-serif`
- 添加全局过渡：`* { transition: all 0.2s cubic-bezier(0.25, 0.1, 0.25, 1); }`

### 修改 2：侧边栏 - app-sidebar.tsx

**文件**：`src/components/layout/app-sidebar.tsx`

**修改内容**：
- 从深色 `bg-slate-900` 改为浅色毛玻璃风格
- 背景：`bg-white/80 backdrop-blur-xl border-r border-black/5`
- 文字：`text-foreground/70`，激活态 `text-foreground`
- 品牌区域：去除深色背景，使用简洁的文字 Logo
- 导航项：去除 `bg-white/10` 激活态，改为 `bg-black/5 rounded-xl`
- 去除底部分割线，使用更简洁的布局
- 折叠态宽度从 `w-16` 改为 `w-[72px]`

### 修改 3：顶栏 - top-bar.tsx

**文件**：`src/components/layout/top-bar.tsx`

**修改内容**：
- 从 `bg-white` 改为 `bg-white/80 backdrop-blur-xl`
- 边框从 `border-b` 改为更淡的 `border-b border-black/5`
- 搜索框：圆角增大，背景更淡
- 去除多余装饰，保持极简

### 修改 4：Dashboard 布局 - (dashboard)/layout.tsx

**文件**：`src/app/(dashboard)/layout.tsx`

**修改内容**：
- 主内容区 padding 从 `p-6` 增大到 `p-8 lg:p-10`
- 顶栏背景改为毛玻璃 `bg-white/80 backdrop-blur-xl`
- 内容区最大宽度限制 `max-w-[1400px] mx-auto`

### 修改 5：平台 Logo - platforms.ts + platform-icon.tsx

**文件**：
- `src/lib/constants/platforms.ts`
- `src/components/shared/platform-icon.tsx`
- 新建 `src/components/icons/platform-logos.tsx`

**修改内容**：
- 创建 `platform-logos.tsx`，包含四个平台的 SVG Logo 组件：
  - 微信公众号：绿色微信图标
  - 今日头条：红色头条图标
  - 百家号：蓝色百家号图标
  - 企鹅号：橙色企鹅号图标
- 更新 `platform-icon.tsx`：使用真实 SVG Logo 替代首字母圆形
- 更新 `platforms.ts`：`icon` 字段改为引用 Logo 组件名

### 修改 6：热点追踪卡片 - topic-card.tsx + topic-list.tsx

**文件**：
- `src/components/hot-topics/topic-card.tsx`
- `src/components/hot-topics/topic-list.tsx`

**修改内容**：

**topic-list.tsx**：
- 网格从 `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4` 改为 `grid-cols-1 lg:grid-cols-2 gap-6`
- 增加卡片间距，减少每行列数，提升呼吸感

**topic-card.tsx**：
- 去除左侧复选框，改为 hover 时右侧显示勾选图标
- 标题字号从 `text-sm` 增大到 `text-base font-medium`
- 摘要行数从 `line-clamp-2` 改为 `line-clamp-1`，减少信息密度
- 热度、来源、标签等元信息简化为一行，使用更小的字号 `text-[11px]`
- 平台 Badge 使用真实 Logo 替代纯文字
- 去除外链图标（ExternalLink），减少视觉噪音
- 卡片内边距从 `p-4` 增大到 `p-5`
- 卡片 hover 效果：从 `hover:shadow-md` 改为 `hover:bg-gray-50/80`
- 选中态：从 `ring-2 ring-primary` 改为左侧 3px 彩色边框 + 淡背景

### 修改 7：排期日历 - 月视图 7×5

**文件**：
- `src/components/calendar/schedule-calendar.tsx`（重写）
- `src/components/calendar/calendar-cell.tsx`（重写）
- `src/app/(dashboard)/calendar/page.tsx`（修改导航逻辑）

**修改内容**：

**schedule-calendar.tsx**：
- 从周视图改为月视图
- 使用 `startOfMonth`、`endOfMonth`、`eachDayOfInterval`、`startOfWeek` 计算月份天数
- 补齐月初和月末的空白天数，确保始终显示 6 行 × 7 列 = 42 天（或 5 行 × 7 列 = 35 天）
- 头部：显示月份年份（如"2026年4月"），星期名称行
- 网格：`grid grid-cols-7`，每个单元格等高

**calendar-cell.tsx**：
- 单元格最小高度从 `min-h-[120px]` 改为 `min-h-[100px]`
- 日期数字更小 `text-xs`
- 今日标记：从圆形背景改为下方小圆点指示器
- 排期条目更紧凑：只显示时间和标题，截断溢出
- 非当月日期文字淡化为 `text-muted-foreground/40`

**calendar/page.tsx**：
- 导航从"上一周/下一周"改为"上一月/下一月"
- 日期标签从周范围改为月份标签（如"2026年4月"）
- "今天"按钮保留

### 修改 8：仪表盘统计卡片 - stats-cards.tsx

**文件**：`src/components/dashboard/stats-cards.tsx`

**修改内容**：
- 去除彩色图标背景（`bg-blue-50` 等），改为纯灰色 `bg-muted/50`
- 图标颜色统一为 `text-foreground/40`
- 数值字号从 `text-2xl` 改为 `text-3xl font-semibold`
- 变化百分比更简洁，去除箭头图标
- 卡片边框更淡，去除 hover 阴影

### 修改 9：仪表盘卡片组件统一风格

**文件**：
- `src/components/dashboard/hot-topic-preview.tsx`
- `src/components/dashboard/recent-articles.tsx`
- `src/components/dashboard/trend-chart.tsx`
- `src/components/dashboard/platform-comparison.tsx`

**修改内容**：
- Card 标题字号增大，描述文字更淡
- 去除多余的彩色装饰
- 排名圆形背景简化为纯数字
- 表格行间距增大

### 修改 10：移动端导航 - mobile-nav.tsx

**文件**：`src/components/layout/mobile-nav.tsx`

**修改内容**：
- 背景从 `bg-white` 改为 `bg-white/90 backdrop-blur-xl`
- 边框更淡
- Tab 图标和文字间距增大

## 文件修改清单

| 文件 | 修改类型 | 优先级 |
|------|---------|--------|
| `globals.css` | 修改 CSS 变量和字体 | 高 |
| `app-sidebar.tsx` | 重写为浅色毛玻璃风格 | 高 |
| `top-bar.tsx` | 修改为毛玻璃风格 | 高 |
| `(dashboard)/layout.tsx` | 增大 padding 和最大宽度 | 高 |
| `platform-logos.tsx` | 新建平台 SVG Logo 组件 | 高 |
| `platform-icon.tsx` | 使用真实 Logo | 高 |
| `topic-card.tsx` | 优化卡片布局和呼吸感 | 高 |
| `topic-list.tsx` | 调整网格列数和间距 | 高 |
| `schedule-calendar.tsx` | 重写为月视图 7×5 | 高 |
| `calendar-cell.tsx` | 适配月视图样式 | 高 |
| `calendar/page.tsx` | 改为月导航 | 高 |
| `stats-cards.tsx` | 简化卡片样式 | 中 |
| `hot-topic-preview.tsx` | 简化排名样式 | 中 |
| `recent-articles.tsx` | 调整表格样式 | 中 |
| `trend-chart.tsx` | 调整图表样式 | 中 |
| `platform-comparison.tsx` | 调整图表样式 | 中 |
| `mobile-nav.tsx` | 毛玻璃效果 | 低 |
| `ai-panel.tsx` | 微调面板样式 | 低 |

## 验证步骤

1. `npm run type-check` 确保无类型错误
2. `npm run lint` 确保无 lint 错误
3. `npm run dev` 启动开发服务器
4. 检查所有页面的视觉效果是否符合 Apple 极简风格
5. 检查热点追踪卡片是否有呼吸感、内容不重叠
6. 检查排期日历是否为 7×5 月视图
7. 检查四个平台 Logo 是否正确显示
8. 测试响应式布局（桌面端、平板、手机）
9. 测试侧边栏折叠/展开功能
10. 测试日历月份导航功能

## 假设与决策

1. **Logo 来源**：使用手工绘制的简化 SVG Logo，不依赖外部图片资源
2. **月视图行数**：使用 5 行 × 7 列 = 35 天（大部分月份足够），不足时自动扩展到 6 行
3. **字体**：使用系统字体栈，不引入额外字体文件，确保加载速度
4. **不修改暗色模式**：本次仅优化亮色模式，暗色模式保持不变
5. **不修改功能逻辑**：仅调整视觉样式，不改变任何业务逻辑
