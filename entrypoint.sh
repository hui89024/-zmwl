#!/bin/bash
set -e

# 检查构建产物是否存在
if [ ! -d "dist" ]; then
  echo "Error: dist/ directory not found. Please run 'npm run build' in development environment first."
  exit 1
fi

# 获取环境变量中的端口，默认使用 3000
PORT=${PORT:-3000}
BACKEND_PORT=${BACKEND_PORT:-3001}

echo "Starting application..."
echo "Frontend will be served from dist/"
echo "Backend will run on port $BACKEND_PORT"

# 前端服务：使用 vite preview 托管静态文件
# 使用 PORT 环境变量
PORT=$PORT npm run preview &
FRONTEND_PID=$!

# 后端服务
(cd server && PORT=$BACKEND_PORT npm start) &
BACKEND_PID=$!

# 捕获终止信号，优雅关闭
cleanup() {
  echo "Shutting down services..."
  kill $FRONTEND_PID 2>/dev/null || true
  kill $BACKEND_PID 2>/dev/null || true
  exit 0
}

trap cleanup SIGTERM SIGINT

# 等待所有子进程
wait
