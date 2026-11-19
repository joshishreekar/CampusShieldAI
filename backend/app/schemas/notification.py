
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    department_id: int | None
    user_id: int | None
    incident_id: int | None
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: datetime
