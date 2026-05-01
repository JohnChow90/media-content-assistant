# 部署指南

## 🚀 快速部署

### 前置要求

确保服务器已安装：
- Node.js 20+
- npm 10+
- PM2 (进程管理器)
- Git

---

## 方案一：手动部署（简单直接）

### 1. 本地推送代码

```bash
# 推送最新代码到远程仓库
git push origin master:main
```

### 2. SSH 连接服务器

```bash
# 登录服务器
ssh your-username@your-server-ip

# 进入项目目录
cd /path/to/your/project
```

### 3. 拉取并更新

```bash
# 拉取最新代码
git pull origin main

# 进入项目目录
cd content-creator

# 安装依赖
npm ci

# 构建生产版本
npm run build

# 重启应用
pm2 restart content-creator

# 或首次启动
pm2 start ecosystem.config.cjs

# 查看日志确认
pm2 logs content-creator --lines 100
```

---

## 方案二：自动化部署（推荐）

使用 GitHub Actions 自动部署。

### 步骤 1：配置 GitHub Secrets

在 GitHub 仓库的 `Settings > Secrets and variables > Actions` 中添加以下 secrets：

| Secret 名称 | 说明 | 示例 |
|-----------|-----|------|
| `SERVER_HOST` | 服务器 IP 地址 | `123.45.67.89` |
| `SERVER_USER` | 服务器用户名 | `root` 或 `ubuntu` |
| `SSH_PRIVATE_KEY` | SSH 私钥内容 | `-----BEGIN OPENSSH PRIVATE KEY-----...` |
| `SERVER_PORT` | SSH 端口（可选，默认 22） | `22` |
| `PROJECT_PATH` | 服务器上的项目路径 | `/var/www/content-creator` |

### 步骤 2：生成 SSH Key（如果还没有）

```bash
# 在本地生成 SSH Key（不要设置密码）
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/github_deploy

# 复制公钥到服务器
ssh-copy-id -i ~/.ssh/github_deploy.pub your-user@your-server

# 复制私钥内容（用于 GitHub Secrets）
cat ~/.ssh/github_deploy  # 复制完整内容
```

### 步骤 3：推送部署配置

```bash
git add .github/workflows/deploy.yml
git commit -m "chore: add automated deployment workflow"
git push origin master:main
```

### 步骤 4：触发部署

每次推送到 `main` 分支会自动触发部署，或在 GitHub Actions 页面手动触发。

---

## 方案三：Docker 部署（更干净）

### 创建 Dockerfile

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]
```

### 构建和运行

```bash
# 构建镜像
docker build -t content-creator .

# 运行容器
docker run -d \
  --name content-creator \
  -p 3000:3000 \
  -v $(pwd)/.env.local:/app/.env.local \
  --restart unless-stopped \
  content-creator
```

---

## 📊 PM2 常用命令

```bash
# 启动应用
pm2 start ecosystem.config.cjs

# 查看状态
pm2 status

# 查看日志
pm2 logs content-creator
pm2 logs content-creator --lines 100  # 查看最后100行
pm2 logs content-creator --err        # 只看错误日志

# 重启
pm2 restart content-creator

# 停止
pm2 stop content-creator

# 删除
pm2 delete content-creator

# 监控
pm2 monit

# 开机自启
pm2 startup
pm2 save
```

---

## 🔧 服务器首次设置

如果是新服务器，按以下步骤配置：

```bash
# 1. 安装 Node.js (使用 nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20

# 2. 安装 PM2
npm install -g pm2

# 3. 克隆项目
cd /var/www
git clone https://github.com/JohnChow90/media-content-assistant.git
cd media-content-assistant

# 4. 安装依赖并构建
cd content-creator
npm ci
npm run build

# 5. 配置环境变量
cp .env.example .env.local
# 编辑 .env.local，填入配置

# 6. 启动应用
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup  # 按照提示执行输出的命令
```

---

## ⚠️ 注意事项

1. **环境变量**：确保服务器上有正确的 `.env.local` 文件
2. **日志目录**：确保 `content-creator/logs` 目录存在且有写入权限
3. **端口**：确保 3000 端口开放（或使用反向代理如 Nginx）
4. **防火墙**：配置防火墙允许相应端口访问

---

## 📝 快速部署脚本

在服务器上创建 `deploy.sh`：

```bash
#!/bin/bash
set -e

PROJECT_DIR="/var/www/content-creator"
cd $PROJECT_DIR

echo "🔄 Pulling latest code..."
git fetch origin main
git reset --hard origin/main

echo "📦 Installing dependencies..."
cd content-creator
npm ci

echo "🔨 Building project..."
npm run build

echo "🔄 Restarting application..."
pm2 restart content-creator

echo "✅ Deployment completed!"
pm2 logs content-creator --lines 20 --nostream
```

使用：
```bash
chmod +x deploy.sh
./deploy.sh
```
