# 🛡️ CampusShield AI
## AI-Powered Campus Emergency & Safety Management System

🏆 **Achievement: Secured First Place in the 5th Semester CSE Mini Project**
**First Place Certificate**

![Emergency SOS](screenshots/Certificate.jpeg)

CampusShield AI is an intelligent campus safety and incident management platform designed to improve campus security through emergency reporting, incident management, AI-powered CCTV monitoring, and automated alert notifications.

The system connects students, lecturers, security personnel, departments, and administrators through a centralized platform to support efficient incident reporting, monitoring, and response.

It combines full-stack web development, database management, computer vision, and AI model integration to provide a technology-driven approach to campus safety.

---

## Visit LinkedIn post to watch Demonstration Video: https://lnkd.in/p/gBeUmCUn

---

## 🎯 Project Objectives

- Improve campus safety through centralized incident management.
- Provide students and lecturers with an emergency SOS reporting facility.
- Simplify complaint submission and tracking.
- Automatically classify complaints and recommend the appropriate department.
- Enable departments to manage and resolve assigned incidents.
- Monitor CCTV feeds using AI-based detection.
- Generate alerts when potential hazards are detected.
- Support faster emergency response through notifications and sound alerts.
- Provide administrators with centralized control over users, departments, and incidents.

---

## 👥 User Roles and Functionalities

CampusShield AI supports four main roles with different permissions and responsibilities.

### 1. 🎓 Student

Students can use the platform to report safety concerns and track their incidents.

**Key functionalities:**
- Access the student dashboard.
- Submit emergency SOS requests.
- Report campus safety complaints.
- Upload supporting evidence such as images and videos.
- View incident history and status.
- Track submitted complaints.
- Receive notifications and incident updates.
- View location-based incident information.

**Emergency SOS Screenshot**

![Emergency SOS](screenshots/Emergency%20SOS.png)

---

### 2. 👨‍🏫 Lecturer

Lecturers can report emergencies and campus-related issues through the platform.

**Key functionalities:**
- Access the lecturer dashboard.
- Submit emergency SOS requests.
- Register campus safety complaints.
- Provide incident descriptions and supporting evidence.
- Track the status of reported incidents.
- View incident history.
- Receive notifications regarding their reports.

**Complaint Reporting Screenshot**

![Complaint Reporting](screenshots/Complaint.png)

---

### 3. 🏢 Department

Departments are responsible for handling incidents assigned to them.

Security is managed as a department within the system.

**Key functionalities:**
- Access the department dashboard.
- View incidents assigned to the department.
- Review incident details and supporting evidence.
- Update incident status.
- Manage ongoing department work.
- Record incident progress and resolution.
- View assigned incident history.
- Receive relevant notifications.

**Department Work Screenshot**

![Department Work](screenshots/Department%20Work.png)

---

### 4. 🛠️ Admin

The Admin role provides centralized management and monitoring of the platform.

**Key functionalities:**
- Access the administration dashboard.
- Manage users and their roles.
- Manage departments.
- Monitor campus incidents.
- View incident details and status.
- Oversee incident management and response.
- Manage CCTV camera configurations.
- Monitor AI-generated alerts.
- Review and verify AI detection events.
- Access centralized notifications and system information.

---

## 🤖 AI-Powered CCTV Monitoring & Smart Alerts

One of the major highlights of CampusShield AI is its AI-powered CCTV monitoring and alert system.

The system integrates computer vision and AI models to analyze camera input and generate alerts for potential safety incidents.

### CCTV Monitoring

- CCTV camera management and monitoring.
- Webcam and sample video input support.
- AI-based person detection.
- Automated analysis of camera frames.
- AI-generated detection alerts.
- Security dashboard integration.

**CCTV Monitoring Screenshot**

![CCTV Monitoring](screenshots/CCTV.png)

### AI Fire and Smoke Detection

The system uses an AI-based detection model to identify potential fire and smoke events from CCTV input.

**Key functionalities:**
- AI-based fire detection.
- Smoke detection.
- Automated alert generation.
- Detection confirmation workflow.
- Notifications to relevant security and emergency response personnel.

**CCTV Fire Detection Screenshot**

![CCTV Fire Detection](screenshots/CCTV%20Fire%20Detection.png)

### AI Alert Verification

AI-generated alerts are treated as potential incidents and can be reviewed by authorized personnel before being confirmed.

**Key functionalities:**
- AI alert generation.
- Alert classification.
- Human verification workflow.
- Confirming or rejecting false-positive alerts.
- Incident escalation and management.
- Notifications to relevant departments.

**AI Alert Verification Screenshot**

![AI Alert Verification](screenshots/AI%20Alert%20Verification.png)

### Sound and Emergency Audio Alerts

CampusShield AI includes notification sound functionality to help bring attention to important events.

- Sound notifications for system alerts.
- Emergency audio alerts for critical incidents.
- Special sound alerts for SOS and fire/smoke-related notifications.
- Helps security personnel recognize important notifications promptly.

---

## 🚨 Incident Management System

CampusShield AI provides a centralized incident reporting and management workflow.

### Incident Reporting

- SOS emergency reporting.
- Safety complaint submission.
- Incident descriptions.
- Evidence upload.
- Incident location information.
- Incident history and status tracking.

### AI Complaint Classification

The system uses an AI-assisted classification service to analyze complaint descriptions.

- Identifies relevant incident categories.
- Recommends the appropriate department.
- Provides a confidence level for classification.
- Supports automatic assignment for eligible recommendations.
- Allows manual review when classification confidence is insufficient.

### Incident Response

- Department-based incident assignment.
- Incident status updates.
- Evidence review.
- Incident progress tracking.
- Resolution management.
- Notifications and updates.

---

## 🔔 Notifications and Real-Time Updates

CampusShield AI includes a notification system to keep users and response teams informed.

- Incident-related notifications.
- Emergency SOS notifications.
- AI detection alert notifications.
- Department assignment updates.
- Incident status notifications.
- Real-time updates through WebSocket communication.
- Notification sound support.

---

## 🗺️ Location-Based Incident Visualization

The platform supports location-based incident visualization to help users and response personnel understand where incidents are reported.

- Incident location information.
- Map-based incident visualization.
- Location-aware safety reporting.
- Better understanding of incident distribution across campus.

---

## 💻 Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Frontend Build Tool | Vite |
| UI Styling | Tailwind CSS |
| Backend Framework | FastAPI |
| Programming Language | Python |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Computer Vision | OpenCV |
| AI Object Detection | YOLO |
| AI Model Format | ONNX |
| AI Inference Runtime | ONNX Runtime |
| Real-Time Communication | WebSocket |
| API Communication | REST API |
| Authentication | JWT |
| Map Visualization | React Leaflet |

---

## 🏗️ System Architecture

CampusShield AI follows a full-stack architecture with separate frontend, backend, database, and AI processing components.

```text
              STUDENT / LECTURER
                       |
                       v
              REACT FRONTEND
                       |
                       v
                FASTAPI BACKEND
                 /     |      \
                /      |       \
               v       v        v
         POSTGRESQL   AI ENGINE  INCIDENT
          DATABASE    / CCTV     MANAGEMENT
                      PROCESSING
                         |
                         v
                  YOLO / ONNX
                  AI DETECTION
                         |
                         v
                  AI ALERT SYSTEM
                         |
                         v
                SECURITY / DEPARTMENT
                         |
                         v
               ALERT VERIFICATION
               & INCIDENT RESPONSE
```

---

# ⚙️ Requirements

To run CampusShield AI locally, install the following software:

| Software | Recommended Version |
|---|---|
| Python | 3.13 |
| Node.js | 20+ |
| npm | Included with Node.js |
| PostgreSQL | 15+ |
| Git | Latest version (optional) |
| Visual Studio Code | Latest version (optional) |

### Additional Requirements
- Windows 10 or Windows 11
- Internet connection for initial package installation
- Sufficient RAM and storage for backend, frontend, database, and AI models
- Webcam, sample video, or compatible CCTV stream for camera monitoring

---

# 🚀 Quick Start on Windows

Follow these steps to run CampusShield AI locally.

## 1. Clone the Repository

Open CMD or PowerShell:

```cmd
git clone https://github.com/joshishreekar/CampusShieldAI.git
cd CampusShieldAI
```

Alternatively, download the repository as a ZIP from GitHub and extract it.

## 2. Configure PostgreSQL

1. Install PostgreSQL.
2. Open pgAdmin or PostgreSQL SQL Shell.
3. Create a database named `campusshield`.

```sql
CREATE DATABASE campusshield;
```

4. Note your PostgreSQL username and password.

## 3. Configure the Backend

Open a new CMD terminal:

```cmd
cd /d E:\Project\CampusShield\backend
copy .env.example .env
```

Edit `backend\.env` and configure `DATABASE_URL` with your PostgreSQL credentials.

Example:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/campusshield
```

Replace `YOUR_PASSWORD` with your actual PostgreSQL password.

## 4. Install Backend Requirements

```cmd
python -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## 5. Start the Backend

```cmd
uvicorn app.main:app --reload
```

Backend: http://127.0.0.1:8000

Keep this terminal running.

## 6. Configure and Install Frontend

Open a second CMD terminal:

```cmd
cd /d E:\Project\CampusShield\frontend
copy .env.example .env
npm install
```

Check the frontend environment configuration and ensure the API URL points to your running backend.

## 7. Start the Frontend

```cmd
npm run dev
```

Frontend: http://localhost:5173

Open the frontend URL in your browser.

**Note:** Keep both backend and frontend terminals running while using the application.

---

# 📡 Backend API Documentation

CampusShield AI uses FastAPI to provide REST API endpoints for authentication, incident management, notifications, CCTV monitoring, and other application functionalities.

Once the backend is running, access the following:

| Resource | URL |
|---|---|
| Backend API | http://127.0.0.1:8000 |
| Swagger API Documentation | http://127.0.0.1:8000/docs |
| Health Check | http://127.0.0.1:8000/health |

### Swagger UI

FastAPI Swagger UI allows developers to:

- View available API endpoints
- Inspect request and response formats
- Test API operations
- Understand backend functionality
- Verify API responses during development

---

# 🪟 Windows Helper Scripts

The repository includes helper scripts to simplify setup and execution.

| Script | Purpose |
|---|---|
| `scripts\setup_backend.bat` | Creates the backend virtual environment and installs requirements |
| `scripts\run_backend.bat` | Starts the FastAPI backend |
| `scripts\setup_frontend.bat` | Installs frontend dependencies |
| `scripts\run_frontend.bat` | Starts the Vite frontend |

Run the scripts from the extracted project folder.

Configure `backend\.env` before starting the backend.

---
