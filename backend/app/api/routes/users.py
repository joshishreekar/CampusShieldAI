
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import hash_password
from app.db.session import get_db
from app.models import User
from app.schemas.auth import (
    UserResponse,
    LecturerAccountCreate,
    UserUpdate,
    UserStatusUpdate,
)

router = APIRouter(prefix="/api/users", tags=["User Management"])


def require_admin(current_user: User):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins can manage users",
        )


@router.get("", response_model=list[UserResponse])
def get_all_users(
    role: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_admin(current_user)

    query = select(User).order_by(User.id.desc())

    if role:
        if role not in ["admin", "department", "lecturer", "student"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid user role",
            )
        query = query.where(User.role == role)

    return db.scalars(query).all()


@router.post(
    "/lecturers",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_lecturer(
    user_data: LecturerAccountCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_admin(current_user)

    username = user_data.username.strip().lower()
    email = str(user_data.email).strip().lower()

    existing_user = db.scalar(
        select(User).where(
            or_(
                User.username == username,
                User.email == email,
            )
        )
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Username or email is already registered",
        )

    lecturer = User(
        full_name=user_data.full_name.strip(),
        username=username,
        email=email,
        password_hash=hash_password(user_data.password),
        role="lecturer",
        is_active=True,
    )

    db.add(lecturer)
    db.commit()
    db.refresh(lecturer)

    return lecturer


@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_admin(current_user)

    user = db.get(User, user_id)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    updates = user_data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No changes provided",
        )

    if "full_name" in updates:
        if updates["full_name"] is None:
            raise HTTPException(status_code=400, detail="Full name cannot be empty")
        user.full_name = updates["full_name"].strip()

    if "username" in updates:
        if updates["username"] is None:
            raise HTTPException(status_code=400, detail="Username cannot be empty")

        username = updates["username"].strip().lower()

        duplicate = db.scalar(
            select(User).where(
                User.username == username,
                User.id != user_id,
            )
        )

        if duplicate:
            raise HTTPException(status_code=409, detail="Username already exists")

        user.username = username

    if "email" in updates:
        if updates["email"] is None:
            raise HTTPException(status_code=400, detail="Email cannot be empty")

        email = str(updates["email"]).strip().lower()

        duplicate = db.scalar(
            select(User).where(
                User.email == email,
                User.id != user_id,
            )
        )

        if duplicate:
            raise HTTPException(status_code=409, detail="Email already exists")

        user.email = email

    db.commit()
    db.refresh(user)

    return user


@router.patch("/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: int,
    status_data: UserStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_admin(current_user)

    user = db.get(User, user_id)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.id == current_user.id and not status_data.is_active:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account",
        )

    user.is_active = status_data.is_active

    db.commit()
    db.refresh(user)

    return user
