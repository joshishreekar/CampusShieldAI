from app.models import User, Department
from app.core.security import hash_password, create_access_token


def create_user(db_session, username, role="student", department_id=None):
    user = User(
        full_name=username.title(),
        username=username,
        email=f"{username}@example.com",
        password_hash=hash_password("TestPassword123"),
        role=role,
        department_id=department_id,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def create_department(db_session, code="USER_TEST"):
    department = Department(
        code=code,
        name=f"{code} Department",
        is_active=True,
    )
    db_session.add(department)
    db_session.commit()
    db_session.refresh(department)
    return department


def auth_headers(user):
    token = create_access_token({"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}


def test_admin_can_list_all_users(client, db_session):
    admin = create_user(db_session, "listadmin", role="admin")
    create_user(db_session, "liststudent")

    response = client.get(
        "/api/users",
        headers=auth_headers(admin),
    )

    assert response.status_code == 200
    assert len(response.json()) == 2


def test_admin_can_filter_users_by_role(client, db_session):
    admin = create_user(db_session, "filteradmin", role="admin")
    create_user(db_session, "filterstudent")
    create_user(db_session, "filterlecturer", role="lecturer")

    response = client.get(
        "/api/users?role=lecturer",
        headers=auth_headers(admin),
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["role"] == "lecturer"


def test_admin_can_create_lecturer_account(client, db_session):
    admin = create_user(db_session, "lectureradmin", role="admin")

    response = client.post(
        "/api/users/lecturers",
        headers=auth_headers(admin),
        json={
            "full_name": "Test Lecturer",
            "username": "newlecturer",
            "email": "newlecturer@example.com",
            "password": "LecturerPass123",
        },
    )

    assert response.status_code == 201
    assert response.json()["username"] == "newlecturer"
    assert response.json()["role"] == "lecturer"
    assert response.json()["is_active"] is True


def test_admin_can_update_user_details(client, db_session):
    admin = create_user(db_session, "editadmin", role="admin")
    student = create_user(db_session, "editstudent")

    response = client.patch(
        f"/api/users/{student.id}",
        headers=auth_headers(admin),
        json={
            "full_name": "Updated Student",
            "username": "updatedstudent",
            "email": "updatedstudent@example.com",
        },
    )

    assert response.status_code == 200
    assert response.json()["full_name"] == "Updated Student"
    assert response.json()["username"] == "updatedstudent"
    assert response.json()["email"] == "updatedstudent@example.com"


def test_duplicate_lecturer_username_is_rejected(client, db_session):
    admin = create_user(db_session, "duplicatelectureradmin", role="admin")
    create_user(db_session, "existinglecturer", role="lecturer")

    response = client.post(
        "/api/users/lecturers",
        headers=auth_headers(admin),
        json={
            "full_name": "Another Lecturer",
            "username": "existinglecturer",
            "email": "anotherlecturer@example.com",
            "password": "LecturerPass123",
        },
    )

    assert response.status_code == 409


def test_admin_can_deactivate_and_reactivate_user(client, db_session):
    admin = create_user(db_session, "activationadmin", role="admin")
    student = create_user(db_session, "activationstudent")

    deactivate_response = client.patch(
        f"/api/users/{student.id}/status",
        headers=auth_headers(admin),
        json={"is_active": False},
    )

    assert deactivate_response.status_code == 200
    assert deactivate_response.json()["is_active"] is False

    activate_response = client.patch(
        f"/api/users/{student.id}/status",
        headers=auth_headers(admin),
        json={"is_active": True},
    )

    assert activate_response.status_code == 200
    assert activate_response.json()["is_active"] is True


def test_admin_cannot_deactivate_own_account(client, db_session):
    admin = create_user(db_session, "selfdeactivateadmin", role="admin")

    response = client.patch(
        f"/api/users/{admin.id}/status",
        headers=auth_headers(admin),
        json={"is_active": False},
    )

    assert response.status_code == 400


def test_admin_can_create_department_account(client, db_session):
    admin = create_user(db_session, "createdeptadmin", role="admin")
    department = create_department(db_session, "NEW_DEPT")

    response = client.post(
        "/api/auth/departments/create-account",
        headers=auth_headers(admin),
        json={
            "full_name": "Department Staff",
            "username": "newdepartmentstaff",
            "email": "newdepartmentstaff@example.com",
            "password": "DepartmentPass123",
            "department_id": department.id,
        },
    )

    assert response.status_code == 201
    assert response.json()["role"] == "department"
    assert response.json()["department_id"] == department.id
    assert response.json()["username"] == "newdepartmentstaff"


def test_department_account_rejected_for_inactive_department(
    client,
    db_session,
):
    admin = create_user(db_session, "inactive_dept_admin", role="admin")
    department = create_department(db_session, "INACTIVE_DEPT")
    department.is_active = False
    db_session.commit()

    response = client.post(
        "/api/auth/departments/create-account",
        headers=auth_headers(admin),
        json={
            "full_name": "Inactive Department Staff",
            "username": "inactiveaccount",
            "email": "inactiveaccount@example.com",
            "password": "DepartmentPass123",
            "department_id": department.id,
        },
    )

    assert response.status_code == 404


def test_non_admin_cannot_manage_users(client, db_session):
    student = create_user(db_session, "nonadminuser")

    response = client.get(
        "/api/users",
        headers=auth_headers(student),
    )

    assert response.status_code == 403
