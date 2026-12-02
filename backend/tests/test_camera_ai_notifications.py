import pytest
from sqlalchemy.orm import sessionmaker

from app.db import session as db_module
from app.models.ai_alert import AIAlert
from app.models.camera_source import CameraSource
from app.models.department import Department
from app.models.notification import Notification
from app.services.camera_runtime import CameraRuntimeManager


@pytest.mark.parametrize(
    ("alert_type", "expected_department_codes"),
    [
        ("fire", {"SECURITY", "FIRE_DISASTER"}),
        ("smoke", {"SECURITY", "FIRE_DISASTER"}),
        ("electrical_hazard", {"SECURITY", "ELECTRICAL_MAINTENANCE"}),
        ("fall", {"SECURITY", "HEALTH"}),
        ("fighting", {"SECURITY"}),
        ("crowd", {"SECURITY"}),
    ],
)
def test_ai_notification_creates_correct_department_records(
    db_session,
    monkeypatch,
    alert_type,
    expected_department_codes,
):
    departments = [
        Department(code="SECURITY", name="Security"),
        Department(code="FIRE_DISASTER", name="Fire and Disaster"),
        Department(
            code="ELECTRICAL_MAINTENANCE",
            name="Electrical Maintenance",
        ),
        Department(code="HEALTH", name="Health"),
    ]

    db_session.add_all(departments)
    db_session.flush()

    department_ids = {
        department.code: department.id
        for department in departments
    }

    camera = CameraSource(
        name="Routing Test Camera",
        source_type="webcam",
        device_index=0,
        location="Test Campus",
        crowd_threshold=5,
        is_active=True,
        status="unknown",
    )

    db_session.add(camera)
    db_session.commit()
    camera_id = camera.id

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=db_session.get_bind(),
    )

    monkeypatch.setattr(
        db_module,
        "SessionLocal",
        TestingSessionLocal,
    )

    manager = CameraRuntimeManager()
    manager._create_ai_notification(
        camera_id=camera_id,
        alert_type=alert_type,
        detected_count=7 if alert_type == "crowd" else 0,
        threshold=5 if alert_type == "crowd" else 0,
    )

    notifications = (
        db_session.query(Notification)
        .order_by(Notification.id)
        .all()
    )

    actual_department_ids = {
        notification.department_id
        for notification in notifications
    }

    expected_department_ids = {
        department_ids[code]
        for code in expected_department_codes
    }

    assert len(notifications) == len(expected_department_codes)
    assert actual_department_ids == expected_department_ids

    alerts = db_session.query(AIAlert).all()

    assert len(alerts) == 1
    assert alerts[0].alert_type == alert_type

    primary_notification = (
        db_session.query(Notification)
        .filter(Notification.id == alerts[0].notification_id)
        .one()
    )

    assert primary_notification.department_id == department_ids["SECURITY"]
    assert primary_notification.notification_type == (
        "crowd_alert" if alert_type == "crowd"
        else f"ai_{alert_type}_alert"
    )
