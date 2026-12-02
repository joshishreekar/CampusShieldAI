from pathlib import Path
import threading

import cv2
import numpy as np
import onnxruntime as ort


PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = (
    PROJECT_ROOT
    / "ai_engine"
    / "models"
    / "fall_detection"
    / "nano"
    / "model.onnx"
)

INPUT_SIZE = 640
CONFIDENCE_THRESHOLD = 0.50
NMS_THRESHOLD = 0.45

CLASS_NAMES = {
    0: "person",
    1: "fallen_person",
}


class FallDetector:
    """Experimental D-FINE Nano fall detector using ONNX Runtime CPU."""

    def __init__(self, model_path=MODEL_PATH):
        self.model_path = Path(model_path)
        self.lock = threading.Lock()

        if not self.model_path.is_file():
            raise FileNotFoundError(
                f"Fall detection model not found: {self.model_path}"
            )

        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        options.inter_op_num_threads = 1
        options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL

        self.session = ort.InferenceSession(
            str(self.model_path),
            sess_options=options,
            providers=["CPUExecutionProvider"],
        )

        self.input_name = self.session.get_inputs()[0].name
        output_names = [item.name for item in self.session.get_outputs()]

        if "logits" not in output_names or "pred_boxes" not in output_names:
            raise RuntimeError(
                f"Unexpected model outputs: {output_names}"
            )

        self.output_names = ["logits", "pred_boxes"]

    @staticmethod
    def _preprocess(frame):
        """Resize to 640x640 and convert BGR pixels to RGB float32 0-1."""

        resized = cv2.resize(
            frame,
            (INPUT_SIZE, INPUT_SIZE),
            interpolation=cv2.INTER_LINEAR,
        )

        rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
        image = rgb.astype(np.float32) / 255.0

        return np.transpose(image, (2, 0, 1))[None, ...]

    @staticmethod
    def _sigmoid(values):
        values = np.clip(values, -80.0, 80.0)
        return 1.0 / (1.0 + np.exp(-values))

    def detect(self, frame):
        """Return person and fallen_person detections in original coordinates."""

        if frame is None or frame.size == 0:
            return []

        height, width = frame.shape[:2]
        tensor = self._preprocess(frame)

        with self.lock:
            logits, pred_boxes = self.session.run(
                self.output_names,
                {self.input_name: tensor},
            )

        if logits.shape != (1, 300, 2):
            raise RuntimeError(
                f"Unexpected logits shape: {logits.shape}"
            )

        if pred_boxes.shape != (1, 300, 4):
            raise RuntimeError(
                f"Unexpected box shape: {pred_boxes.shape}"
            )

        scores = self._sigmoid(logits[0])
        boxes = pred_boxes[0]

        boxes_by_class = {0: [], 1: []}
        scores_by_class = {0: [], 1: []}

        for index in range(len(scores)):
            class_id = int(np.argmax(scores[index]))
            confidence = float(scores[index][class_id])

            if confidence < CONFIDENCE_THRESHOLD:
                continue

            center_x, center_y, box_width, box_height = boxes[index]

            x1 = (float(center_x) - float(box_width) / 2) * width
            y1 = (float(center_y) - float(box_height) / 2) * height
            x2 = (float(center_x) + float(box_width) / 2) * width
            y2 = (float(center_y) + float(box_height) / 2) * height

            x1 = max(0, min(int(round(x1)), width - 1))
            y1 = max(0, min(int(round(y1)), height - 1))
            x2 = max(0, min(int(round(x2)), width))
            y2 = max(0, min(int(round(y2)), height))

            box_width = x2 - x1
            box_height = y2 - y1

            if box_width <= 0 or box_height <= 0:
                continue

            boxes_by_class[class_id].append(
                [x1, y1, box_width, box_height]
            )
            scores_by_class[class_id].append(confidence)

        detections = []

        for class_id in (0, 1):
            class_boxes = boxes_by_class[class_id]
            class_scores = scores_by_class[class_id]

            if not class_boxes:
                continue

            selected = cv2.dnn.NMSBoxes(
                class_boxes,
                class_scores,
                CONFIDENCE_THRESHOLD,
                NMS_THRESHOLD,
            )

            if selected is None or len(selected) == 0:
                continue

            for index in np.array(selected).flatten():
                x, y, box_width, box_height = class_boxes[int(index)]

                detections.append({
                    "class_id": class_id,
                    "class_name": CLASS_NAMES[class_id],
                    "confidence": round(class_scores[int(index)], 4),
                    "bbox": {
                        "x": x,
                        "y": y,
                        "width": box_width,
                        "height": box_height,
                    },
                })

        return detections

    def frame_score(self, frame):
        """Return the highest fallen_person probability in this frame."""

        if frame is None or frame.size == 0:
            return 0.0

        tensor = self._preprocess(frame)

        with self.lock:
            logits = self.session.run(
                ["logits"],
                {self.input_name: tensor},
            )[0]

        scores = self._sigmoid(logits[0, :, 1])
        return float(np.max(scores))

    def draw_detections(self, frame, detections):
        """Draw person/fall boxes on a copy of the frame."""

        annotated = frame.copy()

        for detection in detections:
            box = detection["bbox"]
            x = box["x"]
            y = box["y"]
            w = box["width"]
            h = box["height"]

            color = (
                (0, 0, 255)
                if detection["class_name"] == "fallen_person"
                else (0, 220, 0)
            )

            label = (
                f'{detection["class_name"]} '
                f'{detection["confidence"]:.2f}'
            )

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
