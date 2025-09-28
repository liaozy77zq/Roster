@echo off
title Quick Start - Smart Roster System

echo Starting Smart Roster System...
echo.

:: Kill existing processes
taskkill /f /im node.exe 2>nul

:: Install dependencies if needed
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
)

if not exist "client\node_modules" (
    cd client
    call npm install
    cd ..
)

:: Create config if needed
if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo Config file created. Please edit .env file.
    )
)

:: Start services
echo Starting backend...
start /min "Backend" cmd /c "node server/index.js"

timeout /t 3 /nobreak >nul

echo Starting frontend...
start /min "Frontend" cmd /c "cd client && npm run dev"

timeout /t 5 /nobreak >nul

:: Open browser
echo Opening browser...
start http://localhost:5173

echo.
echo System started successfully!
echo Frontend: http://localhost:5173
echo Backend: http://localhost:3003
echo.
pause