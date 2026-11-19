# CampusShield - Demonstration Guide

## 1. Purpose

This guide provides a repeatable sequence for demonstrating CampusShield locally.

## 2. Before the Demonstration

Confirm that:
- PostgreSQL is running.
- The backend virtual environment exists.
- Backend dependencies are installed.
- Frontend dependencies are installed.
- The backend `.env` contains the correct local settings.
- The configured database is available.
- Test accounts for the required roles are available.
- Camera hardware is available if demonstrating live camera features.

Never display passwords, JWT secrets, or database credentials during the presentation.

## 3. Start the Backend

Open PowerShell:

```powershell
cd E:\Project\CampusShield\backend

$env:PSYCOPG_IMPL = "python"
$env:PATH = "C:\Program Files\PostgreSQL\17\bin;" + $env:PATH

.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Keep the terminal open.

## 4. Start the Frontend

Open another PowerShell window:

```powershell
cd E:\Project\CampusShield\frontend
npm run dev
```

Open:

http://localhost:5173

## 5. Verify Backend Health

Open a third PowerShell window:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health |
    Format-List
```

Expected response:

- status: healthy
- application: CampusShield
- database: connected

## 6. Suggested Demonstration Sequence

### Demonstration 1 - Login

- Open the application.
- Show the login screen.
- Log in using an authorized account.
- Explain role-based access.

### Demonstration 2 - Admin Dashboard

- Show the Admin dashboard.
- Explain incident statistics and dashboard sections.
- Open user management.
- Open department management.
- Show incident assignment.

### Demonstration 3 - Student Workflow

- Log in using a Student account.
- Submit a sample complaint.
- Show the SOS feature.
- Show the user's incident list and status tracking.

Use a clearly identified test incident rather than a false real emergency.

### Demonstration 4 - Lecturer Workflow

- Log in using a Lecturer account.
- Show complaint reporting.
- Show evidence upload if available.
- Show personal incident tracking.

### Demonstration 5 - Department Workflow

- Log in using a Department account.
- Show the department incident queue.
- Open an assigned incident.
- Demonstrate a permitted status update.
- Show incident history.

### Demonstration 6 - Campus Security

- Log in using a Campus Security department account.
- Show authorized camera sources.
- Demonstrate camera monitoring if a working source is available.
- Show candidate AI alerts.
- Demonstrate human verification.

Do not claim physical CCTV integration is working unless it has been tested with the actual camera.

### Demonstration 7 - AI Complaint Processing

- Submit a suitable sample complaint.
- Show the suggested category, priority, or department recommendation.
- Explain that recommendations assist staff and do not replace human judgment.

### Demonstration 8 - Notifications and History

- Show notifications.
- Show incident status changes.
- Explain how users can track progress.

## 7. Automated Test Demonstration

Open PowerShell:

```powershell
cd E:\Project\CampusShield\backend
.\.venv\Scripts\python.exe -m pytest -q
```

Previously recorded baseline:
`56 passed`

## 8. Frontend Build Demonstration

```powershell
cd E:\Project\CampusShield\frontend
npm run build
```

The recorded build completed successfully.

## 9. API Documentation

Open:

http://127.0.0.1:8000/docs

Explain that Swagger UI provides an interactive view of the backend API endpoints.

## 10. Suggested Presentation Order

1. Project introduction and problem statement.
2. Project objectives.
3. Technology stack.
4. System architecture.
5. User roles.
6. Admin dashboard.
7. Complaint and SOS workflow.
8. Department incident management.
9. AI complaint categorization.
10. Camera monitoring and AI alerts.
11. Security and human verification.
12. Testing results.
13. Limitations and future enhancements.
14. Conclusion.

## 11. Important Demonstration Precautions

- Use test accounts.
- Do not expose credentials.
- Do not send a real SOS alert during a demonstration.
- Avoid deleting existing records.
- Use sample videos if live camera hardware is unavailable.
- Explain that AI alerts require human verification.
- Do not claim physical IP CCTV testing unless completed.
- Keep backend and frontend terminal windows open.
- Check the backend health endpoint before presenting.

## 12. Closing Statement

CampusShield demonstrates how a centralized web application, role-based access, database management, real-time notifications, computer vision, and AI-assisted recommendations can work together to support campus safety and emergency coordination.

The current project is configured for local execution and demonstration.
