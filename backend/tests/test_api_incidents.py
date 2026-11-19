import pytest

from app.models import User, Department, Incident, Notification
from app.core.security import hash_password, create_access_token


def create_user(
    db_session,
    username,
    role="student",
    department_id=None,
):
    user = User(
        full_name=username.title(),
        username=username,
        email=f"{username}@example.com",
        password_hash=hash_password("TestPassword123"),
        role=role,
        department_id=department_id,
        is_active=True,
    )

    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    return user


def create_department(db_session, code="CSE"):
    department = Department(
        code=code,
        name=f"{code} Department",
        description="Automated testing department",
        is_active=True,
    )

    db_session.add(department)
    db_session.commit()
    db_session.refresh(department)

    return department


def auth_headers(user):
    token = create_access_token({"sub": str(user.id)})

    return {
        "Authorization": f"Bearer {token}"
    }


def create_test_incident(
    db_session,
    reporter_id,
    department_id=None,
):
    incident = Incident(
        title="Test classroom issue",
        description="This is a test incident for automated testing.",
        incident_type="complaint",
        category="General Complaint",
        priority="medium",
        status="submitted",
        location="CSE Classroom",
        source="manual",
        reporter_id=reporter_id,
        department_id=department_id,
    )

    db_session.add(incident)
    db_session.commit()
    db_session.refresh(incident)

    return incident


def test_student_can_create_complaint(client, db_session):
    student = create_user(db_session, "incidentstudent")

    response = client.post(
        "/api/incidents",
        headers=auth_headers(student),
        json={
            "title": "Classroom chair problem",
            "description": (
                "Several classroom chairs are damaged "
                "and require repair."
            ),
            "incident_type": "complaint",
            "location": "CSE Classroom",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["title"] == "Classroom chair problem"
    assert data["reporter_id"] == student.id
    assert data["incident_type"] == "complaint"
    assert data["source"] == "manual"
    assert data["status"] in ("submitted", "assigned")


def test_student_cannot_create_sos_without_security_department(
    client,
    db_session,
):
    student = create_user(db_session, "sostudent")

    response = client.post(
        "/api/incidents/sos",
        headers=auth_headers(student),
        json={
            "latitude": 15.3173,
            "longitude": 75.7139,
        },
    )

    assert response.status_code == 503


def test_sos_is_routed_to_security_department(
    client,
    db_session,
    monkeypatch,
):
    student = create_user(db_session, "sosreporter")
    security = create_department(db_session, "SECURITY")

    monkeypatch.setattr(
        "app.api.routes.incidents.manager.notify_department_and_admins",
        lambda *args, **kwargs: None,
    )

    response = client.post(
        "/api/incidents/sos",
        headers=auth_headers(student),
        json={
            "latitude": 15.3173,
            "longitude": 75.7139,
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["incident_type"] == "sos"
    assert data["priority"] == "critical"
    assert data["status"] == "assigned"
    assert data["department_id"] == security.id
    assert data["assignment_source"] == "system"

    notification = db_session.query(Notification).filter_by(
        incident_id=data["id"]
    ).first()

    assert notification is not None
    assert notification.notification_type == "emergency_sos"


def test_student_can_only_view_own_incidents(
    client,
    db_session,
):
    student_one = create_user(db_session, "studentone")
    student_two = create_user(db_session, "studenttwo")

    create_test_incident(db_session, student_one.id)
    create_test_incident(db_session, student_two.id)

    response = client.get(
        "/api/incidents",
        headers=auth_headers(student_one),
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["reporter_id"] == student_one.id


def test_student_cannot_view_another_students_incident(
    client,
    db_session,
):
    student_one = create_user(db_session, "ownerstudent")
    student_two = create_user(db_session, "otherstudent")

    incident = create_test_incident(
        db_session,
        student_one.id,
    )

    response = client.get(
        f"/api/incidents/{incident.id}",
        headers=auth_headers(student_two),
    )

    assert response.status_code == 403


def test_admin_can_assign_incident_to_department(
    client,
    db_session,
    monkeypatch,
):
    admin = create_user(
        db_session,
        "testadmin",
        role="admin",
    )

    student = create_user(
        db_session,
        "assignmentstudent",
    )

    department = create_department(
        db_session,
        "MAINTENANCE",
    )

    incident = create_test_incident(
        db_session,
        student.id,
    )

    monkeypatch.setattr(
        "app.api.routes.incidents.manager.notify_department_and_admins",
        lambda *args, **kwargs: None,
    )

    response = client.patch(
        f"/api/incidents/{incident.id}/assign",
        headers=auth_headers(admin),
        json={
            "department_id": department.id,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["department_id"] == department.id
    assert data["status"] == "assigned"
    assert data["assignment_source"] == "admin"


def test_department_can_resolve_own_incident(
    client,
    db_session,
    monkeypatch,
):
    student = create_user(
        db_session,
        "resolutionstudent",
    )

    department = create_department(
        db_session,
        "IT_SUPPORT",
    )

    department_user = create_user(
        db_session,
        "departmentstaff",
        role="department",
        department_id=department.id,
    )

    incident = create_test_incident(
        db_session,
        student.id,
        department.id,
    )

    incident.status = "assigned"
    db_session.commit()

    monkeypatch.setattr(
        "app.api.routes.incidents.manager.notify_user_and_admins",
        lambda *args, **kwargs: None,
    )

    response = client.patch(
        f"/api/incidents/{incident.id}/status",
        headers=auth_headers(department_user),
        json={
            "status": "resolved",
            "resolution_details": (
                "The reported issue has been repaired and verified."
            ),
        },
    )

    assert response.status_code == 200
    assert response.json()["status"] == "resolved"
    assert response.json()["resolution_details"] == (
        "The reported issue has been repaired and verified."
    )


def test_student_cannot_update_incident_status(
    client,
    db_session,
):
    student = create_user(
        db_session,
        "statusstudent",
    )

    department = create_department(
        db_session,
        "ADMINISTRATION",
    )

    incident = create_test_incident(
        db_session,
        student.id,
        department.id,
    )

    response = client.patch(
        f"/api/incidents/{incident.id}/status",
        headers=auth_headers(student),
        json={
            "status": "resolved",
            "resolution_details": (
                "This should not be allowed for a student."
            ),
        },
    )

    assert response.status_code == 403
