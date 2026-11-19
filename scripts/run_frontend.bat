@echo off
cd /d "%~dp0..\frontend"
if not exist node_modules (
  echo Frontend packages not found. Run scripts\setup_frontend.bat first.
  pause
  exit /b 1
)
npm run dev
pause
