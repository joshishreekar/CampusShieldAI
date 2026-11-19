@echo off
cd /d "%~dp0..\backend"
if not exist .venv\Scripts\activate.bat (
  echo Backend environment not found. Run scripts\setup_backend.bat first.
  pause
  exit /b 1
)
call .venv\Scripts\activate
python -m uvicorn app.main:app --reload
pause
