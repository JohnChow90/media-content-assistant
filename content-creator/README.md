## 内容创作助手（Content Creator）

基于 Next.js 16 + React 19 的内容运营工具，包含热点追踪、选题规划、排期日历、运营知识库、平台规则与 AI 助手。

## 环境要求

- Node.js 20+
- npm 10+

## 本地启动

安装依赖：

```bash
npm install
```

启动开发环境：

```bash
npm run dev
```

## 质量检查（提交前）

执行 lint：

```bash
npm run lint
```

执行类型检查：

```bash
npm run type-check
```

执行完整检查（lint + type-check + build）：

```bash
npm run check
```

可选：在本地提交前手动执行快速检查：

```bash
npm run precommit
```

## 生产构建

```bash
npm run build
npm run start
```

## 常见问题

- **出现 `Unknown env config "devdir"` 提示**  
  在当前终端执行：
  ```bash
  unset npm_config_devdir
  ```

- **中文路径下 Turbopack 构建异常**  
  当前 `build` 已固定使用 `--webpack` 以确保稳定构建。
