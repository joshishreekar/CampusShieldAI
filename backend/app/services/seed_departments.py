
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import Department


DEPARTMENTS = [
    ("SECURITY", "Security Department"),
    ("HEALTH", "Health Department"),
    ("ELECTRICAL_MAINTENANCE", "Electrical Maintenance Department"),
    ("FIRE_DISASTER", "Fire & Disaster Management Department"),
    ("SANITATION", "Sanitation Department"),
    ("IT_SUPPORT", "IT & Technical Support Department"),
    ("STUDENT_WELFARE", "Student Welfare & Counselling Department"),
    ("ADMINISTRATION", "Administration Department"),
]


def seed_departments():
    with SessionLocal.begin() as db:
        added = 0
        existing = 0

        for code, name in DEPARTMENTS:
            department = db.scalar(
                select(Department).where(Department.code == code)
            )

            if department:
                existing += 1
                print(f"Already exists: {name}")
                continue

            department = Department(
                code=code,
                name=name,
                is_active=True,
            )

            db.add(department)
            added += 1
            print(f"Added: {name}")

    print("\nDepartment seeding completed.")
    print(f"New departments: {added}")
    print(f"Already existing: {existing}")


if __name__ == "__main__":
    seed_departments()
