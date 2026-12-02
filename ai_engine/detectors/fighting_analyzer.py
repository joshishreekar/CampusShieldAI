
"""Experimental person tracking and pair interaction analysis.

Offline research only. This module does not classify violence
or generate notifications.
"""

from collections import deque
from itertools import combinations
from math import hypot


class FightingAnalyzer:
    """Track detected people and measure pairwise interactions."""

    def __init__(
        self,
        history_size=8,
        max_match_distance=0.12,
        max_missed_frames=2,
    ):
        self.history_size = history_size
        self.max_match_distance = max_match_distance
        self.max_missed_frames = max_missed_frames

        self.tracks = {}
        self.next_track_id = 1
        self.frame_index = 0
        self.previous_pair_distances = {}

    def analyze(self, detections, frame_shape):
        height, width = frame_shape[:2]

        if height <= 0 or width <= 0:
            raise ValueError("Invalid frame dimensions")

        self.frame_index += 1

        people = [
            item for item in detections
            if item.get("class_name") == "person"
        ]

        centers = []

        for person in people:
            box = person["bbox"]
            centers.append((
                (box["x"] + box["width"] / 2) / width,
                (box["y"] + box["height"] / 2) / height,
            ))

        candidates = []

        for track_id, track in self.tracks.items():
            for person_index, center in enumerate(centers):
                distance = hypot(
                    center[0] - track["center"][0],
                    center[1] - track["center"][1],
                )

                if distance <= self.max_match_distance:
                    candidates.append((distance, track_id, person_index))

        candidates.sort()

        matched_tracks = set()
        matched_people = set()
        movement = []

        for distance, track_id, person_index in candidates:
            if track_id in matched_tracks or person_index in matched_people:
                continue

            matched_tracks.add(track_id)
            matched_people.add(person_index)

            center = centers[person_index]
            track = self.tracks[track_id]

            movement.append(distance)
            track["center"] = center
            track["last_seen"] = self.frame_index
            track["history"].append(center)

        for person_index, center in enumerate(centers):
            if person_index in matched_people:
                continue

            track_id = self.next_track_id
            self.next_track_id += 1

            self.tracks[track_id] = {
                "center": center,
                "last_seen": self.frame_index,
                "history": deque([center], maxlen=self.history_size),
            }

        expired = [
            track_id
            for track_id, track in self.tracks.items()
            if self.frame_index - track["last_seen"] > self.max_missed_frames
        ]

        for track_id in expired:
            del self.tracks[track_id]

        current_pairs = {}
        pair_distances = []
        approaching_pairs = 0
        distance_changes = []

        active_ids = sorted(self.tracks)

        for first_id, second_id in combinations(active_ids, 2):
            first = self.tracks[first_id]["center"]
            second = self.tracks[second_id]["center"]

            distance = hypot(
                first[0] - second[0],
                first[1] - second[1],
            )

            pair = (first_id, second_id)
            current_pairs[pair] = distance
            pair_distances.append(distance)

            previous = self.previous_pair_distances.get(pair)

            if previous is not None:
                change = distance - previous
                distance_changes.append(change)

                if change < 0:
                    approaching_pairs += 1

        self.previous_pair_distances = current_pairs

        return {
            "people_count": len(people),
            "tracked_people": len(matched_people),
            "active_tracks": len(self.tracks),
            "movement_measurements": len(movement),
            "mean_movement": (
                sum(movement) / len(movement) if movement else 0.0
            ),
            "max_movement": max(movement) if movement else 0.0,
            "pair_measurements": len(pair_distances),
            "closest_pair_distance": (
                min(pair_distances) if pair_distances else None
            ),
            "mean_pair_distance": (
                sum(pair_distances) / len(pair_distances)
                if pair_distances else None
            ),
            "approaching_pairs": approaching_pairs,
            "mean_pair_distance_change": (
                sum(distance_changes) / len(distance_changes)
                if distance_changes else None
            ),
            "experimental_only": True,
            "fight_detected": False,
        }
