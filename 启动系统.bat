@echo off
echo 正在启动智能排班系统...
echo.

:: 检查Node.js是否安装
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误：未检测到Node.js，请先安装Node.js
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)

:: 检查是否存在.env文件
if not exist ".env" (
    echo 警告：未找到.env文件，正在创建模板文件...
    copy .env.example .env
    echo 请编辑.env文件，设置智谱AI API密钥
    echo.
)

echo 系统启动中，请稍候...
echo 前端地址：http://localhost:5173
echo 后端API：http://localhost:3000
echo.

:: 启动系统
npm start