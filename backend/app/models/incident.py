
from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    ForeignKey,
    Index,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Incident(Base):
    __tablename__ = "incidents"

    __table_args__ = (
        CheckConstraint(
            "incident_type IN ('complaint', 'sos')",
            name="check_incident_type",
        ),
        CheckConstraint(
            "priority IN ('low', 'medium', 'high', 'critical')",
            name="check_incident_priority",
        ),
        CheckConstraint(
            "status IN ('submitted', 'acknowledged', 'assigned', "
            "'in_progress', 'resolved', 'rejected')",
            name="check_incident_status",
        ),
        CheckConstraint(
            "source IN ('manual', 'cctv', 'webcam')",
            name="check_incident_source",
        ),
        Index("ix_incidents_status_priority", "status", "priority"),
        Index("ix_incidents_department_status", "department_id", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    incident_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    priority: Mapped[str] = mapped_column(
        String(20),
        default="medium",
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="submitted",
        nullable=False,
    )

    location: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    latitude: Mapped[float | None] = mapped_column(
    Float,
    nullable=True,
    )

    longitude: Mapped[float | None] = mapped_column(
    Float,
    nullable=True,
    )

    source: Mapped[str] = mapped_column(
        String(20),
        default="manual",
        nullable=False,
    )

    reporter_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    department_id: Mapped[int | None] = mapped_column(
        ForeignKey("departments.id", ondelete="SET NULL"),
        nullable=True,
    )

    assigned_to_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    assignment_source: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    resolution_details: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    reporter: Mapped["User"] = relationship(
        foreign_keys=[reporter_id],
        back_populates="reported_incidents",
    )

    assigned_to: Mapped["User | None"] = relationship(
        foreign_keys=[assigned_to_id],
        back_populates="assigned_incidents",
    )

    department: Mapped["Department | None"] = relationship(
        back_populates="incidents",
    )

    history: Mapped[list["IncidentHistory"]] = relationship(
        back_populates="incident",
        cascade="all, delete-orphan",
        order_by="IncidentHistory.created_at",
    )

    evidence: Mapped[list["IncidentEvidence"]] = relationship(
        back_populates="incident",
        cascade="all, delete-orphan",
    )