@echo off
echo 正在修复AI配置问题...
echo.

cd /d "%~dp0"

echo 1. 停止可能运行的服务器进程...
taskkill /f /im node.exe 2>nul

echo 2. 安装服务器端dotenv包...
cd server
call npm install dotenv

echo 3. 返回根目录...
cd ..

echo 4. 测试AI连接...
call 测试AI连接.bat

echo.
echo 修复完成！请重新启动系统。
echo.
pause