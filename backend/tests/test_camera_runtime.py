import numpy as np

from app.services import camera_runtime


class FakeCapture:
    def __init__(self, frame_count=6):
        self.frames = [
            np.zeros((32, 32, 3), dtype=np.uint8)
            for _ in range(frame_count)
        ]
        self.index = 0
        self.released = False

    def read(self):
        if self.index >= len(self.frames):
            return False, None

        frame = self.frames[self.index]
        self.index += 1
        return True, frame

    def release(self):
        self.released = True


class FakeYOLODetector:
    def __init__(self):
        self.calls = 0

    def detect(self, frame):
        self.calls += 1
        return [
            {"class_name": "person", "confidence": 0.95},
            {"class_name": "person", "confidence": 0.93},
        ]

    def draw_detections(self, frame, detections):
        return frame.copy()


class FailingYOLODetector:
    def detect(self, frame):
        raise RuntimeError("Test detector failure")


class FakeFireSmokeDetector:
    def __init__(self):
        self.calls = 0

    def detect(self, frame):
        self.calls += 1
        return [{"class_name": "fire", "confidence": 0.95}]

    def draw_detections(self, frame, detections):
        return frame.copy()


def test_yolo_schedule_and_crowd_alert_are_preserved(monkeypatch):
    capture = FakeCapture(frame_count=6)
    detector = FakeYOLODetector()
    crowd_alerts = []

    session = camera_runtime.CameraSession(
        camera_id=101,
        capture=capture,
        detector=detector,
        crowd_threshold=2,
        crowd_alert_callback=lambda *args: crowd_alerts.append(args),
    )

    session._capture_loop()

    assert detector.calls == 2
    assert session.detection_frames_processed == 2
    assert session.person_count == 2

    # The threshold crossing should generate only one alert.
    assert len(crowd_alerts) == 1
    assert crowd_alerts[0][0:3] == (101, 2, 2)

    assert session.frames_read == 6
    assert capture.released is True
    assert session.status == "offline"


def test_yolo_failure_does_not_stop_camera_capture():
    capture = FakeCapture(frame_count=3)

    session = camera_runtime.CameraSession(
        camera_id=102,
        capture=capture,
        detector=FailingYOLODetector(),
    )

    session._capture_loop()

    assert session.frames_read == 3
    assert "Test detector failure" in session.detection_error
    assert capture.released is True
    assert session.status == "offline"


def test_fire_confirmation_triggers_one_alert(monkeypatch):
    # Make Firewatch eligible on every frame for this isolated test.
    monkeypatch.setattr(
        camera_runtime,
        "FIRE_SMOKE_INTERVAL",
        0,
    )

    # Keep the cooldown comparison deterministic.
    monkeypatch.setattr(
        camera_runtime.time,
        "monotonic",
        lambda: 1000.0,
    )

    capture = FakeCapture(frame_count=6)
    detector = FakeFireSmokeDetector()
    alerts = []

    def record_alert(camera_id, alert_type, snapshot_frame=None):
        alerts.append((camera_id, alert_type))

    session = camera_runtime.CameraSession(
        camera_id=103,
        capture=capture,
        fire_smoke_detector=detector,
        fire_alert_callback=record_alert,
    )

    session._capture_loop()

    assert detector.calls == 6
    assert session.fire_smoke_frames_processed == 6

    # Two positive observations are required for confirmation.
    assert alerts == [(103, "fire")]

    assert session.frames_read == 6
    assert capture.released is True
    assert session.status == "offline"
