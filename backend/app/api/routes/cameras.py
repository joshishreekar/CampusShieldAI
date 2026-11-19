
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field, ConfigDict, model_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import CameraSource, Department, User
from app.services.camera_runtime import camera_runtime
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi.responses import FileResponse

from app.core.config import settings
from app.models import AIAlert

router = APIRouter(
    prefix="/api/cameras",
    tags=["Camera Source Management"],
)


class CameraSourceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    source_type: str
    device_index: int | None = Field(default=None, ge=0)
    source_uri: str | None = None
    location: str | None = Field(default=None, max_length=250)
    description: str | None = None
    crowd_threshold: int = Field(default=5, ge=1, le=500)
    @model_validator(mode="after")
    def validate_source(self):
        self.name = self.name.strip()

        if self.source_type not in ("webcam", "sample_video", "ip_camera"):
            raise ValueError("Invalid camera source type.")

        if self.source_type == "webcam":
            if self.device_index is None:
                raise ValueError("Webcam device index is required.")
            if self.source_uri:
                raise ValueError("Webcam must not have a source URI.")

        elif self.source_type == "sample_video":
            if not self.source_uri or not self.source_uri.strip():
                raise ValueError("Sample video path is required.")

            path = self.source_uri.strip().replace(chr(92), "/")
            if path.startswith("/") or ".." in path.split("/"):
                raise ValueError("Use a safe relative video path.")

            self.source_uri = path
            self.device_index = None

        elif self.source_type == "ip_camera":
            if not self.source_uri:
                raise ValueError("IP camera stream URL is required.")

            stream_url = self.source_uri.strip()
            parsed = urlsplit(stream_url)

            if (
                parsed.scheme not in ("rtsp", "rtsps", "http", "https")
                or not parsed.hostname
            ):
                raise ValueError(
                    "Enter a valid RTSP, RTSPS, HTTP or HTTPS stream URL."
                )

            if parsed.username or parsed.password:
                raise ValueError(
                    "Do not include camera usernames or passwords in the stream URL."
                )

            if parsed.query or parsed.fragment:
                raise ValueError(
                    "Do not include query parameters or fragments in the stream URL."
                )

            self.source_uri = stream_url
            self.device_index = None

        if self.location is not None:
            self.location = self.location.strip() or None

        if self.description is not None:
            self.description = self.description.strip() or None

        return self


class CameraSourceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    location: str | None = Field(default=None, max_length=250)
    description: str | None = None
    is_active: bool | None = None
    crowd_threshold: int | None = Field(default=None, ge=1, le=500)

    model_config = ConfigDict(extra="forbid")


def require_admin(user: User):
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin can manage camera sources.",
        )


def require_camera_view_access(user: User, db: Session):
    if user.role == "admin":
        return

    if user.role != "department" or user.department_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view camera sources.",
        )

    security_department = db.scalar(
        select(Department).where(Department.code == "SECURITY")
    )

    if not security_department or user.department_id != security_department.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the Security Department can view camera sources.",
        )


def camera_response(camera: CameraSource):
    return {
        "id": camera.id,
        "name": camera.name,
        "source_type": camera.source_type,
        "device_index": camera.device_index,
        "location": camera.location,
        "description": camera.description,
        "crowd_threshold": camera.crowd_threshold,
        "is_active": camera.is_active,
        "status": camera.status,
        "created_by_id": camera.created_by_id,
        "created_at": camera.created_at,
        "updated_at": camera.updated_at,
        
    }


@router.get("")
def list_camera_sources(
    include_inactive: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    query = select(CameraSource)

    if current_user.role != "admin" or not include_inactive:
        query = query.where(CameraSource.is_active.is_(True))

    cameras = db.scalars(
        query.order_by(CameraSource.created_at.desc())
    ).all()

    return [camera_response(camera) for camera in cameras]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_camera_source(
    payload: CameraSourceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    camera = CameraSource(
        name=payload.name,
        source_type=payload.source_type,
        device_index=payload.device_index,
        source_uri=payload.source_uri,
        location=payload.location,
        description=payload.description,
        crowd_threshold=payload.crowd_threshold,
        is_active=True,
        status="unknown",
        created_by_id=current_user.id,
    )

    db.add(camera)
    db.commit()
    db.refresh(camera)

    return camera_response(camera)


@router.patch("/{camera_id}")
def update_camera_source(
    camera_id: int,
    payload: CameraSourceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    camera = db.get(CameraSource, camera_id)

    if not camera:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camera source not found.",
        )

    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip() or None
        setattr(camera, field, value)

    if not camera.name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Camera name cannot be empty.",
        )

    db.commit()
    db.refresh(camera)

    return camera_response(camera)



@router.patch("/{camera_id}/status")
def update_camera_status(
    camera_id: int,
    is_active: bool,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    camera = db.get(CameraSource, camera_id)

    if not camera:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camera source not found.",
        )

    # Stop an active webcam before deactivating its source.
    if not is_active:
        camera_runtime.stop_camera(camera_id)

    camera.is_active = is_active
    camera.status = (
        "unknown" if is_active else "offline"
    )

    db.commit()
    db.refresh(camera)

    return camera_response(camera)




@router.post("/{camera_id}/start")
def start_camera_monitoring(
    camera_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    camera = db.get(CameraSource, camera_id)

    if not camera:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camera source not found.",
        )

    if not camera.is_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This camera source is inactive.",
        )

    if camera.source_type not in (
        "webcam",
        "sample_video",
        "ip_camera",
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported camera source type.",
        )

    try:
        result = camera_runtime.start_camera(
            camera_id=camera.id,
            source_type=camera.source_type,
            device_index=camera.device_index,
            source_uri=camera.source_uri,
            crowd_threshold=camera.crowd_threshold,
        )
    except (ValueError, RuntimeError) as exc:
        if camera.status != "offline":
            camera.status = "offline"
            db.commit()

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    actual_status = result["status"]

    if camera.status != actual_status:
        camera.status = actual_status
        db.commit()

    if camera.source_type == "sample_video":
        message = (
            "Sample CCTV video processing started."
            if result["running"]
            else "Sample CCTV video could not start."
        )

    elif camera.source_type == "ip_camera":
        message = (
            "IP camera monitoring started."
            if result["running"]
            else "IP camera stream could not start."
        )

    else:
        message = (
            "Webcam monitoring started."
            if result["running"]
            else "Webcam session could not start."
        )

    return {
        "message": message,
        **result,
    }


@router.post("/{camera_id}/stop")
def stop_camera_monitoring(
    camera_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    camera = db.get(CameraSource, camera_id)

    if not camera:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camera source not found.",
        )

    result = camera_runtime.stop_camera(camera_id)

    if result["stopped"] and camera.status != "offline":
        camera.status = "offline"
        db.commit()

    return {
        "message": (
            "Webcam monitoring stopped."
            if result["stopped"]
            else "Camera thread has not stopped yet."
        ),
        **result,
    }


@router.get("/{camera_id}/runtime")
def get_camera_runtime_status(
    camera_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    camera = db.get(CameraSource, camera_id)

    if not camera:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camera source not found.",
        )

    result = camera_runtime.get_status(
        camera_id,
        crowd_threshold=camera.crowd_threshold,
    )

    actual_status = result["status"]

    # Commit only when the status actually changes.
    if camera.status != actual_status:
        camera.status = actual_status
        db.commit()

    return result



@router.get("/{camera_id}/frame")
def get_camera_frame(
    camera_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    camera = db.get(CameraSource, camera_id)

    if not camera:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Camera source not found.",
        )

    if not camera.is_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This camera source is inactive.",
        )

    frame = camera_runtime.get_latest_frame(camera_id)

    if frame is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No camera frame is currently available.",
        )

    return Response(
        content=frame,
        media_type="image/jpeg",
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "Pragma": "no-cache",
        },
    )


# ============================================================
# AI ALERT HUMAN VERIFICATION
# ============================================================

class AIAlertVerificationIn(BaseModel):
    status: Literal["confirmed", "false_positive"]
    notes: str | None = Field(default=None, max_length=2000)


@router.get("/ai-alerts")
def list_ai_alerts(
    alert_status: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    if alert_status and alert_status not in (
        "pending",
        "confirmed",
        "false_positive",
        "escalated",
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid AI alert status filter.",
        )

    statement = (
        select(AIAlert, CameraSource)
        .join(CameraSource, AIAlert.camera_id == CameraSource.id)
        .order_by(AIAlert.created_at.desc())
        .limit(limit)
    )

    if alert_status:
        statement = statement.where(AIAlert.status == alert_status)

    rows = db.execute(statement).all()

    results = []

    for alert, camera in rows:
        reviewer = (
            db.get(User, alert.reviewed_by_id)
            if alert.reviewed_by_id
            else None
        )

        results.append({
            "id": alert.id,
            "camera_id": alert.camera_id,
            "camera_name": camera.name,
            "camera_location": camera.location,
            "alert_type": alert.alert_type,
            "detected_count": alert.detected_count,
            "threshold": alert.threshold,
            "status": alert.status,
            "snapshot_available": bool(alert.snapshot_filename),
            "created_at": alert.created_at,
            "reviewed_by_id": alert.reviewed_by_id,
            "reviewed_by": reviewer.full_name if reviewer else None,
            "verification_notes": alert.verification_notes,
            "verified_at": alert.verified_at,
            "incident_id": alert.incident_id,
        })

    return {
        "total": len(results),
        "alerts": results,
    }


@router.get("/ai-alerts/{alert_id}/snapshot")
def get_ai_alert_snapshot(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    alert = db.get(AIAlert, alert_id)

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI alert not found.",
        )

    if not alert.snapshot_filename:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No snapshot is available for this alert.",
        )

    # Accept only a plain JPEG filename, never a directory or path.
    filename = alert.snapshot_filename

    if (
        Path(filename).name != filename
        or not filename.lower().endswith(".jpg")
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid snapshot reference.",
        )

    snapshot_directory = (
        Path(settings.upload_dir).resolve() / "ai_alerts"
    ).resolve()

    snapshot_path = (snapshot_directory / filename).resolve()

    if snapshot_path.parent != snapshot_directory or not snapshot_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Snapshot file not found.",
        )

    return FileResponse(
        path=str(snapshot_path),
        media_type="image/jpeg",
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "Pragma": "no-cache",
        },
    )


@router.patch("/ai-alerts/{alert_id}/verify")
def verify_ai_alert(
    alert_id: int,
    payload: AIAlertVerificationIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_camera_view_access(current_user, db)

    # Lock the row so two reviewers cannot simultaneously review
    # the same pending alert.
    alert = db.scalar(
        select(AIAlert)
        .where(AIAlert.id == alert_id)
        .with_for_update()
    )

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI alert not found.",
        )

    if alert.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This AI alert has already been reviewed.",
        )

    alert.status = payload.status
    alert.reviewed_by_id = current_user.id
    alert.verification_notes = (
        payload.notes.strip() or None
        if payload.notes is not None
        else None
    )
    alert.verified_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(alert)

    return {
        "message": (
            "AI alert confirmed."
            if alert.status == "confirmed"
            else "AI alert marked as a false positive."
        ),
        "id": alert.id,
        "status": alert.status,
        "reviewed_by_id": alert.reviewed_by_id,
        "verification_notes": alert.verification_notes,
        "verified_at": alert.verified_at,
        "incident_created": False,
    }
