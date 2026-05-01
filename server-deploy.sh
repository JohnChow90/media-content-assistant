#!/bin/bash
# 服务器端部署脚本 - 放在服务器上供 GitHub Actions 调用
set -e

# ================= 配置区域 =================
PROJECT_DIR="/var/www/media-content-assistant"  # 修改为你的实际项目路径
APP_DIR="$PROJECT_DIR/content-creator"
APP_NAME="content-creator"
# ===========================================

echo "🚀 Starting deployment at $(date)"
echo "=============================="

# 1. 进入项目目录
echo "📂 Entering project directory..."
cd $PROJECT_DIR
echo "✅ Current directory: $(pwd)"

# 2. 检查 git 状态
echo "🔍 Checking git status..."
if [ ! -d ".git" ]; then
    echo "❌ Error: Not a git repository!"
    exit 1
fi

# 3. 拉取最新代码
echo "🔄 Pulling latest code from origin/main..."
git fetch origin main
git reset --hard origin/main
echo "✅ Code pulled successfully"

# 4. 进入应用目录
cd $APP_DIR

# 5. 安装依赖
echo "📦 Installing dependencies..."
npm ci
echo "✅ Dependencies installed"

# 6. 构建项目
echo "🔨 Building Next.js application..."
npm run build
echo "✅ Build completed successfully"

# 7. 重启应用
echo "🔄 Restarting application with PM2..."

# 检查应用是否在运行
if pm2 list | grep -q "$APP_NAME"; then
    echo "ℹ️  Application is running, restarting..."
    pm2 restart $APP_NAME
else
    echo "ℹ️  Application is not running, starting..."
    pm2 start ecosystem.config.cjs
    pm2 save
fi

# 8. 验证应用状态
echo "⏳ Waiting for application to start..."
sleep 3

echo ""
echo "✅ Deployment completed at $(date)!"
echo "=============================="
echo ""
echo "📊 Application status:"
pm2 status $APP_NAME
echo ""
echo "📝 Recent logs:"
pm2 logs $APP_NAME --lines 30 --nostream --err
echo ""
