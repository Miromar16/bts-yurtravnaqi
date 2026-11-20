@echo off
setlocal
cd /d "%~dp0"
title BST Navigator - One-time local setup

echo ============================================
echo BST Navigator - LOCAL setup (one time)
echo ============================================
echo Stop any existing BST dev server before continuing.
echo Your existing SQLite DB and .env will not be overwritten.
echo.
where node >nul 2>nul
if errorlevel 1 (echo ERROR: Install Node.js 22 LTS first.&goto failed)
where npm >nul 2>nul
if errorlevel 1 (echo ERROR: npm is missing.&goto failed)

node scripts/setup-local.mjs
if errorlevel 1 goto failed

if not exist "node_modules\vite\package.json" (
  echo Installing JavaScript dependencies...
  call npm install
  if errorlevel 1 goto failed
)

echo Updating local DB non-destructively (Prisma db push + seed)...
call npm run db:upgrade
if errorlevel 1 goto failed

if not exist "telegram-python-bot\.venv\Scripts\python.exe" (
  echo Creating isolated Python environment...
  where py >nul 2>nul
  if not errorlevel 1 (
    py -3 -m venv "telegram-python-bot\.venv"
  ) else (
    python -m venv "telegram-python-bot\.venv"
  )
  if errorlevel 1 goto failed
)

echo Installing Python bot dependencies...
"telegram-python-bot\.venv\Scripts\python.exe" -m pip install -r telegram-python-bot\requirements.txt
if errorlevel 1 goto failed

echo.
echo Checking local setup...
node scripts/local-doctor.mjs
node scripts/check-local-stack.mjs
if errorlevel 1 goto failed
"telegram-python-bot\.venv\Scripts\python.exe" -X utf8 -m unittest discover -s telegram-python-bot\tests -v
if errorlevel 1 goto failed

echo.
echo ============================================
echo Setup complete. Confirm your Telegram token is in:
echo telegram-python-bot\.env  (BOT_TOKEN=...)
echo Run START-LOCAL-WINDOWS.cmd to start all three services.
echo ============================================
pause
exit /b 0

:failed
echo.
echo Setup failed. Copy the error output, not your .env or tokens.
pause
exit /b 1
