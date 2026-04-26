# 项目 Bug 全面检查与修复计划

## 摘要

对 content-creator 项目进行全面检查，发现以下类别的问题需要修复：

| 问题类型 | 数量 | 严重程度 |
|---------|------|---------|
| 内存泄漏 | 2 | 中 |
| Hydration 不匹配 | 3 | 中 |
| 可访问性问题 | 12+ | 中 |
| 空指针引用风险 | 4 | 低-中 |
| 其他问题 | 4 | 低 |

## 当前状态分析

### 已修复的问题
- ✅ 所有 hooks 中的 `typeof window === 'undefined'` 已使用 `useMounted` 处理
- ✅ 所有 localStorage 访问都有 SSR 保护
- ✅ `StatsCards`、`HotTopicPreview`、`RecentArticles` 组件的 hydration 问题已修复

### 待修复的问题

#### 1. 内存泄漏（优先级：高）
- `/src/lib/hooks/use-ai-chat.ts` - `streamingTimerRef` 中的 `setTimeout` 未在组件卸载时清理
- `/src/components/settings/ai-model-config.tsx` - `setTimeout` 未清理

#### 2. Hydration 不匹配
- `/src/components/ai/chat-message.tsx` - `new Date()` 在 `formatTimestamp` 中使用
- `/src/components/dashboard/trend-chart.tsx` - `new Date()` 在 useMemo 中使用

#### 3. 可访问性问题（缺少 aria-label）
- `topic-kanban.tsx` - 编辑/删除按钮
- `topic-table.tsx` - 编辑/删除按钮
- `violation-words.tsx` - 删除按钮
- `schedule-item.tsx` - 编辑/删除按钮
- `ai-model-config.tsx` - 激活/显示密码按钮
- `calendar/page.tsx` - 上一周/下一周按钮
- `article-editor.tsx` - 工具栏按钮

#### 4. 空指针引用风险
- `recent-articles.tsx` - `platform?.color` 样式问题
- `topic-table.tsx` - `PRIORITY_COLORS[topic.priority]` 可能 undefined
- `topic-status-badge.tsx` - `TOPIC_STATUS_LABELS[status]` 可能 undefined
- `article-list.tsx` - `article.content.replace()` 假设 content 是字符串

#### 5. 其他问题
- `calendar/page.tsx` - 使用 `window.confirm` 应改为 `ConfirmDialog`
- `schedule-item.tsx` - 操作按钮仅在悬停时显示，触摸设备无法访问

## 修复方案

### 修复 1：内存泄漏 - use-ai-chat.ts

**文件**：`/src/lib/hooks/use-ai-chat.ts`

**问题**：`streamingTimerRef` 中的 `setTimeout` 未在组件卸载时清理

**修复方案**：
```typescript
// 添加 useEffect 清理定时器
useEffect(() => {
  return () => {
    if (streamingTimerRef.current) {
      clearTimeout(streamingTimerRef.current);
    }
  };
}, []);
```

### 修复 2：内存泄漏 - ai-model-config.tsx

**文件**：`/src/components/settings/ai-model-config.tsx`

**问题**：第109行 `setTimeout` 未在组件卸载时清理

**修复方案**：使用 `useRef` 保存 timeout id，并在 `useEffect` 清理函数中清除

### 修复 3：Hydration - chat-message.tsx

**文件**：`/src/components/ai/chat-message.tsx`

**问题**：`formatTimestamp` 函数中使用 `new Date()` 比较日期

**修复方案**：使用 `useMounted` hook 确保日期格式化只在客户端执行

### 修复 4：Hydration - trend-chart.tsx

**文件**：`/src/components/dashboard/trend-chart.tsx`

**问题**：`new Date()` 在 useMemo 中使用

**修复方案**：使用 `useMounted` hook 或将日期生成移到 useEffect 中

### 修复 5-16：可访问性问题

为所有图标按钮添加 `aria-label` 属性：

| 文件 | 按钮功能 | aria-label |
|------|---------|------------|
| topic-kanban.tsx | 编辑 | "编辑选题" |
| topic-kanban.tsx | 删除 | "删除选题" |
| topic-table.tsx | 编辑 | "编辑选题" |
| topic-table.tsx | 删除 | "删除选题" |
| violation-words.tsx | 删除 | "删除违规词" |
| schedule-item.tsx | 编辑 | "编辑排期" |
| schedule-item.tsx | 删除 | "删除排期" |
| ai-model-config.tsx | 激活模型 | "激活模型" |
| ai-model-config.tsx | 显示/隐藏密码 | "显示API密钥" / "隐藏API密钥" |
| calendar/page.tsx | 上一周 | "上一周" |
| calendar/page.tsx | 下一周 | "下一周" |

### 修复 17：空指针防护 - article-list.tsx

**文件**：`/src/components/knowledge/article-list.tsx`

**问题**：第56行 `article.content.replace()` 假设 content 是字符串

**修复方案**：
```typescript
// 添加空值检查
const preview = (article.content || '').replace(/<[^>]*>/g, '').slice(0, 100);
```

### 修复 18：UX改进 - schedule-item.tsx

**文件**：`/src/components/calendar/schedule-item.tsx`

**问题**：操作按钮仅在悬停时显示，触摸设备无法访问

**修复方案**：将 `group-hover:opacity-100` 改为始终显示，或添加触摸设备检测

### 修复 19：确认对话框 - calendar/page.tsx

**文件**：`/src/app/(dashboard)/calendar/page.tsx`

**问题**：第111行使用 `window.confirm`

**修复方案**：使用项目中的 `ConfirmDialog` 组件替代

## 验证步骤

1. 运行 `npm run type-check` 确保无类型错误
2. 运行 `npm run lint` 确保无 lint 错误
3. 运行 `npm run dev` 启动开发服务器
4. 测试各页面功能正常，无 hydration 错误
5. 测试 AI 聊天功能，确保无内存泄漏
6. 使用屏幕阅读器测试可访问性

## 假设与决策

1. **优先级决策**：内存泄漏 > Hydration > 可访问性 > 空指针 > 其他
2. **可访问性标准**：遵循 WCAG 2.1 AA 级别
3. **不修改现有功能**：仅修复 bug，不添加新功能
