
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.api.deps import get_current_user

from app.models.incident import Incident
from app.models.incident_history import IncidentHistory
from app.models.department import Department
from app.models.notification import Notification

from app.schemas.incident import (
    IncidentCreate,
    IncidentResponse,
    IncidentStatusUpdate,
    IncidentAssignment,
    IncidentHistoryResponse,
    EmergencySOSCreate,
    ComplaintAIRecommendationRequest,
)
from app.services.websocket_manager import manager
from app.services.complaint_ai import recommend_complaint

router = APIRouter(
    prefix="/api/incidents",
    tags=["Incident Reporting & Emergency SOS"],
)

def build_notification_event(notification):
    return {
        "type": "notification",
        "event": "notification_created",
        "notification": {
            "id": notification.id,
            "department_id": notification.department_id,
            "user_id": notification.user_id,
            "incident_id": notification.incident_id,
            "title": notification.title,
            "message": notification.message,
            "notification_type": notification.notification_type,
            "is_read": notification.is_read,
            "created_at": (
                notification.created_at.isoformat()
                if notification.created_at
                else None
            ),
        },
    }


def require_role(user, allowed_roles):
    if user.role not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to perform this action.",
        )


def get_accessible_incident(db, incident_id, user):
    incident = db.scalar(
        select(Incident)
        .options(joinedload(Incident.history))
        .where(Incident.id == incident_id)
    )

    if not incident:
        raise HTTPException(
            status_code=404,
            detail="Incident not found.",
        )

    if user.role == "admin":
        return incident

    if user.role == "department":
        if (
            user.department_id is None
            or incident.department_id != user.department_id
        ):
            raise HTTPException(status_code=403, detail="Access denied.")
        return incident

    if user.role in ("student", "lecturer"):
        if incident.reporter_id != user.id:
            raise HTTPException(status_code=403, detail="Access denied.")
        return incident

    raise HTTPException(status_code=403, detail="Access denied.")





@router.post(
    "",
    response_model=IncidentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_incident(
    payload: IncidentCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    require_role(current_user, ["student", "lecturer"])

    department = None
    recommendation = None
    assignment_source = None

    # Automatically classify and assign complaints using AI.
    if payload.incident_type == "complaint":
        recommendation = recommend_complaint(
            db=db,
            title=payload.title,
            description=payload.description,
        )

        category = recommendation["category"]
        priority = recommendation["priority"]

        # Only high-confidence recommendations are assigned automatically.
        if (
            recommendation["confidence_level"] in ("medium", "high")
            and recommendation["department_id"] is not None
            and not recommendation["requires_manual_review"]
        ):
            department = db.scalar(
                select(Department).where(
                    Department.id == recommendation["department_id"],
                    Department.is_active.is_(True),
                )
            )

            if department:
                assignment_source = "ai"

    # Preserve automatic Security routing for SOS incidents.
    else:
        category = "Emergency"
        priority = "critical"

        department = db.scalar(
            select(Department).where(
                Department.code == "SECURITY",
                Department.is_active.is_(True),
            )
        )

        if not department:
            raise HTTPException(
                status_code=503,
                detail=(
                    "Security Department is unavailable. "
                    "Please contact campus security directly."
                ),
            )

        assignment_source = "system"

    incident = Incident(
        title=payload.title,
        description=payload.description,
        incident_type=payload.incident_type,
        category=category,
        priority=priority,
        status="assigned" if department else "submitted",
        location=payload.location,
        latitude=payload.latitude,
        longitude=payload.longitude,
        source="manual",
        reporter_id=current_user.id,
        department_id=department.id if department else None,
        assignment_source=assignment_source,
    )

    db.add(incident)
    db.flush()

    # Record how the incident was routed.
    if payload.incident_type == "sos":
        history_action = "created"
        history_description = (
            "Emergency SOS automatically routed "
            "to Security Department."
        )

    elif department and assignment_source == "ai":
        history_action = "ai_assigned"
        history_description = (
            f"AI classified this incident as {category} "
            f"with {priority} priority and automatically assigned it "
            f"to {department.name}. "
            f"AI confidence: {recommendation['confidence']}%."
        )

    else:
        history_action = "created"
        history_description = (
            "Complaint automatically analyzed by AI. "
            f"Category: {category}. Priority: {priority}. "
            "No automatic department assignment was made. "
            "Admin review is required."
        )

        if recommendation:
            history_description += (
                f" AI confidence: {recommendation['confidence']}% "
                f"({recommendation['confidence_level']})."
            )

    history = IncidentHistory(
        incident_id=incident.id,
        actor_id=current_user.id,
        action=history_action,
        description=history_description,
        old_status=None,
        new_status=incident.status,
    )
    db.add(history)

    # Notify the assigned department for both AI assignments and SOS.
    notification = None

    if department:
        if assignment_source == "ai":
            notification = Notification(
                department_id=department.id,
                incident_id=incident.id,
                title="AI Assigned New Incident",
                message=(
                    f'AI assigned incident "{incident.title}" '
                    f'to {department.name}. '
                    f"Category: {category}. Priority: {priority}. "
                    f"Location: {payload.location}. "
                    f"AI confidence: {recommendation['confidence']}%."
                ),
                notification_type="ai_incident_assigned",
                is_read=False,
            )
        else:
            notification = Notification(
                department_id=department.id,
                incident_id=incident.id,
                title="EMERGENCY SOS ALERT",
                message=(
                    f"New critical SOS reported by "
                    f"{current_user.full_name}. "
                    f"Location: {payload.location}. "
                    "Please respond immediately."
                ),
                notification_type="emergency_sos",
                is_read=False,
            )

        db.add(notification)

    db.commit()
    db.refresh(incident)

    # Send real-time notification to the department and Admins.
    if notification:
        db.refresh(notification)
        background_tasks.add_task(
            manager.notify_department_and_admins,
            department.id,
            build_notification_event(notification),
        )

    return incident



@router.post(
    "/sos",
    response_model=IncidentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_emergency_sos(
    background_tasks: BackgroundTasks,
    payload: EmergencySOSCreate | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    require_role(current_user, ["student", "lecturer"])

    # Find the active Security Department.
    department = db.scalar(
        select(Department).where(
            Department.code == "SECURITY",
            Department.is_active.is_(True),
        )
    )

    if not department:
        raise HTTPException(
            status_code=503,
            detail=(
                "Security Department is unavailable. "
                "Please contact campus security directly."
            ),
        )

    # Read GPS coordinates when available.
    latitude = payload.latitude if payload else None
    longitude = payload.longitude if payload else None

    if latitude is not None and longitude is not None:
        location = f"GPS coordinates: {latitude:.6f}, {longitude:.6f}"
        location_message = (
            f"GPS coordinates: {latitude:.6f}, {longitude:.6f}\n"
            f"Google Maps: https://www.google.com/maps?q={latitude},{longitude}"
        )
    else:
        location = "Location unavailable"
        location_message = "GPS location is unavailable. Please contact the reporter."

    # Create the emergency incident.
    incident = Incident(
        title="Emergency SOS",
        description=(
            "Emergency assistance requested through "
            "the CampusShield SOS button."
        ),
        incident_type="sos",
        category="Emergency",
        priority="critical",
        status="assigned",
        location=location,
        latitude=latitude,
        longitude=longitude,
        source="manual",
        reporter_id=current_user.id,
        department_id=department.id,
        assignment_source="system",
    )

    db.add(incident)
    db.flush()

    # Record the emergency in incident history.
    history = IncidentHistory(
        incident_id=incident.id,
        actor_id=current_user.id,
        action="created",
        description=(
            "Emergency SOS automatically routed "
            "to Security Department."
        ),
        old_status=None,
        new_status="assigned",
    )
    db.add(history)

    # Notify the Security Department.
    notification = Notification(
        department_id=department.id,
        incident_id=incident.id,
        title="EMERGENCY SOS ALERT",
        message=(
            f"Critical SOS reported by {current_user.full_name}. "
            f"{location_message} "
            "Please respond immediately."
        ),
        notification_type="emergency_sos",
        is_read=False,
    )
    db.add(notification)

    db.commit()
    db.refresh(incident)
    db.refresh(notification)

    background_tasks.add_task(
        manager.notify_department_and_admins,
        department.id,
        build_notification_event(notification),
    )

    return incident



@router.get("", response_model=list[IncidentResponse])
def list_incidents(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if current_user.role == "admin":
        query = select(Incident).order_by(Incident.created_at.desc())

    elif current_user.role == "department":
        if current_user.department_id is None:
            return []

        query = (
            select(Incident)
            .where(Incident.department_id == current_user.department_id)
            .order_by(Incident.created_at.desc())
        )

    elif current_user.role in ("student", "lecturer"):
        query = (
            select(Incident)
            .where(Incident.reporter_id == current_user.id)
            .order_by(Incident.created_at.desc())
        )

    else:
        raise HTTPException(status_code=403, detail="Access denied.")

    return list(db.scalars(query).all())


@router.get("/my", response_model=list[IncidentResponse])
def my_incidents(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    require_role(current_user, ["student", "lecturer"])

    query = (
        select(Incident)
        .where(Incident.reporter_id == current_user.id)
        .order_by(Incident.created_at.desc())
    )

    return list(db.scalars(query).all())




@router.post("/ai-recommendation")
def get_ai_complaint_recommendation(
    payload: ComplaintAIRecommendationRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    require_role(current_user, ["student", "lecturer"])

    return recommend_complaint(
        db=db,
        title=payload.title,
        description=payload.description,
    )


@router.get("/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return get_accessible_incident(db, incident_id, current_user)


@router.get(
    "/{incident_id}/history",
    response_model=list[IncidentHistoryResponse],
)
def get_incident_history(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    incident = get_accessible_incident(db, incident_id, current_user)

    query = (
        select(IncidentHistory)
        .where(IncidentHistory.incident_id == incident.id)
        .order_by(IncidentHistory.created_at.asc())
    )

    return list(db.scalars(query).all())




@router.patch("/{incident_id}/assign", response_model=IncidentResponse)
def assign_incident(
    incident_id: int,
    payload: IncidentAssignment,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    require_role(current_user, ["admin"])

    incident = db.get(Incident, incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    department = db.get(Department, payload.department_id)
    if not department or not department.is_active:
        raise HTTPException(
            status_code=404,
            detail="Active department not found.",
        )

    if payload.assigned_to_id is not None:
        from app.models.user import User

        assignee = db.get(User, payload.assigned_to_id)

        if (
            not assignee
            or assignee.role != "department"
            or assignee.department_id != department.id
            or not assignee.is_active
        ):
            raise HTTPException(
                status_code=400,
                detail="The selected user is not an active account in this department.",
            )

    old_department_id = incident.department_id
    old_source = incident.assignment_source
    old_status = incident.status

    old_department = (
        db.get(Department, old_department_id)
        if old_department_id is not None
        else None
    )

    incident.department_id = department.id
    incident.assigned_to_id = payload.assigned_to_id
    incident.assignment_source = "admin"

    if incident.status == "submitted":
        incident.status = "assigned"

    if old_department_id is not None:
        history_action = "reassigned"
        history_description = (
            f"Admin reassigned incident from "
            f"{old_department.name if old_department else 'previous department'} "
            f"to {department.name}. "
            f"Previous assignment source: {old_source or 'unknown'}. "
            "Assignment source is now admin."
        )
    else:
        history_action = "assigned"
        history_description = (
            f"Admin manually assigned incident to {department.name}."
        )

    history = IncidentHistory(
        incident_id=incident.id,
        actor_id=current_user.id,
        action=history_action,
        description=history_description,
        old_status=old_status,
        new_status=incident.status,
    )
    db.add(history)

    notification = Notification(
        department_id=department.id,
        incident_id=incident.id,
        title="Incident Assigned by Admin",
        message=(
            f'Admin assigned incident "{incident.title}" '
            f"to {department.name}. "
            f"Category: {incident.category}. "
            f"Priority: {incident.priority}. "
            f"Location: {incident.location}."
        ),
        notification_type="incident_assigned",
        is_read=False,
    )
    db.add(notification)

    db.commit()
    db.refresh(incident)
    db.refresh(notification)

    background_tasks.add_task(
        manager.notify_department_and_admins,
        department.id,
        build_notification_event(notification),
    )

    return incident


@router.patch("/{incident_id}/status", response_model=IncidentResponse)
def update_incident_status(
    incident_id: int,
    payload: IncidentStatusUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    require_role(current_user, ["admin", "department"])

    incident = get_accessible_incident(db, incident_id, current_user)

    old_status = incident.status
    new_status = payload.status

    if old_status == new_status:
        raise HTTPException(
            status_code=400,
            detail="Incident already has this status.",
        )

    if old_status in ("resolved", "rejected"):
        raise HTTPException(
            status_code=400,
            detail="Closed incidents cannot be updated.",
        )

    if current_user.role == "department":
        allowed_transitions = {
            "assigned": ["acknowledged", "in_progress", "resolved"],
            "acknowledged": ["in_progress", "resolved"],
            "in_progress": ["resolved"],
        }

        if new_status not in allowed_transitions.get(old_status, []):
            raise HTTPException(
                status_code=400,
                detail="Invalid department status transition.",
            )

    incident.status = new_status

    if new_status == "resolved":
        incident.resolved_at = datetime.now(timezone.utc)
        incident.resolution_details = payload.resolution_details.strip()

    db.add(
        IncidentHistory(
            incident_id=incident.id,
            actor_id=current_user.id,
            action="status_updated",
            description=(
                payload.resolution_details.strip()
                if new_status == "resolved"
                else payload.description or (
                    f"Incident status changed from {old_status} to {new_status}."
                )
            ),
            old_status=old_status,
            new_status=new_status,
        )
    )

    # Notify the original student or lecturer.
    if incident.reporter_id is not None:
        reporter_notification = Notification(
            user_id=incident.reporter_id,
            incident_id=incident.id,
            title="Incident Status Updated",
            message=(
                f"Your incident '{incident.title}' status changed "
                f"from {old_status.replace('_', ' ')} "
                f"to {new_status.replace('_', ' ')}."
            ),
            notification_type="incident_status_updated",
            is_read=False,
        )

        db.add(reporter_notification)

    db.commit()
    db.refresh(incident)

    if incident.reporter_id is not None:
        db.refresh(reporter_notification)
        background_tasks.add_task(
            manager.notify_user_and_admins,
            incident.reporter_id,
            build_notification_event(reporter_notification),
        )

    return incident
