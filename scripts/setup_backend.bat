@echo off
cd /d "%~dp0..\backend"
python -m venv .venv
call .venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
if not exist .env copy .env.example .env
echo.
echo Backend setup finished. Edit backend\.env before running the API.
pause
