
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.department import Department


# Weighted keywords for complaint classification.
CATEGORY_RULES = {
    "SECURITY": {
        "category": "Campus Security",
        "keywords": {
            "theft": 5, "stolen": 5, "robbery": 5,
            "fight": 5, "fighting": 5, "violence": 5,
            "harassment": 5, "bullying": 4,
            "suspicious": 3, "intruder": 5,
            "trespassing": 5, "unsafe person": 4,
        },
    },
    "HEALTH": {
        "category": "Medical Emergency",
        "keywords": {
            "injury": 5, "injured": 5, "accident": 4,
            "bleeding": 5, "unconscious": 6,
            "collapsed": 6, "fainted": 5,
            "fever": 3, "sick": 3, "medical": 4,
            "ambulance": 6, "pain": 2,
        },
    },
    "ELECTRICAL_MAINTENANCE": {
        "category": "Electrical Maintenance",
        "keywords": {
            "electricity": 4, "electrical": 5,
            "electric shock": 6, "wiring": 5,
            "short circuit": 6, "power failure": 5,
            "light": 3, "lights": 3, "bulb": 3,
            "fan": 3, "switch": 3, "socket": 4,
            "charging point": 3,
        },
    },
    "FIRE_DISASTER": {
        "category": "Fire & Disaster",
        "keywords": {
            "fire": 6, "smoke": 6, "flames": 6,
            "explosion": 6, "gas leak": 6,
            "burning": 6, "earthquake": 6,
            "flood": 5, "disaster": 5,
        },
    },
    "SANITATION": {
        "category": "Sanitation",
        "keywords": {
            "garbage": 5, "waste": 4, "dirty": 3,
            "toilet": 4, "washroom": 4,
            "sewage": 6, "drainage": 5,
            "overflow": 3, "cleanliness": 4,
            "mosquito": 3, "pest": 3,
        },
    },
    "IT_SUPPORT": {
        "category": "IT & Technical Support",
        "keywords": {
            "internet": 4, "wifi": 4, "wi-fi": 4,
            "network": 4, "computer": 3,
            "projector": 4, "printer": 3,
            "server": 5, "software": 3,
            "website": 3, "technical": 3,
            "login": 2, "system": 2,
        },
    },
    "STUDENT_WELFARE": {
        "category": "Student Welfare",
        "keywords": {
            "counselling": 5, "counseling": 5,
            "mental stress": 5, "anxiety": 4,
            "discrimination": 5, "ragging": 6,
            "hostel issue": 4, "student welfare": 5,
            "emotional support": 5,
        },
    },
    "ADMINISTRATION": {
        "category": "Administration",
        "keywords": {
            "administration": 4, "id card": 3,
            "identity card": 3, "certificate": 3,
            "admission": 3, "fee": 3,
            "scholarship": 3, "document": 2,
            "office": 2, "record": 2,
        },
    },
}


CRITICAL_KEYWORDS = (
    "fire", "smoke", "explosion", "unconscious",
    "collapsed", "bleeding", "electric shock",
    "gas leak", "ambulance", "life threatening",
)

HIGH_KEYWORDS = (
    "injury", "injured", "accident", "theft",
    "robbery", "violence", "harassment",
    "short circuit", "sparks", "flood",
    "fight", "fighting", "ragging",
)

LOW_KEYWORDS = (
    "minor", "cosmetic", "suggestion",
    "small repair", "non urgent",
)


def normalize_text(value: str) -> str:
    value = (value or "").lower()
    return re.sub(r"\s+", " ", value).strip()


def assess_priority(text: str) -> tuple[str, list[str]]:
    matched = []

    for keyword in CRITICAL_KEYWORDS:
        if keyword in text:
            matched.append(keyword)

    if matched:
        return "critical", matched

    for keyword in HIGH_KEYWORDS:
        if keyword in text:
            matched.append(keyword)

    if matched:
        return "high", matched

    for keyword in LOW_KEYWORDS:
        if keyword in text:
            matched.append(keyword)

    if matched:
        return "low", matched

    return "medium", []


def recommend_complaint(
    db: Session,
    title: str,
    description: str,
) -> dict:
    text = normalize_text(f"{title} {description}")

    if len(text) < 10:
        return {
            "category": "General Complaint",
            "department_id": None,
            "department_name": None,
            "priority": "medium",
            "confidence": 0,
            "confidence_level": "low",
            "matched_keywords": [],
            "reason": "Please provide more complaint details.",
            "requires_manual_review": True,
        }

    scores = {}

    for code, rule in CATEGORY_RULES.items():
        score = sum(
            weight
            for keyword, weight in rule["keywords"].items()
            if keyword in text
        )
        scores[code] = score

    ranked = sorted(
        scores.items(),
        key=lambda item: item[1],
        reverse=True,
    )

    best_code, best_score = ranked[0]
    second_score = ranked[1][1]

    if best_score == 0:
        confidence = 0
        confidence_level = "low"
        selected_code = None
    else:
        confidence = min(
            95,
            round(
                50
                + (best_score - second_score) * 8
                + min(best_score, 5) * 3
            ),
        )

        if best_score >= 6 and best_score - second_score >= 3:
            confidence_level = "high"
        elif best_score >= 3 and best_score > second_score:
            confidence_level = "medium"
        else:
            confidence_level = "low"

        selected_code = (
            best_code if confidence_level != "low" else None
        )

    department = None

    if selected_code:
        department = db.scalar(
            select(Department).where(
                Department.code == selected_code,
                Department.is_active.is_(True),
            )
        )

    priority, priority_keywords = assess_priority(text)

    if selected_code is None or department is None:
        selected_code = None
        department = None
        category = "General Complaint"
        reason = (
            "The complaint could not be classified confidently. "
            "Manual review and department selection are recommended."
        )
        confidence_level = "low"
    else:
        category = CATEGORY_RULES[selected_code]["category"]
        matched = [
            keyword
            for keyword, weight in CATEGORY_RULES[selected_code]["keywords"].items()
            if keyword in text
        ]
        reason = (
            f"Matched complaint keywords: {', '.join(matched)}."
            if matched
            else "Classification based on complaint content."
        )

    return {
        "category": category,
        "department_id": department.id if department else None,
        "department_name": department.name if department else None,
        "priority": priority,
        "confidence": confidence,
        "confidence_level": confidence_level,
        "matched_keywords": priority_keywords,
        "reason": reason,
        "requires_manual_review": department is None,
    }
