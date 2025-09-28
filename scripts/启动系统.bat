@echo off
chcp 65001 >nul
title 智能排班系统

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║                    启动智能排班系统                         ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

echo 正在启动系统...
echo 前端地址: http://localhost:5173
echo 后端API: http://localhost:3000
echo.
echo 按 Ctrl+C 停止服务器
echo.

cd ..
npm run dev

pause