# Content Creator

`content-creator` 是 [Media Content Assistant](../README.md) 的 Next.js 主应用。

## 本地启动

```bash
npm ci
npm run dev
```

打开 <http://localhost:3000>。不配置 Supabase 时，应用自动使用浏览器本地存储。

## 验证

```bash
npm run check
npm run test:unit
```

## 配置与部署

- 环境变量：将 `.env.example` 复制为 `.env.local`
- 数据库 Schema：[`supabase/schema.sql`](supabase/schema.sql)
- 数据库配置：[`supabase/SETUP.md`](supabase/SETUP.md)
- 完整项目说明：[根目录 README](../README.md)
- 部署指南：[`../DEPLOYMENT.md`](../DEPLOYMENT.md)

> 不要提交 `.env.local` 或任何真实 API Key、AppSecret、Cookie 与用户数据。
