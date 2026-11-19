
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select, or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import Department, User


router = APIRouter(
    prefix="/api/departments",
    tags=["Departments"],
)


# Request schemas
class DepartmentCreate(BaseModel):
    code: str = Field(min_length=2, max_length=50)
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None


class DepartmentUpdate(BaseModel):
    code: str | None = Field(default=None, min_length=2, max_length=50)
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = None


class DepartmentStatusUpdate(BaseModel):
    is_active: bool


def require_admin(current_user: User):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin can manage departments",
        )


def department_response(department: Department):
    return {
        "id": department.id,
        "code": department.code,
        "name": department.name,
        "description": department.description,
        "is_active": department.is_active,
    }


# List departments
@router.get("")
def get_departments(
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    query = select(Department)

    if not include_inactive:
        query = query.where(Department.is_active.is_(True))

    departments = db.scalars(
        query.order_by(Department.name)
    ).all()

    return [department_response(d) for d in departments]


# Create department
@router.post("", status_code=status.HTTP_201_CREATED)
def create_department(
    department_data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    code = department_data.code.strip().upper()
    name = department_data.name.strip()

    existing = db.scalar(
        select(Department).where(
            or_(
                Department.code == code,
                Department.name == name,
            )
        )
    )

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department code or name already exists",
        )

    department = Department(
        code=code,
        name=name,
        description=department_data.description,
        is_active=True,
    )

    db.add(department)
    db.commit()
    db.refresh(department)

    return department_response(department)


# Update department details
@router.patch("/{department_id}")
def update_department(
    department_id: int,
    department_data: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    department = db.get(Department, department_id)

    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found",
        )

    updates = department_data.model_dump(exclude_unset=True)

    if "code" in updates and updates["code"] is not None:
        updates["code"] = updates["code"].strip().upper()

    if "name" in updates and updates["name"] is not None:
        updates["name"] = updates["name"].strip()

    new_code = updates.get("code", department.code)
    new_name = updates.get("name", department.name)

    duplicate = db.scalar(
        select(Department).where(
            Department.id != department_id,
            or_(
                Department.code == new_code,
                Department.name == new_name,
            ),
        )
    )

    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Another department already uses this code or name",
        )

    for field, value in updates.items():
        setattr(department, field, value)

    db.commit()
    db.refresh(department)

    return department_response(department)


# Activate or deactivate department
@router.patch("/{department_id}/status")
def update_department_status(
    department_id: int,
    status_data: DepartmentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    department = db.get(Department, department_id)

    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found",
        )

    department.is_active = status_data.is_active

    db.commit()
    db.refresh(department)

    return department_response(department)


# List login accounts belonging to a department
@router.get("/{department_id}/accounts")
def get_department_accounts(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_admin(current_user)

    department = db.get(Department, department_id)

    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found",
        )

    accounts = db.scalars(
        select(User)
        .where(
            User.department_id == department_id,
            User.role == "department",
        )
        .order_by(User.full_name)
    ).all()

    return [
        {
            "id": account.id,
            "full_name": account.full_name,
            "username": account.username,
            "email": account.email,
            "role": account.role,
            "department_id": account.department_id,
            "is_active": account.is_active,
        }
        for account in accounts
    ]
