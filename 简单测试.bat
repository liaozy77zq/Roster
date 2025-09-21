@echo off
echo 正在测试环境变量...
echo.

cd /d "%~dp0"

node 简单测试.js

echo.
echo 按任意键退出...
pause > nul