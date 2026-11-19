
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base


class CameraSource(Base):
    __tablename__ = "camera_sources"

    __table_args__ = (
        CheckConstraint(
            "source_type IN ('webcam', 'sample_video', 'ip_camera')",
            name="ck_camera_sources_source_type",
        ),
        CheckConstraint(
            "status IN ('unknown', 'online', 'offline')",
            name="ck_camera_sources_status",
        ),
        CheckConstraint(
            "crowd_threshold >= 1 AND crowd_threshold <= 500",
            name="ck_camera_sources_crowd_threshold",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    source_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    # Webcam device index, for example 0 or 1.
    device_index: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    # Video file path or IP camera stream address.
    # Camera credentials must not be embedded in this value.
    source_uri: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    location: Mapped[str | None] = mapped_column(
        String(250),
        nullable=True,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    crowd_threshold: Mapped[int] = mapped_column(
    Integer,
    default=5,
    server_default="5",
    nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="unknown",
        nullable=False,
    )

    created_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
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
