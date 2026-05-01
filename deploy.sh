#!/bin/bash
# 一键部署脚本 - 在服务器上运行

set -e

# 配置
PROJECT_DIR="/var/www/content-creator"  # 修改为你的项目路径
APP_NAME="content-creator"

echo "🚀 Starting deployment..."
echo "=========================="

# 1. 进入项目目录
cd $PROJECT_DIR
echo "✅ Entered project directory: $PROJECT_DIR"

# 2. 拉取最新代码
echo "🔄 Pulling latest code from GitHub..."
git fetch origin main
git reset --hard origin/main
echo "✅ Code updated successfully"

# 3. 进入应用目录
cd content-creator

# 4. 安装依赖
echo "📦 Installing dependencies..."
npm ci
echo "✅ Dependencies installed"

# 5. 构建项目
echo "🔨 Building project..."
npm run build
echo "✅ Build completed"

# 6. 重启应用
echo "🔄 Restarting application..."
if pm2 list | grep -q $APP_NAME; then
    pm2 restart $APP_NAME
    echo "✅ Application restarted"
else
    pm2 start ecosystem.config.cjs
    echo "✅ Application started"
    pm2 save
fi

# 7. 显示状态
echo ""
echo "✅ Deployment completed successfully!"
echo "=========================="
echo ""
echo "📊 Application status:"
pm2 status $APP_NAME
echo ""
echo "📝 Recent logs:"
pm2 logs $APP_NAME --lines 20 --nostream
