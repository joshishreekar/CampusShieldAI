
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


IncidentType = Literal["complaint", "sos"]
IncidentPriority = Literal["low", "medium", "high", "critical"]
IncidentStatus = Literal[
    "submitted",
    "acknowledged",
    "assigned",
    "in_progress",
    "resolved",
    "rejected",
]



class IncidentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10)
    incident_type: IncidentType
    location: str = Field(min_length=2, max_length=255)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)

    @model_validator(mode="after")
    def validate_coordinates(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "Both latitude and longitude must be provided together."
            )
        return self


class EmergencySOSCreate(BaseModel):
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)

    @model_validator(mode="after")
    def validate_coordinates(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "Both latitude and longitude must be provided together."
            )

        return self


class IncidentStatusUpdate(BaseModel):
    status: IncidentStatus
    description: str | None = None
    resolution_details: str | None = Field(
        default=None,
        min_length=10,
        max_length=5000,
    )

    @model_validator(mode="after")
    def validate_resolution_details(self):
        if self.status == "resolved":
            if not self.resolution_details or not self.resolution_details.strip():
                raise ValueError(
                    "Resolution details are required when resolving an incident."
                )

        return self


class IncidentAssignment(BaseModel):
    department_id: int = Field(gt=0)
    assigned_to_id: int | None = Field(default=None, gt=0)


class IncidentHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    actor_id: int | None
    action: str
    description: str
    old_status: str | None
    new_status: str | None
    created_at: datetime


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    incident_type: IncidentType
    category: str
    priority: IncidentPriority
    status: IncidentStatus
    location: str
    source: str
    reporter_id: int
    department_id: int | None
    assigned_to_id: int | None
    assignment_source: str | None
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None
    resolution_details: str | None
    latitude: float | None
    longitude: float | None



class ComplaintAIRecommendationRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
