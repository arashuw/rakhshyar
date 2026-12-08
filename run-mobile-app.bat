@echo off
chcp 65001 >nul
title Mekanik Hamrah - Mobile App Preview
cd /d "%~dp0"

echo Starting Mobile App Mode (VITE_APP_MODE=mobile)...
set VITE_APP_MODE=mobile
npm run dev -- --open

pause