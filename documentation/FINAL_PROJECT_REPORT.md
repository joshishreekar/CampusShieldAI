# CampusShield
## AI-Powered Campus Emergency & Safety Management System

### Final Project Report

## 1. Abstract

CampusShield is a locally hosted campus emergency and safety management system designed to improve incident reporting, emergency response coordination, department communication, and campus monitoring.

The system provides separate access for administrators, departments, lecturers, and students. Students and lecturers can submit complaints and SOS alerts, attach supporting evidence, and track incident progress. Administrators manage users, departments, incidents, and assignments. Department users process incidents assigned to their department.

The system also integrates camera and video monitoring with OpenCV and YOLO-based object detection. AI-generated detections are treated as candidate alerts and require authorized human verification before being considered confirmed emergencies.

AI-assisted complaint categorization and priority recommendations help route reports to the appropriate departments.

The application uses React, FastAPI, PostgreSQL, SQLAlchemy, and Python-based AI components. The current project is configured for local development and demonstration.

## 2. Introduction

Campus safety requires effective communication between students, lecturers, security personnel, and administrative departments. Manual complaint handling and disconnected communication channels can delay response and make incident tracking difficult.

CampusShield addresses these challenges through a centralized digital platform that records incidents, routes them to responsible departments, and provides status tracking and notifications.

The system also explores AI-assisted video monitoring to help identify potential safety events.

## 3. Problem Statement

Traditional campus incident handling may involve manual reporting, phone calls, paper records, or disconnected communication systems.

These methods can create challenges such as:
- Delayed reporting and response.
- Difficulty tracking complaint status.
- Lack of centralized incident history.
- Unclear responsibility between departments.
- Limited integration of camera monitoring with incident management.

CampusShield provides a centralized solution for these requirements.

## 4. Objectives

1. Provide a centralized campus incident reporting system.
2. Enable students and lecturers to submit complaints and SOS alerts.
3. Provide role-based access to campus safety information.
4. Route incidents to appropriate departments.
5. Allow administrators to manage users and departments.
6. Provide incident status tracking and history.
7. Support evidence uploads.
8. Integrate camera and video monitoring.
9. Use AI to assist with complaint categorization and video event detection.
10. Require authorized human verification of AI-generated alerts.

## 5. User Roles

### 5.1 Admin
- Manage users and departments.
- View and filter campus incidents.
- Assign and reassign incidents.
- Monitor system analytics.
- Manage authorized camera access.

### 5.2 Department
- View incidents assigned to its department.
- Update incident status.
- View incident history and evidence.
- Track department incident progress.

Campus Security is represented as a department. Its authorized accounts receive additional camera-monitoring and AI-alert review permissions.

### 5.3 Student
- Register and log in.
- Submit complaints.
- Send SOS alerts.
- Upload supporting evidence.
- View personal incident history and status.

### 5.4 Lecturer
- Log in.
- Submit complaints and SOS alerts.
- Upload supporting evidence.
- Track personal reports and history.

## 6. Main Modules

### 6.1 Authentication and Authorization
Provides user authentication, JWT-based access, password hashing, and role-based route protection.

### 6.2 Incident Management
Supports complaint submission, SOS reporting, incident assignment, status updates, and history tracking.

### 6.3 Department Management
Allows administrators to manage departments and department accounts. Department users receive department-scoped incident access.

### 6.4 User Management
Supports administration of users, lecturer accounts, and department accounts.

### 6.5 Evidence Management
Supports protected image and video evidence uploads and access controls.

### 6.6 Notification System
Provides user and department notifications, including real-time communication through WebSockets.

### 6.7 Camera Management
Supports camera source management, video processing, monitoring controls, and AI-alert review.

### 6.8 AI Complaint Processing
Uses text-based classification and recommendation logic to suggest complaint categories, priority, and responsible departments.

### 6.9 AI Video Detection
Integrates OpenCV and YOLO/ONNX object detection to identify candidate events and support monitoring workflows.

### 6.10 Analytics
Provides dashboard summaries and incident-related statistics for authorized users.

## 7. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Frontend tooling | Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database migrations | Alembic |
| Authentication | JWT |
| Password hashing | PBKDF2-HMAC-SHA256 |
| Camera processing | OpenCV |
| Object detection | YOLOv8 ONNX integration |
| Real-time communication | WebSockets |
| Automated testing | pytest, httpx |

## 8. System Architecture

The frontend communicates with the FastAPI backend through HTTP APIs and WebSockets.

The backend validates authentication and authorization, processes incidents, interacts with PostgreSQL, and coordinates camera and AI services.

The AI engine processes supported camera/video sources and produces candidate alerts. Authorized staff review these alerts before confirmation.

Refer to SYSTEM_ARCHITECTURE.md for the architecture and data flow.

## 9. Database Design

The application uses PostgreSQL and SQLAlchemy.

The implemented model set includes:
- Users
- Departments
- Incidents
- Incident history
- Incident evidence
- Notifications
- Camera sources
- AI alerts

Alembic manages database schema migrations.

Recorded current migration revision: `b9e7c2d4f610`.

## 10. Security Features

- JWT-based authentication.
- Password hashing.
- Role-based authorization.
- Department-scoped incident access.
- Protected evidence access.
- Login rate limiting.
- Trusted-host validation.
- CORS configuration.
- Security response headers.
- WebSocket origin validation.
- Production configuration validation.

The application is intended for local development and demonstration. A separate production security review would be required before public exposure.

## 11. Testing and Verification

The following local verification results were recorded:

| Test | Recorded result |
|---|---|
| Backend automated tests | 56 passed |
| Frontend production build | Successful |
| Backend pip check | No broken requirements |
| Frontend npm audit | 0 vulnerabilities |
| Backend health endpoint | Healthy |
| PostgreSQL connection | Connected |
| Admin workflow | Passed |
| Department workflow | Passed |
| Student workflow | Passed |
| Lecturer workflow | Passed |
| Campus Security workflow | Passed |

One Starlette deprecation warning was present during the backend test run. It did not cause test failures.

Physical IP CCTV hardware and campus-network connectivity still require verification with the actual equipment.

## 12. Advantages

- Centralized incident management.
- Clear department responsibility.
- Role-based access.
- Incident status tracking.
- Evidence support.
- AI-assisted complaint routing.
- Camera monitoring integration.
- Human verification of AI alerts.
- Real-time notifications.

## 13. Limitations and Future Enhancements

Possible future enhancements include:
- Physical campus IP CCTV validation.
- More robust event recognition.
- Improved AI classification and handling of negated complaint text.
- Secure camera deployment across campus networks.
- Additional performance and load testing.
- More comprehensive operational backups.
- Further accessibility and usability improvements.

## 14. Conclusion

CampusShield provides a centralized platform for campus incident reporting, department coordination, emergency alerts, evidence management, and AI-assisted monitoring.

The implemented system combines web technologies, database management, real-time communication, and computer vision components.

Local automated testing and role-based workflow verification provide evidence of the current implementation's functionality. The system offers a foundation for further campus safety improvements and future hardware integration.

## 15. Project Execution Mode

Current execution mode: Local development and demonstration.

Cloud deployment and public hosting are outside the current project scope.
