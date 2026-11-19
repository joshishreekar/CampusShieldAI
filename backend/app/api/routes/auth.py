from app.models import Department
from app.schemas.auth import DepartmentAccountCreate

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from app.core.rate_limit import limiter
from app.api.deps import get_current_user
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)
from app.db.session import get_db
from app.models import User
from app.schemas.auth import (
    UserRegister,
    UserResponse,
    LoginRequest,
    TokenResponse,
)


router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("5/minute")
def register_user(
    request: Request,
    user_data: UserRegister,
    db: Session = Depends(get_db),
):
    """Register a new student or lecturer."""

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
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email is already registered",
        )

    new_user = User(
        full_name=user_data.full_name.strip(),
        username=username,
        email=email,
        password_hash=hash_password(user_data.password),
        role=user_data.role,
        is_active=True,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/minute")
def login_user(
    request: Request,
    login_data: LoginRequest,
    db: Session = Depends(get_db),
):
    """Authenticate a user using username or email."""

    login_value = login_data.username.strip().lower()

    user = db.scalar(
        select(User).where(
            or_(
                User.username == login_value,
                User.email == login_value,
            )
        )
    )

    if not user or not verify_password(
        login_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username/email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive",
        )

    access_token = create_access_token(
        {
            "sub": str(user.id),
            "role": user.role,
        }
    )

    return TokenResponse(
        access_token=access_token,
        user=user,
    )

@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    """Return the currently authenticated user's profile."""

    return current_user


@router.post(
    "/departments/create-account",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_department_account(
    account_data: DepartmentAccountCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Allow only Admins to create Department accounts."""

    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins can create Department accounts",
        )

    username = account_data.username.strip().lower()
    email = str(account_data.email).strip().lower()

    department = db.get(Department, account_data.department_id)

    if not department or not department.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found or inactive",
        )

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
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email is already registered",
        )

    department_user = User(
        full_name=account_data.full_name.strip(),
        username=username,
        email=email,
        password_hash=hash_password(account_data.password),
        role="department",
        department_id=department.id,
        is_active=True,
    )

    db.add(department_user)
    db.commit()
    db.refresh(department_user)

    return department_user

