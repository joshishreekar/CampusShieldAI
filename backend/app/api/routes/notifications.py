
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.api.deps import get_current_user
from app.models.notification import Notification
from app.schemas.notification import NotificationResponse


router = APIRouter(
    prefix="/api/notifications",
    tags=["Notifications"],
)


def get_notification_scope(current_user):
    if current_user.role == "admin":
        return None

    if current_user.role == "department":
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail="Your account is not linked to a department.",
            )

        return Notification.department_id == current_user.department_id

    if current_user.role in ["student", "lecturer"]:
        return Notification.user_id == current_user.id

    raise HTTPException(
        status_code=403,
        detail="You are not authorized to access notifications.",
    )


def get_recipient_scope(current_user):
    if current_user.role == "admin":
        return None

    if current_user.role == "department":
        return Notification.department_id == current_user.department_id

    if current_user.role in ["student", "lecturer"]:
        return Notification.user_id == current_user.id

    raise HTTPException(
        status_code=403,
        detail="Only notification recipients can mark notifications as read.",
    )


@router.get("", response_model=list[NotificationResponse])
def list_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    scope = get_notification_scope(current_user)

    query = select(Notification)

    if scope is not None:
        query = query.where(scope)

    query = query.order_by(Notification.created_at.desc())

    return list(db.scalars(query).all())


@router.get("/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    scope = get_notification_scope(current_user)

    query = (
        select(func.count())
        .select_from(Notification)
        .where(Notification.is_read.is_(False))
    )

    if scope is not None:
        query = query.where(scope)

    count = db.scalar(query)

    return {"unread_count": count or 0}


@router.patch(
    "/{notification_id}/read",
    response_model=NotificationResponse,
)
def mark_notification_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    scope = get_recipient_scope(current_user)

    query = select(Notification).where(
        Notification.id == notification_id
    )

    if scope is not None:
        query = query.where(scope)

    notification = db.scalar(query)

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found.",
        )

    notification.is_read = True

    db.commit()
    db.refresh(notification)

    return notification
