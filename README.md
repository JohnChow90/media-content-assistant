# Media Content Assistant

[![CI](https://github.com/JohnChow90/media-content-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/JohnChow90/media-content-assistant/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)

一个面向自媒体创作者的本地优先、多平台内容运营工作台。它把热点发现、AI 选题、内容排期、知识沉淀、平台规则和智能助手放在同一套界面中，帮助个人创作者和小团队减少在多个工具之间来回切换。

## 功能

- **热点追踪**：通过 AI 汇总微博、今日头条、百度、知乎、B 站等来源的热点条目，并按平台与分类筛选。
- **AI 选题规划**：将热点一键转为选题，支持灵感、草稿、待发布、已发布等状态管理。
- **排期日历**：用日历视图管理多平台内容发布计划。
- **智能助手**：支持流式对话、页面上下文、工具调用和聊天记录，兼容 OpenAI 接口格式。
- **内容知识库**：沉淀账号运营技巧、平台资料和可复用的内容。
- **平台规则**：集中管理平台规则、违规词与创作注意事项。
- **微信公众号草稿箱**：支持获取、编辑、上传和删除公众号草稿。
- **本地优先存储**：不配置数据库也能直接试用；需要账号和团队协作时可接入 Supabase 或兼容服务。
- **多模型配置**：提供 DeepSeek、OpenAI、通义千问、Kimi、智谱 GLM、硅基流动等快捷配置，并支持任意 OpenAI 兼容接口；非兼容接口可通过 Provider 适配器扩展。

## 技术栈

- Next.js 16（App Router）
- React 19
- TypeScript 5
- Tailwind CSS 4
- shadcn/ui + Radix UI
- Zustand
- Supabase / MemFire Cloud（可选）
- Vitest

## 快速开始

环境要求：Node.js 20+、npm 10+。

```bash
git clone https://github.com/JohnChow90/media-content-assistant.git
cd media-content-assistant/content-creator
npm ci
npm run dev
```

打开 <http://localhost:3000>。未配置数据库时，应用会使用浏览器本地存储，适合快速体验和单机使用。

## 配置

### 1. 本地模式

无需创建环境变量文件，直接运行即可。数据保存在当前浏览器的 `localStorage` 中。

### 2. 云端模式

如需登录、团队空间和跨设备同步，请使用 Supabase 或兼容服务：

```bash
cp .env.example .env.local
```

在 `.env.local` 中填写：

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 云端模式必填 | Supabase / MemFire 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 云端模式必填 | 客户端匿名密钥 |
| `OPENAI_API_KEY` | 可选 | 服务端 OpenAI 默认密钥 |
| `OPENAI_BASE_URL` | 可选 | OpenAI 兼容接口地址 |
| `QWEN_BASE_URL` | 可选 | 通义千问兼容接口地址 |

然后在数据库的 SQL 编辑器中执行 [`content-creator/supabase/schema.sql`](content-creator/supabase/schema.sql)。详细步骤见 [`content-creator/supabase/SETUP.md`](content-creator/supabase/SETUP.md)。

> 应用内配置的 AI 模型和平台密钥目前保存在浏览器本地存储中。请勿在共享电脑上保存高权限密钥，也不要把 `.env.local`、平台 AppSecret 或服务端私钥提交到仓库。

### 3. 配置 AI 模型

启动应用后进入 **系统设置 → AI 模型**：

1. 选择一个服务商预设，或填写自定义接口。
2. 填写模型名称、模型代码、API Key 和接口地址。
3. 保存后设为默认模型，即可在智能助手中使用。

## 常用命令

在 `content-creator/` 目录执行：

```bash
npm run dev         # 启动开发服务器
npm run lint        # ESLint
npm run type-check  # TypeScript 类型检查
npm run test:unit   # 单元测试
npm run build       # 生产构建
npm run start       # 启动生产服务
npm run check       # lint + 类型检查 + 构建
```

## 项目结构

```text
media-content-assistant/
├── content-creator/           # Next.js 应用
│   ├── src/app/               # App Router 页面与 API
│   ├── src/components/        # 业务组件与 UI 组件
│   ├── src/lib/               # AI、存储、数据库与工具函数
│   └── supabase/              # 数据库 Schema 与配置指南
├── DEPLOYMENT.md              # PM2、Nginx、Docker 部署参考
└── nginx.conf                 # Nginx 示例配置
```

## 部署

### 生产模式

```bash
cd content-creator
npm ci
npm run build
npm run start
```

### Vercel

将仓库导入 Vercel，并把项目根目录设置为 `content-creator`，再按需配置环境变量。

### PM2 / Nginx / Docker

参考 [`DEPLOYMENT.md`](DEPLOYMENT.md)、[`content-creator/ecosystem.config.cjs`](content-creator/ecosystem.config.cjs) 和 [`nginx.conf`](nginx.conf)。

## 参与贡献

1. Fork 仓库并创建功能分支。
2. 提交前运行 `npm run check`。
3. 提交 Pull Request，并清楚说明改动目的、实现方式和验证结果。

提交代码时请勿包含真实 API Key、Cookie、平台凭据、服务器地址或用户数据。

## 免责声明

本项目用于内容创作与运营效率管理。使用热点抓取和第三方平台接口时，请遵守对应平台的服务条款、robots 规则和当地法律法规。第三方接口变化可能导致部分功能不可用。

## License

本项目基于 [MIT License](LICENSE) 开源。
