# CampusShield - System Architecture

## 1. Architecture Overview

CampusShield follows a frontend-backend-database architecture with separate AI and camera-processing components.

```text
+--------------------------------------+
|             USERS                    |
| Admin | Department | Lecturer | Student |
+------------------+-------------------+
                   |
                   v
+--------------------------------------+
|          REACT FRONTEND              |
| Login and Registration               |
| Dashboards and Incident Reporting    |
| Admin and Department Management      |
| Camera and AI Alert Interfaces       |
+------------------+-------------------+
                   |
           HTTP REST / WebSocket
                   |
                   v
+--------------------------------------+
|           FASTAPI BACKEND            |
| Authentication and Authorization    |
| Incident Management                  |
| Department and User Management       |
| Evidence and Notifications           |
| Camera and Analytics APIs            |
+----------+----------------+----------+
           |                |
           v                v
+-------------------+  +-------------------+
|    POSTGRESQL     |  | CAMERA / AI ENGINE |
| Users             |  | OpenCV             |
| Departments       |  | Video Processing   |
| Incidents         |  | YOLO ONNX          |
| Evidence          |  | Candidate Alerts   |
| Notifications     |  | Alert Review       |
| Camera Sources    |  +-------------------+
| AI Alerts         |
+-------------------+
```

## 2. Frontend Layer

Technology: React and Vite.

Main pages and sections include:
- Login.jsx
- Register.jsx
- Dashboard.jsx
- ReporterDashboard.jsx
- AdminAnalyticsSection.jsx
- AdminDepartmentSection.jsx
- AdminUserSection.jsx
- CameraManagementSection.jsx
- AIAlertsSection.jsx
- DepartmentNotificationsSection.jsx

Supporting components include:
- ProtectedRoute.jsx
- PublicRoute.jsx
- DashboardLayout.jsx
- IncidentEvidenceGallery.jsx
- ComplaintLocationPicker.jsx

The frontend communicates with the backend through API services and WebSocket connections.

## 3. Backend Layer

Technology: Python and FastAPI.

Main application entry point:
`backend/app/main.py`

API route modules:
- auth.py
- incidents.py
- departments.py
- users.py
- analytics.py
- notifications.py
- evidence.py
- cameras.py
- health.py
- websocket.py

Other backend components:
- core/config.py - application configuration
- core/security.py - password and token security
- core/rate_limit.py - login rate limiting
- core/security_headers.py - response security headers
- db/session.py - database session management
- models/ - SQLAlchemy database models
- schemas/ - request and response validation
- services/ - camera runtime, AI complaint processing, and WebSocket management

## 4. Database Layer

Database: PostgreSQL.

ORM: SQLAlchemy.

Migration management: Alembic.

Main database entities:
- User
- Department
- Incident
- IncidentHistory
- IncidentEvidence
- Notification
- CameraSource
- AIAlert

The current recorded Alembic revision is:
`b9e7c2d4f610`

## 5. Authentication Flow

1. A user submits login credentials.
2. The backend validates the credentials.
3. The backend checks whether the account is active.
4. A JWT access token is issued.
5. The frontend uses the token for authorized API requests.
6. Backend dependencies validate the token and user permissions.
7. Role and department restrictions are applied to protected resources.

## 6. Incident Reporting Flow

1. A student or lecturer logs in.
2. The user submits a complaint or SOS alert.
3. The backend validates the request.
4. Complaint categorization and recommendations may be applied.
5. The incident is routed or assigned to the appropriate department.
6. Notifications are generated for relevant users.
7. The responsible department reviews and updates the incident.
8. Incident history records the progress.
9. The reporter tracks the incident from the dashboard.

## 7. Camera and AI Flow

1. An authorized camera source is configured.
2. A supported video source is processed.
3. OpenCV handles video frames.
4. The YOLO/ONNX detector analyzes supported frames.
5. Detection rules generate candidate AI alerts.
6. Candidate alerts are presented to authorized reviewers.
7. Authorized staff verify or reject alerts.
8. Verified events can enter the incident management workflow.

Raw object detections must not automatically be treated as confirmed emergencies.

## 8. Real-Time Communication

WebSockets support real-time notification delivery.

The backend validates the user's token and connection origin before allowing an authenticated connection.

Notifications are scoped according to the intended recipient, department, or administrative permissions.

## 9. Evidence Flow

1. An authorized reporter uploads evidence.
2. The backend validates file size, extension, MIME type, and file signature.
3. Evidence is stored using a generated storage filename.
4. The database stores evidence metadata.
5. Access is checked against the related incident.
6. Authorized users retrieve evidence through protected endpoints.

## 10. Security Boundaries

- JWT authentication.
- Role-based route authorization.
- Department-level data isolation.
- Protected evidence endpoints.
- Login rate limiting.
- CORS restrictions.
- Trusted-host restrictions.
- Security response headers.
- WebSocket origin checks.

## 11. Local Runtime

Backend:
`http://127.0.0.1:8000`

API documentation:
`http://127.0.0.1:8000/docs`

Health:
`http://127.0.0.1:8000/health`

Frontend:
`http://localhost:5173`

The frontend, backend, database, and supported camera sources are operated in the local development environment.

## 12. Hardware and Network Considerations

Laptop webcam access requires the camera-processing process to run in an environment that can access the webcam.

IP CCTV access requires a reachable camera stream, correct network configuration, and valid camera credentials.

A cloud-hosted service is not part of the current project configuration. Physical IP CCTV operation must be validated using the actual camera and campus network.
