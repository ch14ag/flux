@echo off
cd /d "%~dp0"
if not exist node_modules (
  call npm ci
  if errorlevel 1 (pause & exit /b 1)
)
echo Open http://127.0.0.1:4321/ in your browser.
node server.cjs
pause

