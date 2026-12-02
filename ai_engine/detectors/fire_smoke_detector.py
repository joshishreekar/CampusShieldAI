from pathlib import Path
import threading

import cv2
import numpy as np


PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = (
    PROJECT_ROOT
    / "ai_engine"
    / "models"
    / "fire_smoke"
    / "firewatch-yolo11s.onnx"
)

INPUT_SIZE = 640
NMS_THRESHOLD = 0.45

CLASS_NAMES = {
    0: "smoke",
    1: "fire",
}

CONFIDENCE_THRESHOLDS = {
    "smoke": 0.50,
    "fire": 0.40,
}


class FireSmokeDetector:
    """Fire and smoke detector using Firewatch YOLO11 ONNX and OpenCV DNN."""

    def __init__(self, model_path=MODEL_PATH):
        self.model_path = Path(model_path)
        self.lock = threading.Lock()

        if not self.model_path.is_file():
            raise FileNotFoundError(
                f"Fire/smoke model not found: {self.model_path}"
            )

        self.net = cv2.dnn.readNetFromONNX(str(self.model_path))
        self.net.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
        self.net.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)

    @staticmethod
    def _preprocess(frame):
        """Resize with aspect ratio preserved and prepare an RGB input blob."""

        height, width = frame.shape[:2]

        ratio = min(
            INPUT_SIZE / height,
            INPUT_SIZE / width,
        )

        new_width = int(round(width * ratio))
        new_height = int(round(height * ratio))

        resized = cv2.resize(
            frame,
            (new_width, new_height),
            interpolation=cv2.INTER_LINEAR,
        )

        dw = (INPUT_SIZE - new_width) / 2
        dh = (INPUT_SIZE - new_height) / 2

        left = int(round(dw - 0.1))
        right = int(round(dw + 0.1))
        top = int(round(dh - 0.1))
        bottom = int(round(dh + 0.1))

        padded = cv2.copyMakeBorder(
            resized,
            top,
            bottom,
            left,
            right,
            cv2.BORDER_CONSTANT,
            value=(114, 114, 114),
        )

        blob = cv2.dnn.blobFromImage(
            padded,
            scalefactor=1 / 255.0,
            size=(INPUT_SIZE, INPUT_SIZE),
            swapRB=True,
            crop=False,
        )

        return blob, ratio, left, top

    def detect(self, frame):
        """Return smoke/fire detections with confidence and original-frame boxes."""

        if frame is None or frame.size == 0:
            return []

        height, width = frame.shape[:2]

        blob, ratio, pad_left, pad_top = self._preprocess(frame)

        # A single network instance must not run concurrent forwards.
        with self.lock:
            self.net.setInput(blob)
            output = self.net.forward()

        if (
            output.ndim != 3
            or output.shape[0] != 1
            or output.shape[1] != 6
        ):
            raise RuntimeError(
                f"Unexpected Firewatch model output shape: {output.shape}"
            )

        predictions = output[0].T

        boxes_by_class = {
            "smoke": [],
            "fire": [],
        }
        scores_by_class = {
            "smoke": [],
            "fire": [],
        }

        for prediction in predictions:
            class_scores = prediction[4:6]
            class_id = int(np.argmax(class_scores))

            class_name = CLASS_NAMES[class_id]
            confidence = float(class_scores[class_id])

            if confidence < CONFIDENCE_THRESHOLDS[class_name]:
                continue

            center_x, center_y, box_width, box_height = prediction[:4]

            # Convert model-space coordinates to original frame coordinates.
            x1 = (float(center_x) - float(box_width) / 2 - pad_left) / ratio
            y1 = (float(center_y) - float(box_height) / 2 - pad_top) / ratio
            x2 = (float(center_x) + float(box_width) / 2 - pad_left) / ratio
            y2 = (float(center_y) + float(box_height) / 2 - pad_top) / ratio

            x1 = max(0, min(int(round(x1)), width - 1))
            y1 = max(0, min(int(round(y1)), height - 1))
            x2 = max(0, min(int(round(x2)), width))
            y2 = max(0, min(int(round(y2)), height))

            box_width = x2 - x1
            box_height = y2 - y1

            if box_width <= 0 or box_height <= 0:
                continue

            boxes_by_class[class_name].append(
                [x1, y1, box_width, box_height]
            )
            scores_by_class[class_name].append(confidence)

        detections = []

        # Run NMS separately so fire and smoke boxes do not suppress each other.
        for class_name in ("smoke", "fire"):
            boxes = boxes_by_class[class_name]
            scores = scores_by_class[class_name]

            if not boxes:
                continue

            selected = cv2.dnn.NMSBoxes(
                boxes,
                scores,
                CONFIDENCE_THRESHOLDS[class_name],
                NMS_THRESHOLD,
            )

            if selected is None or len(selected) == 0:
                continue

            for index in np.array(selected).flatten():
                x, y, box_width, box_height = boxes[int(index)]

                detections.append({
                    "class_id": (
                        0 if class_name == "smoke" else 1
                    ),
                    "class_name": class_name,
                    "confidence": round(scores[int(index)], 4),
                    "bbox": {
                        "x": x,
                        "y": y,
                        "width": box_width,
                        "height": box_height,
                    },
                })

        return detections

    def draw_detections(self, frame, detections):
        """Draw fire/smoke detections on a copy of the frame."""

        annotated = frame.copy()

        for detection in detections:
            box = detection["bbox"]

            x = box["x"]
            y = box["y"]
            w = box["width"]
            h = box["height"]

            class_name = detection["class_name"]
            confidence = detection["confidence"]

            color = (
                (0, 0, 255)
                if class_name == "fire"
                else (255, 180, 0)
            )

            label = f"{class_name} {confidence:.2f}"

            cv2.rectangle(
                annotated,
                (x, y),
                (x + w, y + h),
                color,
                2,
            )

            cv2.putText(
                annotated,
                label,
                (x, max(20, y - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                color,
                2,
            )

        return annotated
