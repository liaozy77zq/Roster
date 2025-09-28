@echo off
chcp 65001 >nul
title 智能排班系统 - 一键安装脚本

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║                 智能排班系统 - 一键安装程序                    ║
echo ║                      版本 v1.0.0                           ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

:: 检查Node.js是否安装
echo [1/6] 检查运行环境...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误: 未检测到Node.js，请先安装Node.js
    echo 下载地址: https://nodejs.org/
    echo.
    pause
    exit /b 1
)
echo ✅ Node.js已安装
node --version

:: 检查npm是否可用
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误: npm不可用
    pause
    exit /b 1
)
echo ✅ npm已可用
npm --version
echo.

:: 安装依赖
echo [2/6] 安装项目依赖...
npm install
if %errorlevel% neq 0 (
    echo ❌ 错误: 依赖安装失败
    pause
    exit /b 1
)
echo ✅ 依赖安装完成
echo.

:: 创建环境配置文件
echo [3/6] 创建环境配置...
if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo ✅ 已创建.env配置文件
        echo ⚠️  请编辑.env文件，填入你的智谱AI API密钥
        echo.
    ) else (
        echo ❌ 错误: 未找到.env.example模板文件
        pause
        exit /b 1
    )
) else (
    echo ✅ .env配置文件已存在
)
echo.

:: 构建前端代码
echo [4/6] 构建前端代码...
cd client
npm run build
if %errorlevel% neq 0 (
    echo ❌ 错误: 前端构建失败
    pause
    exit /b 1
)
echo ✅ 前端构建完成
cd ..
echo.

:: 创建桌面快捷方式
echo [5/6] 创建桌面快捷方式...
set "shortcut=%USERPROFILE%\Desktop\智能排班系统.lnk"
set "target=%CD%\scripts\启动系统.bat"
set "workingdir=%CD%"

if exist "scripts\启动系统.bat" (
    echo Set oWS = WScript.CreateObject("WScript.Shell") > "%temp%\create_shortcut.vbs"
    echo sLinkFile = "%shortcut%" >> "%temp%\create_shortcut.vbs"
    echo Set oLink = oWS.CreateShortcut(sLinkFile) >> "%temp%\create_shortcut.vbs"
    echo oLink.TargetPath = "%target%" >> "%temp%\create_shortcut.vbs"
    echo oLink.WorkingDirectory = "%workingdir%" >> "%temp%\create_shortcut.vbs"
    echo oLink.Description = "智能排班系统 v1.0.0" >> "%temp%\create_shortcut.vbs"
    echo oLink.IconLocation = "%target%,0" >> "%temp%\create_shortcut.vbs"
    echo oLink.Save >> "%temp%\create_shortcut.vbs"
    cscript "%temp%\create_shortcut.vbs" >nul
    del "%temp%\create_shortcut.vbs" >nul
    echo ✅ 桌面快捷方式已创建
) else (
    echo ⚠️  未找到启动脚本，跳过快捷方式创建
)
echo.

:: 完成安装
echo [6/6] 安装完成！
echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║                      安装完成！                             ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.
echo 📋 后续步骤：
echo 1. 编辑.env文件，填入你的智谱AI API密钥
echo 2. 双击桌面快捷方式或运行"启动系统.bat"
echo 3. 系统启动后，浏览器会自动打开
echo.
echo 🔗 访问地址：
echo    前端界面: http://localhost:5173
echo    后端API: http://localhost:3003
echo.
echo 📖 更多帮助请查看 DEPLOYMENT.md 文件
echo.

:: 询问是否立即启动
set /p "start_now=是否立即启动系统？(Y/n): "
if /i "%start_now%"=="n" goto:end
if /i "%start_now%"=="no" goto:end

echo.
echo 正在启动系统...
call "scripts\启动系统.bat"

:end
echo.
echo 感谢使用智能排班系统！
pause