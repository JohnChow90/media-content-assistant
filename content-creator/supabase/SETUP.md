# MemFire Cloud 数据库集成设置指南

## 为什么选择 MemFire Cloud

- 🇨🇳 **国内服务器**，访问速度快且稳定
- 🔄 **完全兼容 Supabase SDK**，代码无需改动
- 🆓 **免费额度**，小团队够用
- 🔐 **内置用户认证**，支持邮箱/手机号登录
- 🚀 **自动生成 API**，无需手写 CRUD

---

## 1. 创建 MemFire Cloud 项目

1. 访问 [https://memfiredb.com](https://memfiredb.com)
2. 点击右上角「注册/登录」
3. 进入控制台后，点击「创建应用」
4. 填写应用信息：
   - **应用名称**: media-content-assistant (或你喜欢的名称)
   - **应用类型**: 选择「云数据库」
5. 等待应用创建完成（约 1 分钟）

## 2. 获取 API 密钥

1. 进入应用后，点击左侧菜单「设置」→「API 设置」
2. 复制以下信息：
   - **API URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (如有)

> 💡 MemFire Cloud 完全兼容 Supabase 的 API，所以环境变量名称保持不变

## 3. 配置环境变量

在 `content-creator/` 目录下创建 `.env.local` 文件：

```env
# MemFire Cloud 配置 (兼容 Supabase SDK)
NEXT_PUBLIC_SUPABASE_URL=https://your-app-id.memfiredb.com
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 4. 执行数据库迁移

### 方式一：SQL 编辑器（推荐）

1. 在 MemFire Cloud 控制台，点击左侧「SQL 编辑器」
2. 点击「新建查询」
3. 复制 `supabase/schema.sql` 的全部内容并粘贴
4. 点击「执行」

### 方式二：本地执行

```bash
# 安装 MemFire CLI (可选)
npm install -g @memfire/cli

# 连接数据库并执行
memfire sql --file supabase/schema.sql
```

## 5. 配置认证

1. 在控制台点击「认证」→「登录方式」
2. 启用「邮箱登录」（默认已启用）
3. (可选) 启用「手机号登录」或第三方登录

### 配置邮件模板

1. 点击「认证」→「邮件模板」
2. 自定义以下模板：
   - 确认注册邮件
   - 重置密码邮件
   - 邀请成员邮件

## 6. 重启开发服务器

```bash
cd content-creator
npm run dev
```

## 7. 测试

1. 访问 http://localhost:3000/register
2. 注册一个新账号
3. 检查邮箱确认邮件
4. 登录系统

---

## 文件结构

```
content-creator/
├── supabase/
│   ├── schema.sql          # 数据库 Schema
│   └── SETUP.md            # 本指南
├── src/
│   ├── lib/
│   │   └── supabase/
│   │       ├── client.ts       # 浏览器客户端
│   │       ├── server.ts       # 服务端客户端
│   │       ├── middleware.ts   # 认证中间件
│   │       ├── auth-context.tsx # 认证上下文
│   │       ├── database.types.ts # 类型定义
│   │       └── index.ts        # 导出入口
│   ├── app/
│   │   ├── login/page.tsx      # 登录页
│   │   ├── register/page.tsx   # 注册页
│   │   └── middleware.ts       # Next.js 中间件
│   └── components/ui/
│       └── label.tsx           # Label 组件
└── .env.local              # 环境变量 (不提交到 Git)
```

---

## 数据库 Schema 概览

```
┌─────────────────┐     ┌─────────────────┐
│    profiles     │     │      teams      │
│  (用户资料)      │     │    (团队)       │
└────────┬────────┘     └────────┬────────┘
         │                       │
         │  ┌─────────────────┐  │
         └──│  team_members   │──┘
            │  (团队成员)      │
            └────────┬────────┘
                     │
    ┌────────────────┼────────────────┐
    │                │                │
┌───▼───┐      ┌─────▼─────┐    ┌─────▼─────┐
│topics │      │ schedules │    │knowledge  │
│(选题) │      │  (排期)   │    │ (知识库)  │
└───────┘      └───────────┘    └───────────┘
```

### 表说明

| 表名 | 说明 | 关联 |
|------|------|------|
| `profiles` | 用户资料 | 1:1 关联 auth.users |
| `teams` | 团队 | - |
| `team_members` | 团队成员 | 多对多关联 users/teams |
| `topics` | 选题规划 | 属于团队 |
| `schedules` | 排期日历 | 属于团队，可关联选题 |
| `hot_topics` | 热点话题 | 属于团队 |
| `knowledge_articles` | 运营宝典 | 属于团队 |
| `platform_rules` | 平台规则 | 属于团队 |
| `violation_words` | 违规词库 | 属于团队 |
| `analytics_records` | 数据分析 | 属于团队 |

---

## 注意事项

- `.env.local` 文件已添加到 `.gitignore`，不会提交到 Git
- `service_role_key` 拥有完全权限，切勿泄露
- RLS 策略确保用户只能访问自己团队的数据
- MemFire Cloud 免费版有并发连接数限制，小团队够用

---

## 常见问题

### Q: MemFire Cloud 和 Supabase 有什么区别？

A: MemFire Cloud 是国产的 Supabase 替代品，API 完全兼容，主要区别：
- 服务器在国内，访问更快
- 中文界面和文档
- 国内合规，数据更安全

### Q: 免费额度够用吗？

A: 对于小团队（< 5人）完全够用。免费版包含：
- 500MB 数据库存储
- 1GB 文件存储
- 50,000 次月活请求

### Q: 如何迁移现有 localStorage 数据？

A: 后续会提供数据迁移脚本，将 localStorage 数据导入数据库。
