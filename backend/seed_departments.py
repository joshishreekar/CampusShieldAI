
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.department import Department


DEPARTMENTS = [
    {
        "code": "SECURITY",
        "name": "Security Department",
        "description": "Campus security, CCTV monitoring and emergency response.",
    },
    {
        "code": "HEALTH",
        "name": "Health Department",
        "description": "Medical emergencies, first aid and campus health support.",
    },
    {
        "code": "ELECTRICAL_MAINTENANCE",
        "name": "Electrical Maintenance Department",
        "description": "Electrical faults, lighting and maintenance issues.",
    },
    {
        "code": "FIRE_DISASTER",
        "name": "Fire & Disaster Management Department",
        "description": "Fire safety, disaster response and evacuation support.",
    },
    {
        "code": "SANITATION",
        "name": "Sanitation Department",
        "description": "Campus cleanliness, waste management and sanitation.",
    },
    {
        "code": "IT_SUPPORT",
        "name": "IT & Technical Support Department",
        "description": "Computer systems, networks and technical support.",
    },
    {
        "code": "STUDENT_WELFARE",
        "name": "Student Welfare & Counselling Department",
        "description": "Student welfare, counselling and support services.",
    },
    {
        "code": "ADMINISTRATION",
        "name": "Administration Department",
        "description": "General campus administration and coordination.",
    },
]


def seed_departments():
    with SessionLocal() as db:
        for item in DEPARTMENTS:
            existing = db.scalar(
                select(Department).where(
                    (Department.code == item["code"])
                    | (Department.name == item["name"])
                )
            )

            if existing:
                print(
                    f"Already exists: ID {existing.id} - "
                    f"{existing.name} ({existing.code})"
                )
                continue

            department = Department(**item)
            db.add(department)
            db.flush()

            print(
                f"Created: ID {department.id} - {department.name}"
            )

        db.commit()

        print("\nDepartment seeding completed.")

        departments = db.scalars(
            select(Department).order_by(Department.id)
        ).all()

        print("\nCURRENT DEPARTMENTS")
        print("-" * 65)

        for department in departments:
            print(
                f"ID: {department.id} | "
                f"Code: {department.code} | "
                f"Name: {department.name} | "
                f"Active: {department.is_active}"
            )


if __name__ == "__main__":
    seed_departments()
