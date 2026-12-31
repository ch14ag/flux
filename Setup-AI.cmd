@echo off
cd /d "%~dp0"
node setup-model.cjs
if errorlevel 1 (pause & exit /b 1)
echo Flux AI is ready. Open Flux AI on your board.
pause
