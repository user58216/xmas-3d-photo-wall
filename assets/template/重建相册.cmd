@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] Node.js not found in PATH.
  echo Please install Node.js from https://nodejs.org and run this again.
  echo.
  pause
  exit /b 1
)
node "tools\build-gallery.mjs"
if errorlevel 1 (
  echo.
  echo [ERROR] Build failed. See the message above.
  pause
  exit /b 1
)
echo.
echo Done. Refresh index.html in the browser to see the new photos.
pause