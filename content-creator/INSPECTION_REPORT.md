# 系统巡检报告

**巡检日期**：2026-07-17
**巡检范围**：前端 SSR / 后端 API / 工作流引擎 / 存储层 / 静态检查（5 个维度并行扫描）
**项目路径**：`/Users/zhousongqiang/Documents/微信公众号运营/oa-agent/content-creator`

---

## 总览

| 级别 | 数量 | 说明 |
|------|------|------|
| 🔴 A 严重 | 13 | 必须立即修复：崩溃、数据丢失、安全漏洞 |
| 🟠 B 重要 | 18 | 影响稳定性、用户体验明显受损 |
| 🟡 C 一般 | 22 | 代码质量、潜在风险 |
| 🟢 D 建议 | 24 | 优化建议、最佳实践 |

**已确认生效的旧修复**：B4-B7 修复轮的 executeStep 重读 latestRun、executeNextStep 重置 running、save_draft 重读、retryEntireWorkflow 保留 topicId、Agnes 5 次重试、seed.ts 不清空、middleware 认证、API 路由认证、SSRF 白名单（仅 chat 路由）、data-manager 备份键清单、store-events queueMicrotask、Provider 按请求实例化。

---

## 🔴 A 级（严重：必须立即修复）

### 安全漏洞

#### A1. 图片生成路由 SSRF 漏洞
- **文件**：[api/image/generate/route.ts:36-71](src/app/api/image/generate/route.ts)、[image-generator.ts:127-186](src/lib/services/image-generator.ts)
- **问题**：客户端传入的 `endpoint` 直接透传给 `fetch`，没有 Zod schema，没有白名单校验。`validateEndpoint` 只对 `/api/ai/chat` 生效。
- **影响**：攻击者传 `endpoint: http://169.254.169.254/latest/meta-data/...` 可读云元数据、探测内网。
- **修复**：给 image/generate 新建 Zod schema + `validateEndpoint` 白名单（补充 `apihub.agnes-ai.com`、`api.openai.com`）；image-generator.ts 内部 fetch 前再加一层 `validateEndpoint`；强制 https。

#### A2. 本地模式鉴权可被非浏览器客户端绕过
- **文件**：[lib/api/auth.ts:73](src/lib/api/auth.ts)
- **问题**：本地模式只校验 `Sec-Fetch-Site`，第 73 行 `secFetchSite === null` 也放行。curl/Python/Go 等非浏览器客户端不发送该头，拿到 null 直接通过鉴权。
- **影响**：本地模式下所有 6 个 API 对公网完全开放。
- **修复**：本地模式增加 `process.env.LOCAL_API_TOKEN` 共享密钥校验；或强制 localhost-only（校验 host 头）；至少移除 `secFetchSite === null` 放行分支。

#### A3. 微信 AppSecret 明文存 localStorage
- **文件**：[platform-config.tsx:71-80](src/components/settings/platform-config.tsx)、[platforms.ts:5-26](src/lib/store/platforms.ts)、[platforms.ts:20-28](src/lib/constants/platforms.ts)
- **问题**：platform-config.tsx 让用户在客户端输入 AppSecret 并通过 `updatePlatform` 存到 localStorage（key: `cc_platforms`）。但服务端实际用 `process.env.WECHAT_APP_SECRET`，localStorage 这份是纯泄漏源。
- **影响**：任何 XSS 漏洞（如 A11）都能偷走 AppSecret = 公众号被接管。
- **修复**：敏感字段（appSecret/token/encodingAESKey）不写入 localStorage；客户端只显示掩码；编辑通过服务端 API 路由更新到 env。

#### A4. .env.local 包含真实微信密钥
- **文件**：[.env.local](.env.local)
- **问题**：包含真实 WECHAT_APP_ID 和 WECHAT_APP_SECRET。✅ .gitignore 已覆盖，未进版本库。⚠️ 本地磁盘明文存储；.env.example 未声明这两个变量。
- **修复**：立即在微信公众平台重置 AppSecret；补 .env.example 占位符；生产用密钥管理服务。

#### A5. npm 依赖 15 个漏洞（1 critical / 5 high）
- **文件**：package.json
- **问题**：
  | 包 | 级别 | 修复 |
  |---|---|---|
  | next@16.2.4 | high（11 项：中间件绕过/SSRF/缓存投毒/XSS） | 升级到 16.2.10（--force） |
  | hono | high（11 项：CSS 注入/JWT/缓存泄漏） | npm audit fix |
  | fast-uri | high（路径遍历/host 混淆） | npm audit fix |
  | ws 8.0.0-8.20.1 | high（内存泄漏/DoS） | npm audit fix |
  | @babel/core ≤7.29.0 | critical（任意文件读取） | npm audit fix |
  | ip-address ≤10.1.0 | moderate（XSS） | npm audit fix |
  | js-yaml 4.0.0-4.1.1 | moderate（DoS） | npm audit fix |
  | postcss <8.5.10 | moderate（XSS） | 随 next 升级 |
  | qs 6.11.1-6.15.1 | moderate（DoS） | npm audit fix |
  | brace-expansion 5.0.2-5.0.5 | moderate（DoS） | npm audit fix |
- **修复**：`npm audit fix` → `npm audit fix --force`（升 next）→ 回归测试。

### 数据丢失/崩溃

#### A6. generate_images step.result 存 base64 撑爆 localStorage
- **文件**：[engine.ts:336-345](src/lib/workflow/engine.ts)、[workflows.ts:62-84](src/lib/store/workflows.ts)、[image-generator.ts:381-394](src/lib/services/image-generator.ts)
- **问题**：`stepGenerateImages` 返回的 images/coverImage 都是 `data:image/png;base64,...`，engine.ts 把整个 result 写进 `cc_workflows` 数组。一张 1K Agnes 图约 200KB-1MB，3 张正文 + 1 张封面就 1-4MB，一条历史 run 就能让 5-10MB 配额爆掉。对比 drafts.ts 已经走 migrateDraftImages 把 base64 迁 IndexedDB，workflow run 完全没走。
- **影响**：`QuotaExceededError` → 后续 `updateWorkflowRun` 全失败 → 工作流卡死。
- **修复**：engine.ts:334 拿到 result 后、336 行写 step.result 前，先 `await migrateDraftImages({ coverImage, images })` 转 `idb://img_xxx`；save_draft 读取后用 `resolveImageUrl` 解析；workflow-step-card.tsx 显示也走 resolveImageUrl。

#### A7. StoreKey 类型严重不完整
- **文件**：[store-events.ts:3](src/lib/store/store-events.ts)
- **问题**：当前 `StoreKey = 'topics' | 'schedules' | 'hot-topics' | 'knowledge' | 'platform-rules' | 'chat-history' | 'drafts' | 'workflows'`，缺失 6 个：
  | Store 文件 | 期望 StoreKey | 现状 |
  |------------|--------------|------|
  | distributions.ts | distributions | 借用 'topics' |
  | analytics.ts | analytics | 完全不派发 |
  | article-stats.ts | article-stats | 完全不派发 |
  | platforms.ts | platforms | 完全不派发 |
  | user-store.ts | user-profile | 借用 'workflows' |
  | ai-settings.ts | ai-settings | 完全不派发 |
- **影响**：是 A8、B1、B2 的根因。
- **修复**：补全类型联合 + 所有 store 的写操作统一派发对应事件。

#### A8. user-store 借用 workflows 通道
- **文件**：[user-store.ts:140-151](src/lib/store/user-store.ts)
- **问题**：注释直接说明借用 'workflows' 通道（因 StoreKey 没有 'user-profile'）。用户登录/登出/激活 Pro 时，订阅 workflows 的组件被错误刷新。
- **修复**：A7 修复后改为 `emitStoreChange('user-profile')`。

#### A9. retryFromStep 重试 generate_topic 失效
- **文件**：[engine.ts:570-578](src/lib/workflow/engine.ts)
- **问题**：注释说"从热点启动且重试包含 generate_topic，清空让重新生成"，但 if 语句体里只有注释没有赋值。且条件 `stepTypes.includes('generate_topic') && !run.topicId` 写反了——跑过一遍后 topicId 已有值，`!run.topicId` 永远 false。实际行为：重试时步骤状态被重置，但 executeStep 进入 generate_topic case 看到 topicId 已存在直接 skipped。
- **修复**：改为 `if (stepTypes.includes('generate_topic') && run.hotTopicId) { resetUpdates.topicId = undefined; }`（仅从热点启动场景清空）。

### 功能缺失

#### A10. 缺失 Next.js 错误边界文件
- **文件**：src/app/ 目录
- **问题**：整个 app 目录无 error.tsx / not-found.tsx / loading.tsx / global-error.tsx。虽然 (dashboard)/layout.tsx 用了 ErrorBoundary，但根 layout 报错会白屏，无 global-error 兜底。
- **修复**：新建 `src/app/global-error.tsx`（全局）、`(dashboard)/error.tsx`、`(dashboard)/not-found.tsx`、`(dashboard)/loading.tsx`，关键动态路由单独加 error.tsx。

#### A11. XSS：dangerouslySetInnerHTML 未 sanitize
- **文件**：[wechat-drafts/page.tsx:435](src/app/(dashboard)/wechat-drafts/page.tsx)、[export-dialog.tsx:221](src/components/drafts/export-dialog.tsx)
- **问题**：微信草稿 HTML 内容和导出预览 HTML 直接 `dangerouslySetInnerHTML`，无 sanitize。草稿可能含 `<script>`、`onerror` 等危险标签。
- **修复**：引入 `isomorphic-dompurify`，渲染前 `DOMPurify.sanitize(content)`。

#### A12. 热点刷新 GET 路由无认证
- **文件**：[hot-topics/refresh/route.ts:49-64](src/app/api/hot-topics/refresh/route.ts)
- **问题**：POST 有 requireAuth，同文件 GET 完全无认证。任何未登录用户可触发 `scrapeAll()` 全平台爬取。
- **修复**：GET 改为 `GET(request: NextRequest)`，加 `requireAuth(request)`。

#### A13. 微信 access_token 并发刷新无锁
- **文件**：[wechat-server.ts:14-57](src/lib/services/wechat-server.ts)
- **问题**：`getAccessToken` 用模块级缓存，但无 inflight Promise 共享。N 个并发请求同时进入"缓存过期"分支，全部向微信发起刷新。微信"上一个 token 立即失效"语义导致雪崩。
- **修复**：
  ```ts
  let inflight: Promise<string> | null = null;
  export async function getAccessToken() {
    if (cachedToken && Date.now() < tokenExpiry) return cachedToken;
    if (inflight) return inflight;
    inflight = doRefresh().finally(() => { inflight = null; });
    return inflight;
  }
  ```

---

## 🟠 B 级（重要：影响稳定性）

### 前端层

#### B1. dashboard/page.tsx 在 useState lazy initializer 里执行副作用
- **文件**：[dashboard/page.tsx:23-28](src/app/(dashboard)/dashboard/page.tsx)
- **问题**：`useState(() => { if (typeof window !== 'undefined') seedData(); return 1; })` 违反 render 纯函数原则，StrictMode 下执行两次。
- **修复**：移到 `useEffect(() => { seedData(); }, [])`。

#### B2. ai-panel.tsx 在 render 阶段读 localStorage
- **文件**：[ai-panel.tsx:22-27](src/components/layout/ai-panel.tsx)
- **问题**：`const initialSettings = getAISettings()` 每次 render 执行，读 localStorage。SSR 返回默认值，客户端 hydration 返回用户配置，触发 mismatch。
- **修复**：参考 chat-panel.tsx，初始值用空数组，useEffect 加载。

#### B3. platform-config.tsx 在 useState 初始化里读 localStorage
- **文件**：[platform-config.tsx:23](src/components/settings/platform-config.tsx)
- **问题**：`useState(() => getPlatforms())` 同 B2。
- **修复**：用 useMounted + useEffect 加载。

#### B4. use-chat-logic.ts 在 setMessages updater 里执行副作用
- **文件**：[use-chat-logic.ts:134-161](src/app/(dashboard)/chat/_hooks/use-chat-logic.ts)
- **问题**：updater 里调 createSession + setCurrentSessionId + window.history.replaceState。StrictMode 下执行两次，创建两个 session。
- **修复**：用 useRef 缓存最新 messages，setTimeout 内直接读 ref 保存。

#### B5. use-chat-logic.ts handleRetry 在 updater 里调度 sendMessage
- **文件**：[use-chat-logic.ts:660-688](src/app/(dashboard)/chat/_hooks/use-chat-logic.ts)
- **问题**：同 B4，违反 updater 纯函数原则。
- **修复**：把 sendMessage 调度移出 updater。

#### B6. 数据 hooks 的 useMemo 依赖 filters 对象引用
- **文件**：use-hot-topics.ts、use-topics.ts、use-knowledge.ts、use-schedules.ts、use-analytics.ts
- **问题**：调用方传对象字面量，每次 render 新引用，useMemo 失效。
- **修复**：拆解 filters 为原始类型依赖，或深比较。

### API 层

#### B7. 微信 API 错误信息直接回传客户端
- **文件**：draft/save/route.ts:75-83、draft/list/route.ts:31-39、draft/delete/route.ts:38-46
- **问题**：`error.message` 直接进响应，可能含 errcode/appid/IP 提示。
- **修复**：定义错误码映射，未知错误返回通用提示。

#### B8. 缺少微信 IP 白名单兜底
- **文件**：[wechat-server.ts:48-50](src/lib/services/wechat-server.ts)
- **问题**：errcode 40164（IP 不在白名单）无专门处理，用户看不懂。
- **修复**：检测 40164 抛 WeChatIpWhitelistError，路由层返回明确指引。

#### B9. 图片生成路由无限流
- **文件**：[api/image/generate/route.ts:36](src/app/api/image/generate/route.ts)
- **问题**：按张计费的高成本接口（DALL-E 3 单张 $0.04-0.12），无 checkRateLimit。
- **修复**：单独配置更严限流（每分钟 5 次）。

#### B10. 微信/热点路由均无限流
- **文件**：draft/list、draft/save、draft/delete、hot-topics/refresh
- **问题**：除 /api/ai/chat 外没有任何路由接入 checkRateLimit。
- **修复**：requireAuth 后统一加 checkRateLimit。

#### B11. 上游 API 错误响应原文流回客户端
- **文件**：[openai.ts:80-82](src/lib/ai/openai.ts)、[image-generator.ts:195-204](src/lib/services/image-generator.ts)
- **问题**：errorText 拼进 Error message，可能含 trace id/上游服务名。
- **修复**：服务端日志保留完整 errorText，客户端只给通用提示 + traceId。

#### B12. 多数路由请求体校验不完整
- **文件**：draft/delete（mediaId 无类型/长度）、draft/save（title/digest 无长度限制）、image/generate（prompt 无长度限制、apiKey/endpoint/model 无校验）
- **修复**：统一用 Zod schema。

### 工作流层

#### B13. save_draft 完成后 ensureNotCancelled 抛错，草稿已落库但未登记
- **文件**：[engine.ts:443-456](src/lib/workflow/engine.ts)
- **问题**：stepSaveDraft 已 createDraft，但 ensureNotCancelled 抛错后 updateWorkflowRun({ draftId }) 不执行。草稿存在但工作流记录看不到。
- **修复**：把 updateWorkflowRun + updateWorkflowStep 移到 ensureNotCancelled 之前。

#### B14. retryStep 不重置后续 completed 步骤
- **文件**：[engine.ts:506-537](src/lib/workflow/engine.ts)
- **问题**：只重置当前步骤，后续 completed 步骤的 result 失效但状态保留。重跑后留下孤儿数据（新 draftId + 旧 scheduleId）。
- **修复**：和 retryFromStep 一样重置当前及之后所有步骤。

#### B15. cancelled 工作流的 running 步骤不重置
- **文件**：[engine.ts:152-167](src/lib/workflow/engine.ts)
- **问题**：executeNextStep 入口对 cancelled 直接 return，跳过 running → pending 重置。UI 显示 cancelled 的 run 但有旋转中步骤。
- **修复**：在 return 前也走重置逻辑；或 cancelWorkflow 里把 running 步骤一起置 cancelled。

### 存储层

#### B16. data-manager.ts 两处直接用 localStorage.setItem
- **文件**：[data-manager.ts:187](src/lib/store/data-manager.ts)、[data-manager.ts:371](src/lib/store/data-manager.ts)
- **问题**：绕过 setToStorage，配额不足抛未捕获 DOMException。
- **修复**：统一改用 setToStorage。

#### B17. user-store.ts 直接用 localStorage
- **文件**：[user-store.ts:132, 143, 145](src/lib/store/user-store.ts)
- **问题**：项目中唯一完全绕过 storage.ts 工具的 store 模块。
- **修复**：用 getFromStorage / setToStorage 替换。

#### B18. data-manager.ts getStorageInfo labels 缺少 cc_article_stats
- **文件**：[data-manager.ts:396-412](src/lib/store/data-manager.ts)
- **问题**：STORAGE_KEYS 已包含 cc_article_stats，但 labels 表没有，UI 显示原始 key 名。
- **修复**：补 `cc_article_stats: '文章明细统计'`。

### 静态检查

#### B19. ESLint 5 个 error 阻断 --max-warnings 0
- **文件**：
  - use-chat-logic.ts:109 — react-hooks/set-state-in-effect
  - chat-panel.tsx:69 — 同上
  - source-selector.tsx:36 — 同上
  - export-actions.tsx:46 — react-hooks/purity（render 中调 Date.now()）
  - public/sw.js:17 — @typescript-eslint/ban-ts-comment（@ts-ignore → @ts-expect-error）
- **修复**：effect 中初始化状态改用 useState 惰性初始化或 useSyncExternalStore；Date.now() 移到事件处理；@ts-ignore 改 @ts-expect-error。

#### B20. 16 个文件残留 console.log
- **文件**：data-manager.ts、service-worker-registration.tsx、4 个 API 路由、engine.ts、scraper/engine.ts、hot-topics.ts、storage/backend.ts、image-storage.ts、auth-context.tsx、error-boundary.tsx、export-button.tsx、workflow/[id]/page.tsx
- **修复**：业务调试日志删除或用 `if (process.env.NODE_ENV !== 'production')` 包裹；引入统一 logger。

---

## 🟡 C 级（一般：代码质量）

### 前端
- C1. knowledge/[id]/page.tsx:25-35 用 setTimeout 100ms 等 seedData（race condition）
- C2. topics/page.tsx:31-40 同上
- C3. chat/history/page.tsx:11-14 subscribeToStore 未按 store 名过滤
- C4. store-events.ts:16-30 useStoreChangeListener 死代码（无 useEffect、无 cleanup）
- C5. wechat-drafts/page.tsx:100-117 useEffect 重复 loadDrafts 逻辑
- C6. auth-context.tsx:29-40 useState 读 localStorage（潜在 hydration 不一致）
- C7. draft-editor.tsx:77-86 useEffect 依赖 draft 对象引用（应依赖 draft.id）

### 存储层
- C8. analytics.ts 和 article-stats.ts 完全没有 emitStoreChange
- C9. platforms.ts 和 ai-settings.ts 完全没有 emitStoreChange
- C10. distributions.ts 全部用 emitStoreChange('topics') 派发（通道错位）
- C11. data-manager.ts:324-327 手工 dispatchEvent（应由 store 自己派发）
- C12. storage/backend.ts:50-53 LocalStorageBackend.set 配额不足 console.warn 静默吞错
- C13. image-api-config.tsx:276 文案过时（仍说 base64 存 localStorage）
- C14. providers.ts:13-51 providerRegistry 死代码（未来误用会重新引入 API key 串号）

### API 层
- C15. rate-limit.ts:13 限流器单机内存 Map（Serverless 部署失效）
- C16. api/ai/chat/route.ts:36-39 限流键只用 IP（可被代理绕过、同 NAT 误伤）
- C17. wechat-server.ts access_token 拼接到 URL query（日志泄漏风险）
- C18. wechat-server.ts:155-178 deleteDraft mediaId 无格式校验
- C19. draft/save/route.ts:58-64 base64 解析逻辑脆弱（多逗号丢数据）
- C20. api/ai/chat/route.ts:79-82 mock 响应回显 userContent.slice(0, 100)
- C21. hot-topics/refresh/route.ts:16-47 scrapeAll 总超时踩 Vercel 10s

### 工作流层
- C22. image-generator.ts:188-205 对 400 业务错误也重试 5 次（浪费 API 调用）
- C23. engine.ts ensureNotCancelled 不能 abort fetch（AI 调用继续跑完）
- C24. use-publish-reminder.ts:121-127 notification.close setTimeout 未 cleanup
- C25. engine.ts:209-217 updateWorkflowRun + updateWorkflowStep 非原子
- C26. engine.ts:208-217 catch 块二次抛 QuotaExceededError

### 静态检查
- C27. 6 处未使用变量（use-chat-logic.ts:93/649/653、distribution/page.tsx:7、model-selector.tsx:24、platform-filter.tsx:8、export-actions.tsx:3）
- C28. 4 处用 `<img>` 而非 next/image
- C29. 2 处 useCallback 缺依赖
- C30. 4 处 TODO/FIXME（backend.ts、zhipu.ts、wenxin.ts、error-boundary.tsx）

---

## 🟢 D 级（建议：优化）

### 前端
- D1. 全项目未使用 next/image
- D2. app/layout.tsx 禁用用户缩放（WCAG 1.4.4 违规）
- D3. ErrorBoundary 未对接监控（Sentry TODO）
- D4. 数据 hooks mutate 模式不统一（setVersion vs useSyncExternalStore）
- D5. use-chat-logic.ts 自动保存 useEffect 缺少注释
- D6. middleware.ts matcher 排除规则过宽（未排除 /api）

### API 层
- D7. 缺全局 middleware 做认证/限流前置
- D8. 无 CORS 配置（当前同源，OK）
- D9. console.error 记录完整 error 对象可能含敏感字段
- D10. image-generator.ts 重试固定 2 秒，无指数退避
- D11. normalize.ts validateEndpoint 未作为项目硬约束
- D12. scraper/engine.ts 日志可能记录上游响应片段
- D13. wechat-server.ts:188 getDraftList 返回 any 类型

### 工作流层
- D14. engine.ts:245-249 executeStep 的 run 参数冗余
- D15. workflows.ts createWorkflowRun 无长度限制
- D16. workflow-starter.tsx:96-115 handleStart 成功跳转后未 setStarting(false)
- D17. 工作流无 cron/setInterval 后台调度（结论：无泄漏）

### 存储层
- D18. storage.ts:41 Firefox 配额错误兼容性遗漏（NS_ERROR_DOM_QUOTA_REACHED）
- D19. drafts.ts:220 clearDrafts 不清理 IndexedDB 图片
- D20. data-manager.ts:485-490 clearAllData 不清 IndexedDB 和内部状态键
- D21. db/migration.ts:246-251 clearLocalData 只清 6 个老 key
- D22. db/migration.ts:101-243 hasLocalData/migrateToDatabase key 清单与 data-manager 不一致

### 静态检查
- D23. tsconfig.json target 偏低（ES2017 → ES2020/2022）
- D24. next.config.ts 缺安全 headers（CSP/X-Frame-Options 等）
- D25. .gitignore 不完整（缺 .vscode/.idea/Thumbs.db 等）
- D26. .env.example 与实际使用环境变量不一致
- D27. vitest@^0.34.0 过旧（应升 2.x）
- D28. lucide-react@^1.8.0 版本号异常（需确认）

---

## 修复路线图

### 第 1 轮（紧急，半天）
1. **A1 + A12**：图片路由加 Zod schema + 白名单；热点 GET 加 requireAuth
2. **A6**：generate_images step.result 改为存 idb:// 引用
3. **A9**：retryFromStep 一行 if 修复
4. **A10**：新建 4 个错误边界文件
5. **A13**：access_token 加 inflight Promise 锁
6. **B9 + B10**：图片/微信/热点路由加 checkRateLimit
7. **A5**：npm audit fix + 升级 next

### 第 2 轮（本周，1-2 天）
8. **A3 + A4**：platform-config 不存敏感字段；重置 AppSecret；补 .env.example
9. **A11**：引入 DOMPurify
10. **A7 + A8 + B16-B18**：补全 StoreKey 类型；user-store/distributions 改用正确通道；统一 setToStorage；补 labels
11. **A2**：本地模式增加 localhost 限制或共享密钥
12. **B2 + B3**：ai-panel 和 platform-config 改用 useEffect

### 第 3 轮（后续迭代）
13. **B4 + B5**：重构 use-chat-logic 保存和重试逻辑
14. **B13-B15**：工作流取消/重试状态一致性
15. **B1 + B6 + C 级**：React 反模式、死代码清理
16. **B19 + B20**：修 ESLint error，清理 console.log
17. **D 级**：按节奏迭代

---

## 巡检方法说明

- **前端 SSR**：Glob 找所有 .tsx，Grep 搜 'use client' / localStorage / apiKey，Read 关键文件确认
- **后端 API**：Glob 找所有 route.ts，Read 逐个读，Grep 搜 fetch/apiKey/access_token
- **工作流引擎**：Read engine.ts/steps.ts/types.ts，Grep 搜 await/setTimeout/getWorkflowRunById
- **存储层**：Read storage.ts/data-manager.ts/seed.ts/store-events.ts，Grep 搜 cc_ 前缀和 base64/idb://
- **静态检查**：`npx tsc --noEmit` + `npx eslint . --max-warnings 0` + `npm audit` + Read 配置文件

5 个子代理并行执行，未修改任何代码。
