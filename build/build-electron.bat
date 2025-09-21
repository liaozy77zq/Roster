@echo off
chcp 65001 >nul
title 构建Electron桌面应用

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║              构建Electron桌面应用                          ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

:: 检查是否在正确的目录
if not exist "package.json" (
    echo ❌ 错误: 未找到package.json文件
    echo 请在项目根目录运行此脚本
    pause
    exit /b 1
)

:: 检查依赖是否安装
echo [1/4] 检查依赖...
if not exist "node_modules" (
    echo 正在安装依赖...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ 错误: 依赖安装失败
        pause
        exit /b 1
    )
)
echo ✅ 依赖检查完成

:: 构建前端代码
echo [2/4] 构建前端代码...
cd client
if not exist "node_modules" (
    echo 正在安装前端依赖...
    npm install
)
npm run build
if %errorlevel% neq 0 (
    echo ❌ 错误: 前端构建失败
    pause
    exit /b 1
)
echo ✅ 前端构建完成
cd ..

:: 构建Electron应用
echo [3/4] 构建Electron应用...
npm run dist
if %errorlevel% neq 0 (
    echo ❌ 错误: Electron构建失败
    pause
    exit /b 1
)
echo ✅ Electron构建完成

:: 检查构建结果
echo [4/4] 检查构建结果...
if exist "dist" (
    echo.
    echo ╔══════════════════════════════════════════════════════════════╗
    echo ║                    构建完成！                             ║
    echo ╚══════════════════════════════════════════════════════════════╝
    echo.
    echo 📁 安装包位置: %CD%\dist\
    echo.
    dir /b dist\
    echo.
    echo 📋 安装说明:
    echo 1. 将dist目录中的安装文件复制到目标机器
    echo 2. 双击.exe文件运行安装程序
    echo 3. 按照提示完成安装
    echo 4. 首次运行前，编辑安装目录中的.env文件，填入API密钥
    echo.
) else (
    echo ❌ 错误: 未找到dist目录，构建可能失败
    pause
    exit /b 1
)

pause