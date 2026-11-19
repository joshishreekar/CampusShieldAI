
import uuid
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.incident import Incident
from app.models.incident_evidence import IncidentEvidence
from app.schemas.evidence import EvidenceResponse


router = APIRouter(
    prefix="/api/evidence",
    tags=["Incident Evidence"],
)


MAX_IMAGE_SIZE = 5 * 1024 * 1024
MAX_VIDEO_SIZE = 25 * 1024 * 1024
MAX_FILES_PER_INCIDENT = 5

ALLOWED_FILES = {
    ".jpg": ("image/jpeg", MAX_IMAGE_SIZE),
    ".jpeg": ("image/jpeg", MAX_IMAGE_SIZE),
    ".png": ("image/png", MAX_IMAGE_SIZE),
    ".webp": ("image/webp", MAX_IMAGE_SIZE),
    ".mp4": ("video/mp4", MAX_VIDEO_SIZE),
    ".webm": ("video/webm", MAX_VIDEO_SIZE),
}


def get_accessible_incident(db, incident_id, user):
    incident = db.get(Incident, incident_id)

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
            raise HTTPException(
                status_code=403,
                detail="You cannot access this incident's evidence.",
            )
        return incident

    if user.role in ("student", "lecturer"):
        if incident.reporter_id != user.id:
            raise HTTPException(
                status_code=403,
                detail="You cannot access this incident's evidence.",
            )
        return incident

    raise HTTPException(
        status_code=403,
        detail="Access denied.",
    )


def validate_file_signature(extension, content):
    if extension in (".jpg", ".jpeg"):
        return content.startswith(b"\xff\xd8\xff")

    if extension == ".png":
        return content.startswith(
            b"\x89PNG\r\n\x1a\n"
        )

    if extension == ".webp":
        return (
            len(content) >= 12
            and content[:4] == b"RIFF"
            and content[8:12] == b"WEBP"
        )

    if extension == ".mp4":
        return (
            len(content) >= 12
            and content[4:8] == b"ftyp"
        )

    if extension == ".webm":
        return content.startswith(
            b"\x1a\x45\xdf\xa3"
        )

    return False


def get_evidence_directory():
    directory = (
        Path(settings.upload_dir).resolve() / "evidence"
    )
    directory.mkdir(parents=True, exist_ok=True)
    return directory


@router.post(
    "/incidents/{incident_id}",
    response_model=EvidenceResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_incident_evidence(
    incident_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    incident = get_accessible_incident(
        db,
        incident_id,
        current_user,
    )

    if current_user.role not in ("student", "lecturer"):
        raise HTTPException(
            status_code=403,
            detail="Only the incident reporter can upload evidence.",
        )

    if incident.reporter_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only upload evidence to your own incident.",
        )

    if incident.incident_type != "complaint":
        raise HTTPException(
            status_code=400,
            detail="Evidence uploads are currently available for complaints only.",
        )

    original_name = (
        (file.filename or "attachment")
        .replace("\\", "/")
        .split("/")[-1]
    )

    extension = Path(original_name).suffix.lower()

    if extension not in ALLOWED_FILES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Upload JPG, JPEG, PNG, WEBP, MP4 or WEBM.",
        )

    expected_type, max_size = ALLOWED_FILES[extension]

    if file.content_type != expected_type:
        raise HTTPException(
            status_code=400,
            detail="File content type does not match its extension.",
        )

    count = db.scalar(
        select(func.count(IncidentEvidence.id)).where(
            IncidentEvidence.incident_id == incident_id
        )
    )

    if count >= MAX_FILES_PER_INCIDENT:
        raise HTTPException(
            status_code=400,
            detail="A maximum of 5 attachments is allowed per complaint.",
        )

    content = await file.read(max_size + 1)
    await file.close()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The selected file is empty.",
        )

    if len(content) > max_size:
        raise HTTPException(
            status_code=413,
            detail=(
                "File is too large. Maximum size is "
                f"{max_size // (1024 * 1024)} MB."
            ),
        )

    if not validate_file_signature(extension, content):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file does not match the selected file type.",
        )

    directory = get_evidence_directory()

    stored_filename = f"{uuid.uuid4().hex}{extension}"
    file_path = directory / stored_filename

    safe_original_name = original_name[:255]

    try:
        with file_path.open("xb") as output:
            output.write(content)

        evidence = IncidentEvidence(
            incident_id=incident_id,
            uploaded_by_id=current_user.id,
            original_filename=safe_original_name,
            stored_filename=stored_filename,
            content_type=expected_type,
            file_size=len(content),
        )

        db.add(evidence)
        db.commit()
        db.refresh(evidence)

        return evidence

    except Exception:
        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise


@router.get(
    "/incidents/{incident_id}",
    response_model=list[EvidenceResponse],
)
def list_incident_evidence(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    incident = get_accessible_incident(
        db,
        incident_id,
        current_user,
    )

    query = (
        select(IncidentEvidence)
        .where(IncidentEvidence.incident_id == incident.id)
        .order_by(IncidentEvidence.created_at.asc())
    )

    return list(db.scalars(query).all())


@router.get("/{evidence_id}/file")
def download_incident_evidence(
    evidence_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    evidence = db.get(IncidentEvidence, evidence_id)

    if not evidence:
        raise HTTPException(
            status_code=404,
            detail="Evidence not found.",
        )

    get_accessible_incident(
        db,
        evidence.incident_id,
        current_user,
    )

    file_path = (
        get_evidence_directory() / evidence.stored_filename
    )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Evidence file is missing from storage.",
        )

    return FileResponse(
        path=file_path,
        media_type=evidence.content_type,
        filename=evidence.original_filename,
        content_disposition_type="inline",
        headers={
            "X-Content-Type-Options": "nosniff",
        },
    )
