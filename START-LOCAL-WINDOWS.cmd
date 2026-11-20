@echo off
setlocal
cd /d "%~dp0"
title BST Navigator + Python Telegram bot
node scripts/local-doctor.mjs --require-bot
if errorlevel 1 (
  echo.
  echo Site-only mode still works with npm run dev.
  pause
  exit /b 1
)
echo.
echo Starting BST Website, API and existing Python bot...
echo Website: http://localhost:5173
echo Backend: http://127.0.0.1:3000/api/health
echo Ctrl+C will stop the local services.
echo.
call npm run dev:local
if errorlevel 1 (
  echo.
  echo Startup failed. Share the error message, not the bot token.
  pause
  exit /b 1
)
exit /b 0
