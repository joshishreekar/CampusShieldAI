
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import Department, Incident, User


router = APIRouter(
    prefix="/api/analytics",
    tags=["Analytics"],
)


def require_admin(current_user: User):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin can access analytics",
        )


def count_records(db: Session, model, *conditions):
    query = select(func.count()).select_from(model)

    if conditions:
        query = query.where(*conditions)

    return db.scalar(query) or 0


@router.get("/admin-summary")
def get_admin_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    total_users = count_records(db, User)

    active_users = count_records(
        db, User, User.is_active.is_(True)
    )

    inactive_users = count_records(
        db, User, User.is_active.is_(False)
    )

    total_departments = count_records(db, Department)

    active_departments = count_records(
        db, Department, Department.is_active.is_(True)
    )

    total_incidents = count_records(db, Incident)

    pending_incidents = count_records(
        db,
        Incident,
        Incident.status.in_([
            "submitted",
            "acknowledged",
            "assigned",
            "in_progress",
        ]),
    )

    resolved_incidents = count_records(
        db, Incident, Incident.status == "resolved"
    )

    rejected_incidents = count_records(
        db, Incident, Incident.status == "rejected"
    )

    return {
        "total_users": total_users,
        "active_users": active_users,
        "inactive_users": inactive_users,
        "total_departments": total_departments,
        "active_departments": active_departments,
        "total_incidents": total_incidents,
        "pending_incidents": pending_incidents,
        "resolved_incidents": resolved_incidents,
        "rejected_incidents": rejected_incidents,
    }


@router.get("/admin-analytics")
def get_admin_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    # Incident breakdown by status
    status_query = (
        select(
            Incident.status,
            func.count(Incident.id).label("count"),
        )
        .group_by(Incident.status)
        .order_by(Incident.status)
    )

    status_breakdown = [
        {
            "status": row.status,
            "count": row.count,
        }
        for row in db.execute(status_query)
    ]

    # Incident breakdown by priority
    priority_query = (
        select(
            Incident.priority,
            func.count(Incident.id).label("count"),
        )
        .group_by(Incident.priority)
        .order_by(Incident.priority)
    )

    priority_breakdown = [
        {
            "priority": row.priority,
            "count": row.count,
        }
        for row in db.execute(priority_query)
    ]

    # Complaint versus SOS breakdown
    type_query = (
        select(
            Incident.incident_type,
            func.count(Incident.id).label("count"),
        )
        .group_by(Incident.incident_type)
        .order_by(Incident.incident_type)
    )

    type_breakdown = [
        {
            "incident_type": row.incident_type,
            "count": row.count,
        }
        for row in db.execute(type_query)
    ]

    # Department-wise incident breakdown
    department_query = (
        select(
            Department.id.label("department_id"),
            func.coalesce(
                Department.name,
                "Unassigned",
            ).label("department_name"),
            func.count(Incident.id).label("incident_count"),
        )
        .select_from(Incident)
        .outerjoin(
            Department,
            Incident.department_id == Department.id,
        )
        .group_by(
            Department.id,
            Department.name,
        )
        .order_by(
            func.count(Incident.id).desc()
        )
    )

    department_breakdown = [
        {
            "department_id": row.department_id,
            "department_name": row.department_name,
            "incident_count": row.incident_count,
        }
        for row in db.execute(department_query)
    ]

    return {
        "status_breakdown": status_breakdown,
        "priority_breakdown": priority_breakdown,
        "type_breakdown": type_breakdown,
        "department_breakdown": department_breakdown,
    }



@router.get("/department-summary")
def get_department_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "department":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Department accounts can access department statistics",
        )

    if current_user.department_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your account is not linked to a department",
        )

    department_filter = Incident.department_id == current_user.department_id

    total_assigned = count_records(
        db, Incident, department_filter
    )

    pending_incidents = count_records(
        db,
        Incident,
        department_filter,
        Incident.status.in_([
            "submitted",
            "assigned",
            "acknowledged",
        ]),
    )

    in_progress_incidents = count_records(
        db,
        Incident,
        department_filter,
        Incident.status == "in_progress",
    )

    resolved_incidents = count_records(
        db,
        Incident,
        department_filter,
        Incident.status == "resolved",
    )

    return {
        "department_id": current_user.department_id,
        "total_assigned": total_assigned,
        "pending_incidents": pending_incidents,
        "in_progress_incidents": in_progress_incidents,
        "resolved_incidents": resolved_incidents,
    }

