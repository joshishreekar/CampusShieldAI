
from pathlib import Path
import threading

import cv2
import numpy as np


PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = PROJECT_ROOT / "ai_engine" / "models" / "yolov8n.onnx"

INPUT_SIZE = 640
CONFIDENCE_THRESHOLD = 0.35
NMS_THRESHOLD = 0.45

COCO_CLASSES = [
    "person", "bicycle", "car", "motorcycle", "airplane",
    "bus", "train", "truck", "boat", "traffic light",
    "fire hydrant", "stop sign", "parking meter", "bench",
    "bird", "cat", "dog", "horse", "sheep", "cow",
    "elephant", "bear", "zebra", "giraffe", "backpack",
    "umbrella", "handbag", "tie", "suitcase", "frisbee",
    "skis", "snowboard", "sports ball", "kite", "baseball bat",
    "baseball glove", "skateboard", "surfboard", "tennis racket",
    "bottle", "wine glass", "cup", "fork", "knife", "spoon",
    "bowl", "banana", "apple", "sandwich", "orange", "broccoli",
    "carrot", "hot dog", "pizza", "donut", "cake", "chair",
    "couch", "potted plant", "bed", "dining table", "toilet",
    "tv", "laptop", "mouse", "remote", "keyboard", "cell phone",
    "microwave", "oven", "toaster", "sink", "refrigerator",
    "book", "clock", "vase", "scissors", "teddy bear",
    "hair drier", "toothbrush",
]


class YOLODetector:
    """YOLOv8 ONNX object detector using OpenCV DNN."""

    def __init__(self, model_path=MODEL_PATH):
        self.model_path = Path(model_path)
        self.lock = threading.Lock()

        if not self.model_path.is_file():
            raise FileNotFoundError(
                f"YOLO model not found: {self.model_path}"
            )

        self.net = cv2.dnn.readNetFromONNX(str(self.model_path))
        self.net.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
        self.net.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)

    def detect(self, frame):
        """Return detected objects with class, confidence and bounding box."""

        if frame is None or frame.size == 0:
            return []

        height, width = frame.shape[:2]

        blob = cv2.dnn.blobFromImage(
            frame,
            scalefactor=1 / 255.0,
            size=(INPUT_SIZE, INPUT_SIZE),
            swapRB=True,
            crop=False,
        )

        # OpenCV DNN networks should not be forwarded concurrently.
        with self.lock:
            self.net.setInput(blob)
            output = self.net.forward()

        predictions = output[0].T

        scale_x = width / INPUT_SIZE
        scale_y = height / INPUT_SIZE

        boxes = []
        scores = []
        class_ids = []

        for prediction in predictions:
            class_scores = prediction[4:]
            class_id = int(np.argmax(class_scores))
            confidence = float(class_scores[class_id])

            if confidence < CONFIDENCE_THRESHOLD:
                continue

            center_x, center_y, box_width, box_height = prediction[:4]

            x = int((center_x - box_width / 2) * scale_x)
            y = int((center_y - box_height / 2) * scale_y)
            w = int(box_width * scale_x)
            h = int(box_height * scale_y)

            # Clip boxes to the original image.
            x = max(0, min(x, width - 1))
            y = max(0, min(y, height - 1))
            w = max(0, min(w, width - x))
            h = max(0, min(h, height - y))

            if w == 0 or h == 0:
                continue

            boxes.append([x, y, w, h])
            scores.append(confidence)
            class_ids.append(class_id)

        if not boxes:
            return []

        selected = cv2.dnn.NMSBoxes(
            boxes,
            scores,
            CONFIDENCE_THRESHOLD,
            NMS_THRESHOLD,
        )

        detections = []

        for index in np.array(selected).flatten():
            class_id = class_ids[index]
            x, y, w, h = boxes[index]

            detections.append({
                "class_id": class_id,
                "class_name": COCO_CLASSES[class_id],
                "confidence": round(scores[index], 4),
                "bbox": {
                    "x": x,
                    "y": y,
                    "width": w,
                    "height": h,
                },
            })

        return detections

    def draw_detections(self, frame, detections):
        """Draw detection boxes and labels on a copy of the frame."""

        annotated = frame.copy()

        for detection in detections:
            box = detection["bbox"]

            x = box["x"]
            y = box["y"]
            w = box["width"]
            h = box["height"]

            label = (
                f'{detection["class_name"]} '
                f'{detection["confidence"]:.2f}'
            )

            cv2.rectangle(
                annotated,
                (x, y),
                (x + w, y + h),
                (0, 220, 0),
                2,
            )

            cv2.putText(
                annotated,
                label,
                (x, max(20, y - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (0, 220, 0),
                2,
            )

        return annotated
