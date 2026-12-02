import asyncio
from collections import deque
import logging
import sys
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

import cv2
logger = logging.getLogger(__name__)

# CampusShield project root / sample_videos
PROJECT_ROOT = Path(__file__).resolve().parents[3]
SAMPLE_VIDEO_DIR = (PROJECT_ROOT / "sample_videos").resolve()

# Make the project-root ai_engine package available to the backend.
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Run YOLO on every fifth frame to reduce CPU load.
DETECTION_INTERVAL = 5

FIRE_SMOKE_INTERVAL = 1.0
FIRE_ALERT_CONFIRMATION_COUNT = 2
FIRE_ALERT_CONFIRMATION_WINDOW = 3
FIRE_ALERT_COOLDOWN = 60.0

FALL_DETECTION_INTERVAL = 1.0
FALL_PERSISTENCE_SECONDS = 2.0
FALL_ALERT_COOLDOWN = 60.0


class CameraSession:
    """Manages one OpenCV camera or video capture session."""

    def __init__(
        self,
        camera_id: int,
        capture,
        source_type: str = "webcam",
        frame_interval: float = 0,
        detector=None,
        crowd_threshold: int = 5,
        crowd_alert_callback=None,
        fire_smoke_detector=None,
        fire_alert_callback=None,
        fire_smoke_initialization_error=None,
        fall_detector=None,
        fall_alert_callback=None,
        fall_initialization_error=None,
    ):
        self.camera_id = camera_id
        self.capture = capture
        self.source_type = source_type
        self.frame_interval = frame_interval
        self.detector = detector
        self.crowd_threshold = crowd_threshold
        self.person_count = 0
        self.crowd_alert_callback = crowd_alert_callback
        self.crowd_active = False

        self.fire_smoke_detector = fire_smoke_detector
        self.fire_alert_callback = fire_alert_callback
        self.latest_fire_smoke_detections = []
        self.fire_smoke_detection_error = fire_smoke_initialization_error
        self.fire_smoke_frames_processed = 0
        self.last_fire_smoke_inference_at = 0.0
        self.fire_smoke_history = {
            "fire": deque(maxlen=FIRE_ALERT_CONFIRMATION_WINDOW),
            "smoke": deque(maxlen=FIRE_ALERT_CONFIRMATION_WINDOW),
        }
        self.fire_alert_last_sent = {}

        self.fall_detector = fall_detector
        self.fall_alert_callback = fall_alert_callback
        self.latest_fall_detections = []
        self.fall_detection_error = fall_initialization_error
        self.fall_frames_processed = 0
        self.last_fall_inference_at = 0.0
        self.fall_candidate_since = None
        self.fall_alert_last_sent = 0.0
        self.fall_alert_active = False

        self.stop_event = threading.Event()
        self.thread = None
        self.lock = threading.RLock()

        self.status = "starting"
        self.error = None
        self.completion_message = None
        self.frames_read = 0
        self.last_frame_at = None
        self.latest_frame = None

        self.latest_detections = []
        self.detection_error = None
        self.detection_frames_processed = 0

    def start(self):
        self.thread = threading.Thread(
            target=self._capture_loop,
            name=f"campusshield-camera-{self.camera_id}",
            daemon=True,
        )
        self.thread.start()

    def _capture_loop(self):
        next_frame_at = time.monotonic()

        try:
            while not self.stop_event.is_set():
                success, frame = self.capture.read()

                if not success:
                    if not self.stop_event.is_set():
                        with self.lock:
                            if self.source_type == "sample_video":
                                self.completion_message = (
                                    "Sample CCTV video playback completed."
                                )
                            else:
                                self.error = (
                                    "Camera stopped returning frames."
                                )
                    break

                # Run YOLO periodically instead of on every frame.
                if (
                    self.detector is not None
                    and self.frames_read % DETECTION_INTERVAL == 0
                ):
                    try:
                        detections = self.detector.detect(frame)

                        crowd_alert_data = None

                        with self.lock:
                            self.latest_detections = detections

                            # Count only YOLO detections classified as people.
                            self.person_count = sum(
                                1
                                for detection in detections
                                if detection.get("class_name") == "person"
                            )

                            # Trigger only once when the threshold is crossed.
                            if (
                                self.person_count >= self.crowd_threshold
                                and not self.crowd_active
                            ):
                                self.crowd_active = True
                                crowd_alert_data = (
                                self.camera_id,
                                self.person_count,
                                self.crowd_threshold,
                                frame.copy(),
                            )

                            # Reset when the crowd count falls below threshold.
                            elif self.person_count < self.crowd_threshold:
                                self.crowd_active = False

                            self.detection_error = None
                            self.detection_frames_processed += 1

                        # Save and broadcast the alert outside the session lock.
                        if crowd_alert_data and self.crowd_alert_callback:
                            try:
                                self.crowd_alert_callback(*crowd_alert_data)
                            except Exception:
                                logger.exception(
                                    "Crowd alert callback failed for camera %s.",
                                    self.camera_id,
                                )

                    except Exception as exc:
                        # A detection failure must not stop camera capture.
                        with self.lock:
                            self.detection_error = str(exc)

                # Run Firewatch separately at a controlled interval.
                now = time.monotonic()
                if (
                    self.fire_smoke_detector is not None
                    and now - self.last_fire_smoke_inference_at
                    >= FIRE_SMOKE_INTERVAL
                ):
                    self.last_fire_smoke_inference_at = now
                    try:
                        fire_detections = self.fire_smoke_detector.detect(frame)
                        confirmed_alerts = []

                        with self.lock:
                            self.latest_fire_smoke_detections = fire_detections

                            for alert_type in ("fire", "smoke"):
                                detected_now = any(
                                    item.get("class_name") == alert_type
                                    for item in fire_detections
                                )
                                history = self.fire_smoke_history[alert_type]
                                history.append(detected_now)

                                last_sent = self.fire_alert_last_sent.get(
                                    alert_type, 0.0
                                )
                                if (
                                    sum(history) >= FIRE_ALERT_CONFIRMATION_COUNT
                                    and now - last_sent >= FIRE_ALERT_COOLDOWN
                                ):
                                    self.fire_alert_last_sent[alert_type] = now
                                    confirmed_alerts.append(alert_type)

                            self.fire_smoke_detection_error = None
                            self.fire_smoke_frames_processed += 1

                        if self.fire_alert_callback:
                            for alert_type in confirmed_alerts:
                                try:
                                    self.fire_alert_callback(
                                        self.camera_id,
                                        alert_type,
                                        snapshot_frame=frame.copy(),
                                    )
                                except Exception:
                                    logger.exception(
                                        "Fire/smoke alert callback failed for camera %s.",
                                        self.camera_id,
                                    )

                    except Exception as exc:
                        with self.lock:
                            self.fire_smoke_detection_error = str(exc)

                # Run the fall model separately to limit CPU usage.
                now = time.monotonic()
                if (
                    self.fall_detector is not None
                    and now - self.last_fall_inference_at
                    >= FALL_DETECTION_INTERVAL
                ):
                    self.last_fall_inference_at = now
                    try:
                        fall_detections = self.fall_detector.detect(frame)
                        fallen_now = any(
                            item.get("class_name") == "fallen_person"
                            for item in fall_detections
                        )
                        send_fall_alert = False

                        with self.lock:
                            self.latest_fall_detections = fall_detections
                            self.fall_frames_processed += 1
                            self.fall_detection_error = None

                            if fallen_now:
                                if self.fall_candidate_since is None:
                                    self.fall_candidate_since = now

                                if (
                                    now - self.fall_candidate_since
                                    >= FALL_PERSISTENCE_SECONDS
                                    and not self.fall_alert_active
                                    and now - self.fall_alert_last_sent
                                    >= FALL_ALERT_COOLDOWN
                                ):
                                    self.fall_alert_active = True
                                    self.fall_alert_last_sent = now
                                    send_fall_alert = True
                            else:
                                self.fall_candidate_since = None
                                self.fall_alert_active = False

                        if send_fall_alert and self.fall_alert_callback:
                            try:
                                self.fall_alert_callback(
                                    self.camera_id,
                                    "fall",
                                    snapshot_frame=frame.copy(),
                                )
                            except Exception:
                                logger.exception(
                                    "Fall alert callback failed for camera %s.",
                                    self.camera_id,
                                )

                    except Exception as exc:
                        with self.lock:
                            self.fall_detection_error = str(exc)

                # Draw the latest available detections on a copy.
                display_frame = frame

                if self.detector is not None:
                    with self.lock:
                        detections_to_draw = list(
                            self.latest_detections
                        )

                    if detections_to_draw:
                        display_frame = self.detector.draw_detections(
                            frame,
                            detections_to_draw,
                        )

                if self.fire_smoke_detector is not None:
                    with self.lock:
                        fire_detections_to_draw = list(
                            self.latest_fire_smoke_detections
                        )

                    if fire_detections_to_draw:
                        display_frame = self.fire_smoke_detector.draw_detections(
                            display_frame,
                            fire_detections_to_draw,
                        )

                if self.fall_detector is not None:
                    with self.lock:
                        fall_detections_to_draw = list(
                            self.latest_fall_detections
                        )

                    if fall_detections_to_draw:
                        display_frame = self.fall_detector.draw_detections(
                            display_frame,
                            fall_detections_to_draw,
                        )

                encoded, buffer = cv2.imencode(
                    ".jpg",
                    display_frame,
                    [cv2.IMWRITE_JPEG_QUALITY, 80],
                )

                if not encoded:
                    with self.lock:
                        self.error = "Unable to encode camera frame."
                    continue

                with self.lock:
                    self.latest_frame = buffer.tobytes()
                    self.frames_read += 1
                    self.last_frame_at = datetime.now(
                        timezone.utc
                    ).isoformat()
                    self.status = "online"
                    self.error = None

                # Preserve the sample video's playback speed.
                if self.source_type == "sample_video":
                    next_frame_at += self.frame_interval
                    delay = next_frame_at - time.monotonic()

                    if delay > 0:
                        self.stop_event.wait(delay)
                    else:
                        next_frame_at = time.monotonic()

        except Exception as exc:
            with self.lock:
                self.error = str(exc)

        finally:
            self.capture.release()

            with self.lock:
                self.status = "offline"
                self.latest_frame = None

    def stop(self):
        self.stop_event.set()

        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=5)

        return not (self.thread and self.thread.is_alive())

    def get_latest_frame(self):
        with self.lock:
            return self.latest_frame
    
    def set_crowd_threshold(self, crowd_threshold: int):
        with self.lock:
            self.crowd_threshold = crowd_threshold

    def get_status(self):
        with self.lock:
            return {
                "camera_id": self.camera_id,
                "status": self.status,
                "frames_read": self.frames_read,
                "last_frame_at": self.last_frame_at,
                "error": self.error,
                "completion_message": self.completion_message,
                "running": bool(
                    self.thread and self.thread.is_alive()
                ),
                "has_frame": self.latest_frame is not None,
                "detection_enabled": self.detector is not None,
                "detection_count": len(self.latest_detections),
                "detections": list(self.latest_detections),
                "detection_error": self.detection_error,
                "detection_frames_processed": (
                    self.detection_frames_processed
                ),
                "person_count": self.person_count,
                "crowd_threshold": self.crowd_threshold,
                "crowd_detected": (
                    self.person_count >= self.crowd_threshold
                ),
                "fire_smoke_detection_enabled": (
                    self.fire_smoke_detector is not None
                ),
                "fire_smoke_detections": list(
                    self.latest_fire_smoke_detections
                ),
                "fire_smoke_detection_error": (
                    self.fire_smoke_detection_error
                ),
                "fire_smoke_frames_processed": (
                    self.fire_smoke_frames_processed
                ),
                "fall_detection_enabled": self.fall_detector is not None,
                "fall_detections": list(self.latest_fall_detections),
                "fall_detection_error": self.fall_detection_error,
                "fall_frames_processed": self.fall_frames_processed,
            }


class CameraRuntimeManager:
    """Keeps track of active camera and video sessions."""

    def __init__(self):
        self.sessions = {}
        self.lock = threading.RLock()
        self.detector = None
        self.fire_smoke_detector = None
        self.fall_detector = None
        self.notification_loop = None

    def set_notification_loop(self, loop):
        self.notification_loop = loop


    def _create_crowd_notification(
        self,
        camera_id: int,
        person_count: int,
        crowd_threshold: int,
        snapshot_frame=None,
    ):
        """Preserve the existing crowd callback interface."""
        self._create_ai_notification(
            camera_id=camera_id,
            alert_type="crowd",
            detected_count=person_count,
            threshold=crowd_threshold,
            snapshot_frame=snapshot_frame,
        )

    def _create_ai_notification(
        self,
        camera_id: int,
        alert_type: str,
        detected_count: int = 0,
        threshold: int = 0,
        snapshot_frame=None,
    ):
        """Save an AI safety alert and notify Security, relevant departments and admins."""
        import uuid

        from sqlalchemy import select

        from app.core.config import settings
        from app.db.session import SessionLocal
        from app.models.ai_alert import AIAlert
        from app.models.camera_source import CameraSource
        from app.models.department import Department
        from app.models.notification import Notification
        from app.services.websocket_manager import manager

        alert_labels = {
            "crowd": "Crowd Threshold Alert",
            "fire": "Potential Fire Detection",
            "smoke": "Potential Smoke Detection",
            "fighting": "Possible Fighting Detected",
            "electrical_hazard": "Possible Electrical Hazard",
            "fall": "Possible Fall Detected",
        }

        concerned_department_codes = {
            "fire": "FIRE_DISASTER",
            "smoke": "FIRE_DISASTER",
            "electrical_hazard": "ELECTRICAL_MAINTENANCE",
            "fall": "HEALTH",
        }

        if alert_type not in alert_labels:
            logger.error("Unsupported AI alert type: %s", alert_type)
            return

        db = SessionLocal()
        saved_snapshot_path = None

        try:
            camera = db.get(CameraSource, camera_id)

            security_department = db.scalar(
                select(Department).where(
                    Department.code == "SECURITY",
                    Department.is_active.is_(True),
                )
            )

            if not camera or not security_department:
                logger.error(
                    "AI alert could not be saved: camera or "
                    "active Security Department not found."
                )
                return

            concerned_department = None
            concerned_code = concerned_department_codes.get(alert_type)

            if concerned_code:
                concerned_department = db.scalar(
                    select(Department).where(
                        Department.code == concerned_code,
                        Department.is_active.is_(True),
                    )
                )

                if concerned_department is None:
                    logger.warning(
                        "No active %s department found. "
                        "AI alert will still be sent to Security and admins.",
                        concerned_code,
                    )

            snapshot_filename = None

            if snapshot_frame is not None:
                try:
                    snapshot_directory = (
                        Path(settings.upload_dir).resolve() / "ai_alerts"
                    )
                    snapshot_directory.mkdir(parents=True, exist_ok=True)

                    encoded, buffer = cv2.imencode(
                        ".jpg",
                        snapshot_frame,
                        [cv2.IMWRITE_JPEG_QUALITY, 90],
                    )

                    if encoded:
                        snapshot_filename = f"{uuid.uuid4().hex}.jpg"
                        saved_snapshot_path = (
                            snapshot_directory / snapshot_filename
                        )
                        saved_snapshot_path.write_bytes(buffer.tobytes())
                    else:
                        logger.warning(
                            "Could not encode AI snapshot for camera %s.",
                            camera_id,
                        )

                except Exception:
                    logger.exception(
                        "AI snapshot storage failed for camera %s.",
                        camera_id,
                    )
                    saved_snapshot_path = None
                    snapshot_filename = None

            if alert_type == "crowd":
                title = "CROWD THRESHOLD ALERT"
                message = (
                    f"Camera '{camera.name}' detected {detected_count} people. "
                    f"The configured crowd threshold is {threshold}. "
                    f"Location: {camera.location or 'Not specified'}."
                )
                notification_type = "crowd_alert"
            else:
                title = alert_labels[alert_type].upper()
                message = (
                    f"{alert_labels[alert_type]} reported by camera "
                    f"'{camera.name}'. "
                    f"Location: {camera.location or 'Not specified'}. "
                    "This is an AI-generated potential alert and requires "
                    "human verification."
                )
                notification_type = f"ai_{alert_type}_alert"

            # The Security notification remains the primary AIAlert link.
            security_notification = Notification(
                department_id=security_department.id,
                user_id=None,
                incident_id=None,
                title=title,
                message=message,
                notification_type=notification_type,
                is_read=False,
            )
            db.add(security_notification)
            db.flush()

            department_notifications = {
                security_department.id: security_notification,
            }

            # Create a separate database row so the concerned department
            # can see the alert through its normal notification API.
            if (
                concerned_department is not None
                and concerned_department.id != security_department.id
            ):
                secondary_notification = Notification(
                    department_id=concerned_department.id,
                    user_id=None,
                    incident_id=None,
                    title=title,
                    message=message,
                    notification_type=notification_type,
                    is_read=False,
                )
                db.add(secondary_notification)
                db.flush()
                department_notifications[concerned_department.id] = (
                    secondary_notification
                )

            ai_alert = AIAlert(
                camera_id=camera.id,
                notification_id=security_notification.id,
                alert_type=alert_type,
                detected_count=detected_count,
                threshold=threshold,
                snapshot_filename=snapshot_filename,
                status="pending",
            )

            db.add(ai_alert)
            db.commit()

            for item in department_notifications.values():
                db.refresh(item)

            def build_payload(item):
                return {
                    "type": "notification",
                    "event": "notification_created",
                    "notification": {
                        "id": item.id,
                        "department_id": item.department_id,
                        "user_id": item.user_id,
                        "incident_id": item.incident_id,
                        "title": item.title,
                        "message": item.message,
                        "notification_type": item.notification_type,
                        "is_read": item.is_read,
                        "created_at": (
                            item.created_at.isoformat()
                            if item.created_at
                            else None
                        ),
                    },
                }

            department_payloads = {
                department_id: build_payload(item)
                for department_id, item in department_notifications.items()
            }
            admin_payload = build_payload(security_notification)

            loop = self.notification_loop

            if loop and loop.is_running():
                asyncio.run_coroutine_threadsafe(
                    manager.notify_departments_and_admins(
                        department_payloads,
                        admin_payload,
                    ),
                    loop,
                )
            else:
                logger.warning(
                    "AI notification saved, but WebSocket event "
                    "was not sent because the event loop is unavailable."
                )

            logger.info(
                "AI %s alert %s saved for camera %s. Departments notified: %s. Snapshot: %s",
                alert_type,
                ai_alert.id,
                camera_id,
                list(department_notifications.keys()),
                snapshot_filename or "unavailable",
            )

        except Exception:
            db.rollback()

            if saved_snapshot_path and saved_snapshot_path.exists():
                try:
                    saved_snapshot_path.unlink()
                except OSError:
                    logger.exception(
                        "Could not remove orphan AI snapshot: %s",
                        saved_snapshot_path,
                    )

            logger.exception(
                "Failed to create AI %s alert for camera %s.",
                alert_type,
                camera_id,
            )

        finally:
            db.close()

    def _get_detector(self):
        """Load the YOLO model once and reuse it across camera sessions."""

        if self.detector is None:
            from ai_engine.detectors.yolo_detector import YOLODetector

            self.detector = YOLODetector()

        return self.detector

    def _get_fire_smoke_detector(self):
        """Load one shared Firewatch model for all active camera sessions."""
        if self.fire_smoke_detector is None:
            from ai_engine.detectors.fire_smoke_detector import FireSmokeDetector
            self.fire_smoke_detector = FireSmokeDetector()
        return self.fire_smoke_detector

    def _get_fall_detector(self):
        """Load one shared experimental fall model for all cameras."""
        if self.fall_detector is None:
            from ai_engine.detectors.fall_detector import FallDetector
            self.fall_detector = FallDetector()
        return self.fall_detector

    def _open_sample_video(self, source_uri: str):
        if not source_uri or not source_uri.strip():
            raise ValueError("Sample video path is required.")

        relative_path = Path(source_uri.strip().replace("\\", "/"))

        if relative_path.is_absolute():
            raise ValueError("Sample video path must be relative.")

        try:
            video_path = (PROJECT_ROOT / relative_path).resolve()
        except (OSError, ValueError) as exc:
            raise ValueError("Invalid sample video path.") from exc

        # The resolved file must remain inside the approved folder.
        if not video_path.is_relative_to(SAMPLE_VIDEO_DIR):
            raise ValueError(
                "Sample videos must be inside the sample_videos folder."
            )

        if video_path.suffix.lower() != ".mp4":
            raise ValueError("Only MP4 sample videos are supported.")

        if not video_path.is_file():
            raise RuntimeError(
                f"Sample video file not found: {relative_path}"
            )

        capture = cv2.VideoCapture(str(video_path))

        if not capture.isOpened():
            capture.release()
            raise RuntimeError(
                "Unable to open the sample CCTV video."
            )

        fps = capture.get(cv2.CAP_PROP_FPS)

        if fps <= 0 or fps > 120:
            fps = 25.0

        return capture, 1.0 / fps

    def _open_ip_camera(self, source_uri: str):
        if not source_uri or not source_uri.strip():
            raise ValueError("IP camera stream URL is required.")

        stream_url = source_uri.strip()

        try:
            capture = cv2.VideoCapture(
                stream_url,
                cv2.CAP_FFMPEG,
                [
                    cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 5000,
                    cv2.CAP_PROP_READ_TIMEOUT_MSEC, 5000,
                ],
            )
        except cv2.error as exc:
            raise RuntimeError(
                "OpenCV could not initialize the IP camera stream."
            ) from exc

        if not capture.isOpened():
            capture.release()
            raise RuntimeError(
                "Unable to connect to the IP camera. "
                "Check the stream URL, network connection and camera availability."
            )

        capture.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        return capture, 0

    def start_camera(
        self,
        camera_id: int,
        source_type: str,
        device_index: int | None = None,
        source_uri: str | None = None,
        crowd_threshold: int = 5,
    ):
        if source_type not in ("webcam", "sample_video", "ip_camera"):
            raise ValueError("Unsupported camera source type.")

        with self.lock:
            existing = self.sessions.get(camera_id)

            if (
                existing
                and existing.thread
                and existing.thread.is_alive()
            ):
                existing.set_crowd_threshold(crowd_threshold)
                return existing.get_status()

            # Load the existing person detector first.
            detector = self._get_detector()

            # Keep camera capture available if Firewatch cannot initialize.
            fire_smoke_initialization_error = None
            try:
                fire_smoke_detector = self._get_fire_smoke_detector()
            except Exception as exc:
                fire_smoke_detector = None
                fire_smoke_initialization_error = str(exc)
                logger.exception("Could not initialize Firewatch detector.")

            # Keep camera capture available if the experimental fall model fails.
            fall_initialization_error = None
            try:
                fall_detector = self._get_fall_detector()
            except Exception as exc:
                fall_detector = None
                fall_initialization_error = str(exc)
                logger.exception("Could not initialize fall detector.")

            if source_type == "webcam":
                if device_index is None:
                    raise ValueError(
                        "Webcam device index is required."
                    )

                capture = cv2.VideoCapture(device_index)

                if not capture.isOpened():
                    capture.release()
                    raise RuntimeError(
                        f"Unable to open webcam device {device_index}."
                    )

                capture.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                frame_interval = 0

            elif source_type == "sample_video":
                capture, frame_interval = self._open_sample_video(
                    source_uri
                )

            else:
                capture, frame_interval = self._open_ip_camera(
                    source_uri
                )

            session = CameraSession(
                camera_id=camera_id,
                capture=capture,
                source_type=source_type,
                frame_interval=frame_interval,
                detector=detector,
                crowd_threshold=crowd_threshold,
                crowd_alert_callback=self._create_crowd_notification,
                fire_smoke_detector=fire_smoke_detector,
                fire_alert_callback=self._create_ai_notification,
                fire_smoke_initialization_error=(
                    fire_smoke_initialization_error
                ),
                fall_detector=fall_detector,
                fall_alert_callback=self._create_ai_notification,
                fall_initialization_error=fall_initialization_error,
            )

            self.sessions[camera_id] = session
            session.start()

        # Give the capture thread a short opportunity to read its first frame.
        deadline = time.monotonic() + 2

        while time.monotonic() < deadline:
            result = session.get_status()

            if result["frames_read"] > 0 or not result["running"]:
                break

            time.sleep(0.05)

        return session.get_status()

    def stop_camera(self, camera_id: int):
        with self.lock:
            session = self.sessions.get(camera_id)

        if not session:
            return {
                "camera_id": camera_id,
                "status": "offline",
                "running": False,
                "has_frame": False,
                "stopped": True,
                "message": "Camera is not running.",
            }

        stopped = session.stop()

        result = session.get_status()
        result["stopped"] = stopped

        return result

    def get_status(
        self,
        camera_id: int,
        crowd_threshold: int = 5,
    ):
        with self.lock:
            session = self.sessions.get(camera_id)

        if not session:
            return {
                "camera_id": camera_id,
                "status": "offline",
                "frames_read": 0,
                "last_frame_at": None,
                "error": None,
                "completion_message": None,
                "running": False,
                "has_frame": False,
                "detection_enabled": self.detector is not None,
                "detection_count": 0,
                "detections": [],
                "detection_error": None,
                "detection_frames_processed": 0,
                "person_count": 0,
                "crowd_threshold": crowd_threshold,
                "crowd_detected": False,
                "fire_smoke_detection_enabled": (
                    self.fire_smoke_detector is not None
                ),
                "fire_smoke_detections": [],
                "fire_smoke_detection_error": None,
                "fire_smoke_frames_processed": 0,
                "fall_detection_enabled": self.fall_detector is not None,
                "fall_detections": [],
                "fall_detection_error": None,
                "fall_frames_processed": 0,
            }

        session.set_crowd_threshold(crowd_threshold)
        return session.get_status()

    def get_latest_frame(self, camera_id: int):
        with self.lock:
            session = self.sessions.get(camera_id)

        if not session:
            return None

        return session.get_latest_frame()

    def stop_all(self):
        with self.lock:
            sessions = list(self.sessions.values())

        for session in sessions:
            session.stop()


camera_runtime = CameraRuntimeManager()
