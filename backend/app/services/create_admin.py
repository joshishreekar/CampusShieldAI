
from getpass import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import User


def create_admin():
    print("\n=== CampusShield Admin Setup ===\n")

    full_name = input("Admin full name: ").strip()
    username = input("Admin username: ").strip().lower()
    email = input("Admin email: ").strip().lower()

    password = getpass("Admin password (minimum 8 characters): ")
    confirm_password = getpass("Confirm password: ")

    if len(password) < 8:
        print("Error: Password must contain at least 8 characters.")
        return

    if password != confirm_password:
        print("Error: Passwords do not match.")
        return

    if not full_name or not username or not email:
        print("Error: All fields are required.")
        return

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(
                (User.username == username) |
                (User.email == email)
            )
        )

        if existing_user:
            print("Error: Username or email already exists.")
            return

        admin = User(
            full_name=full_name,
            username=username,
            email=email,
            password_hash=hash_password(password),
            role="admin",
            is_active=True,
        )

        db.add(admin)
        db.commit()

        print("\nAdmin account created successfully!")
        print("Username:", username)
        print("Role: admin")
        print("You can now log in through CampusShield.")

    except Exception:
        db.rollback()
        print("Admin creation failed. Check the database and try again.")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
