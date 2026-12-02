from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class AIAlert(Base):
    __tablename__ = "ai_alerts"

    __table_args__ = (
        CheckConstraint(
            "alert_type IN ('crowd', 'fire', 'smoke', "
            "'fighting', 'electrical_hazard', 'fall')",
            name="ck_ai_alerts_alert_type",
        ),
        CheckConstraint(
            "status IN ('pending', 'confirmed', 'false_positive', 'escalated')",
            name="ck_ai_alerts_status",
        ),
        Index(
            "ix_ai_alerts_status_created",
            "status",
            "created_at",
        ),
        Index(
            "ix_ai_alerts_camera_created",
            "camera_id",
            "created_at",
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    camera_id: Mapped[int] = mapped_column(
        ForeignKey("camera_sources.id", ondelete="CASCADE"),
        nullable=False,
    )

    notification_id: Mapped[int | None] = mapped_column(
        ForeignKey("notifications.id", ondelete="SET NULL"),
        unique=True,
        nullable=True,
    )

    incident_id: Mapped[int | None] = mapped_column(
        ForeignKey("incidents.id", ondelete="SET NULL"),
        nullable=True,
    )

    alert_type: Mapped[str] = mapped_column(
        String(50),
        default="crowd",
        server_default="crowd",
        nullable=False,
    )

    detected_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    threshold: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    snapshot_filename: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="pending",
        server_default="pending",
        nullable=False,
    )

    reviewed_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    verification_notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    verified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

