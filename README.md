# CampusShield
AI-Powered Campus Emergency & Safety Management System

Fresh starter project based on the supplied synopsis and handwritten requirements.

## Roles
1. Admin
2. Department (includes Security as a department)
3. Lecturer
4. Student

## Planned capabilities
- Student and lecturer SOS, complaint submission, status tracking and history
- Department incident queue, status updates and history
- Admin user/department/incident management
- CCTV/video and webcam input
- OpenCV + YOLO event detection, with human verification before incidents are treated as confirmed
- Automatic routing to the concerned department

## Technology
- Frontend: React + Vite + Tailwind CSS
- Backend: FastAPI + SQLAlchemy
- Database: PostgreSQL
- AI: Python + OpenCV + Ultralytics YOLO (installed in the AI phase)

## Requirements
- Python 3.11+ (Python 3.13 is suitable)
- Node.js 20+
- PostgreSQL 15+
- Git (optional)

## Quick start on Windows

### 1. Configure PostgreSQL
Create a PostgreSQL database named `campusshield`.
Create a database user/password, or use your existing local PostgreSQL credentials.

### 2. Backend
Open CMD:
```cmd
cd /d E:\Project\CampusShield\backend
copy .env.example .env
```
Edit `backend\.env` and set `DATABASE_URL` to your PostgreSQL username/password.

Then:
```cmd
python -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Backend: http://127.0.0.1:8000
Swagger docs: http://127.0.0.1:8000/docs
Health: http://127.0.0.1:8000/health

### 3. Frontend
Open a second CMD:
```cmd
cd /d E:\Project\CampusShield\frontend
copy .env.example .env
npm install
npm run dev
```
Frontend: http://localhost:5173

## Windows helper scripts
- `scripts\setup_backend.bat`: create venv and install backend requirements
- `scripts\run_backend.bat`: activate venv and run FastAPI
- `scripts\setup_frontend.bat`: install frontend packages
- `scripts\run_frontend.bat`: run Vite

Run scripts from the extracted project folder. Edit `backend\.env` before starting the backend.

## CCTV development plan
- First use sample MP4 videos placed in `sample_videos/`.
- Then test the laptop webcam (camera index 0).
- Later configure IP CCTV/RTSP streams.
- AI detections are candidate events, not confirmed emergencies. Authorized staff must review them.

## Important
This ZIP is the clean, runnable project foundation and folder structure. It does not yet contain completed authentication, complaint workflows, department management, live camera streaming, trained/custom YOLO models, or production deployment. These will be implemented and tested phase by phase.
