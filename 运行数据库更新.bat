@echo off
echo 正在运行数据库更新脚本...
echo.

cd /d "%~dp0"

node 数据库更新脚本.js

echo.
echo 更新完成，按任意键退出...
pause > nul