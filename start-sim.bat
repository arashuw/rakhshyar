@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo Starting car mechanics simulator...

if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
)

start "" "http://localhost:5173"
call npm run dev

pause