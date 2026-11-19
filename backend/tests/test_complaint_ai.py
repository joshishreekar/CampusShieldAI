import pytest

from app.models.department import Department
from app.services.complaint_ai import (
    assess_priority,
    normalize_text,
    recommend_complaint,
)


def add_department(db, code, name):
    department = Department(
        code=code,
        name=name,
        is_active=True,
    )
    db.add(department)
    db.flush()
    return department


def test_normalize_text():
    assert normalize_text("  FIRE   in   LAB ") == "fire in lab"


def test_security_complaint(db_session):
    department = add_department(
        db_session, "SECURITY", "Security Department"
    )

    result = recommend_complaint(
        db_session,
        "Theft in campus",
        "A student's bag was stolen.",
    )

    assert result["category"] == "Campus Security"
    assert result["department_id"] == department.id
    assert result["department_name"] == "Security Department"
    assert result["priority"] == "high"
    assert result["requires_manual_review"] is False


def test_health_emergency(db_session):
    department = add_department(
        db_session, "HEALTH", "Health Department"
    )

    result = recommend_complaint(
        db_session,
        "Medical emergency",
        "A student is unconscious.",
    )

    assert result["category"] == "Medical Emergency"
    assert result["department_id"] == department.id
    assert result["priority"] == "critical"


def test_electrical_maintenance_complaint(db_session):
    department = add_department(
        db_session,
        "ELECTRICAL_MAINTENANCE",
        "Electrical Maintenance Department",
    )

    result = recommend_complaint(
        db_session,
        "Classroom lights",
        "The lights are not working.",
    )

    assert result["category"] == "Electrical Maintenance"
    assert result["department_id"] == department.id
    assert result["requires_manual_review"] is False


def test_fire_emergency(db_session):
    department = add_department(
        db_session, "FIRE_DISASTER", "Fire & Disaster Department"
    )

    result = recommend_complaint(
        db_session,
        "Fire emergency",
        "Smoke and flames are visible in the laboratory.",
    )

    assert result["category"] == "Fire & Disaster"
    assert result["department_id"] == department.id
    assert result["priority"] == "critical"


def test_unknown_complaint_requires_manual_review(db_session):
    result = recommend_complaint(
        db_session,
        "General concern",
        "I want to report an issue that needs attention.",
    )

    assert result["category"] == "General Complaint"
    assert result["department_id"] is None
    assert result["requires_manual_review"] is True
    assert result["confidence_level"] == "low"


def test_short_complaint_requires_more_details(db_session):
    result = recommend_complaint(
        db_session,
        "Help",
        "",
    )

    assert result["category"] == "General Complaint"
    assert result["confidence"] == 0
    assert result["priority"] == "medium"
    assert result["requires_manual_review"] is True


def test_inactive_department_requires_manual_review(db_session):
    department = Department(
        code="SECURITY",
        name="Security Department",
        is_active=False,
    )
    db_session.add(department)
    db_session.flush()

    result = recommend_complaint(
        db_session,
        "Theft in campus",
        "A student's bag was stolen.",
    )

    assert result["category"] == "General Complaint"
    assert result["department_id"] is None
    assert result["requires_manual_review"] is True


def test_ambiguous_complaint_requires_manual_review(db_session):
    add_department(
        db_session, "SECURITY", "Security Department"
    )
    add_department(
        db_session, "HEALTH", "Health Department"
    )

    result = recommend_complaint(
        db_session,
        "Theft and injury",
        "There was theft and a student suffered an injury.",
    )

    assert result["category"] == "General Complaint"
    assert result["department_id"] is None
    assert result["confidence_level"] == "low"
    assert result["requires_manual_review"] is True


def test_priority_assessment():
    assert assess_priority("There is a fire") [0] == "critical"
    assert assess_priority("A theft was reported") [0] == "high"
    assert assess_priority("minor repair required") [0] == "low"
    assert assess_priority("General classroom issue") [0] == "medium"
