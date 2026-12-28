@echo off
setlocal
cd /d "%~dp0"
title BST Navigator 3D

echo ========================================
echo  BST Navigator - 3D Edition
echo ========================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Please install Node.js LTS 22 and try again.
  pause
  exit /b 1
)

echo Checking local configuration...
node scripts/ensure-local-env.mjs
if errorlevel 1 goto failed

if not exist "node_modules\vite\package.json" (
  echo Installing JavaScript dependencies. This is needed only the first time...
  call npm ci
  if errorlevel 1 goto failed
)

echo.
echo Frontend: http://localhost:5173
 echo Backend : http://localhost:3000/api/health
 echo Use Ctrl+C in this window to stop the servers.
call npm run dev
if errorlevel 1 goto failed
exit /b 0

:failed
echo.
echo ERROR. Please send this console output if you need help.
pause
exit /b 1
