from datetime import datetime

from pydantic import BaseModel, ConfigDict


class EvidenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    uploaded_by_id: int | None
    original_filename: str
    content_type: str
    file_size: int
    created_at: datetime