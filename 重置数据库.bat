@echo off
echo 正在重置数据库...
echo.

cd /d "%~dp0"

echo 停止可能运行的服务器进程...
taskkill /f /im node.exe 2>nul

echo 等待2秒...
timeout /t 2 /nobreak > nul

echo 删除现有数据库文件...
if exist "server\data\roster.db" (
    del /f /q "server\data\roster.db"
    echo 数据库文件已删除
) else (
    echo 数据库文件不存在
)

echo 创建data目录（如果不存在）...
if not exist "server\data" (
    mkdir server\data
)

echo.
echo 数据库重置完成！
echo 请重新启动系统。
echo.
pause