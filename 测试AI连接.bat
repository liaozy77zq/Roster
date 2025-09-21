@echo off
echo 正在测试智谱AI API连接...
echo.

cd /d "%~dp0"

node 测试AI连接.js

echo.
echo 按任意键退出...
pause > nul