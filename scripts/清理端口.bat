@echo off
chcp 65001 >nul
title 智能排班系统 - 端口清理工具

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║              智能排班系统 - 端口清理工具                     ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

echo 正在清理端口占用...
echo.

:: 清理前端端口 5173
echo [1] 清理前端端口 5173...
netstat -ano | findstr ":5173" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do (
        echo 发现进程 %%a 占用端口 5173
        taskkill /F /PID %%a >nul 2>&1
        if !errorlevel! equ 0 (
            echo ✅ 进程 %%a 已终止
        ) else (
            echo ❌ 无法终止进程 %%a
        )
    )
) else (
    echo ✅ 端口 5173 未被占用
)

:: 清理后端端口 3003
echo.
echo [2] 清理后端端口 3003...
netstat -ano | findstr ":3003" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3003" ^| findstr "LISTENING"') do (
        echo 发现进程 %%a 占用端口 3003
        taskkill /F /PID %%a >nul 2>&1
        if !errorlevel! equ 0 (
            echo ✅ 进程 %%a 已终止
        ) else (
            echo ❌ 无法终止进程 %%a
        )
    )
) else (
    echo ✅ 端口 3003 未被占用
)

echo.
echo [3] 清理 Node.js 相关进程...
taskkill /F /IM node.exe >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Node.js 进程已清理
) else (
    echo ✅ 无需要清理的 Node.js 进程
)

echo.
echo ========================================
echo           端口清理完成！
echo ========================================
echo.
echo 现在可以安全地启动系统了
echo.
pause