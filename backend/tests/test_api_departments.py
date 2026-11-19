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


def auth_headers(user):
    token = create_access_token({"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}


def test_admin_can_list_departments(client, db_session):
    admin = create_user(db_session, "deptadmin", role="admin")

    db_session.add(
        Department(
            code="TEST_CSE",
            name="Test CSE Department",
            is_active=True,
        )
    )
    db_session.commit()

    response = client.get(
        "/api/departments",
        headers=auth_headers(admin),
    )

    assert response.status_code == 200
    assert any(item["code"] == "TEST_CSE" for item in response.json())


def test_admin_can_create_department(client, db_session):
    admin = create_user(db_session, "createadmin", role="admin")

    response = client.post(
        "/api/departments",
        headers=auth_headers(admin),
        json={
            "code": "  library  ",
            "name": "Central Library",
            "description": "Library services",
        },
    )

    assert response.status_code == 201
    assert response.json()["code"] == "LIBRARY"
    assert response.json()["name"] == "Central Library"
    assert response.json()["is_active"] is True


def test_duplicate_department_is_rejected(client, db_session):
    admin = create_user(db_session, "duplicateadmin", role="admin")

    client.post(
        "/api/departments",
        headers=auth_headers(admin),
        json={
            "code": "DUPLICATE",
            "name": "Duplicate Department",
        },
    )

    response = client.post(
        "/api/departments",
        headers=auth_headers(admin),
        json={
            "code": "DUPLICATE",
            "name": "Another Department",
        },
    )

    assert response.status_code == 409


def test_admin_can_update_department(client, db_session):
    admin = create_user(db_session, "updateadmin", role="admin")

    department = Department(
        code="OLD_CODE",
        name="Old Department",
        is_active=True,
    )
    db_session.add(department)
    db_session.commit()
    db_session.refresh(department)

    response = client.patch(
        f"/api/departments/{department.id}",
        headers=auth_headers(admin),
        json={
            "code": "NEW_CODE",
            "name": "Updated Department",
        },
    )

    assert response.status_code == 200
    assert response.json()["code"] == "NEW_CODE"
    assert response.json()["name"] == "Updated Department"


def test_admin_can_deactivate_department(client, db_session):
    admin = create_user(db_session, "statusadmin", role="admin")

    department = Department(
        code="STATUS_TEST",
        name="Status Test Department",
        is_active=True,
    )
    db_session.add(department)
    db_session.commit()
    db_session.refresh(department)

    response = client.patch(
        f"/api/departments/{department.id}/status",
        headers=auth_headers(admin),
        json={"is_active": False},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False

    active_list = client.get(
        "/api/departments",
        headers=auth_headers(admin),
    )
    assert not any(
        item["id"] == department.id
        for item in active_list.json()
    )

    all_list = client.get(
        "/api/departments?include_inactive=true",
        headers=auth_headers(admin),
    )
    assert any(
        item["id"] == department.id
        for item in all_list.json()
    )


def test_admin_can_view_department_accounts(client, db_session):
    admin = create_user(db_session, "accountsadmin", role="admin")

    department = Department(
        code="ACCOUNT_TEST",
        name="Account Test Department",
        is_active=True,
    )
    db_session.add(department)
    db_session.commit()
    db_session.refresh(department)

    account = create_user(
        db_session,
        "departmentaccount",
        role="department",
        department_id=department.id,
    )

    response = client.get(
        f"/api/departments/{department.id}/accounts",
        headers=auth_headers(admin),
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == account.id
    assert response.json()[0]["role"] == "department"


def test_non_admin_cannot_manage_departments(client, db_session):
    student = create_user(db_session, "departmentstudent")

    response = client.get(
        "/api/departments",
        headers=auth_headers(student),
    )

    assert response.status_code == 403


def test_department_accounts_returns_not_found_for_unknown_department(
    client,
    db_session,
):
    admin = create_user(db_session, "missingdeptadmin", role="admin")

    response = client.get(
        "/api/departments/99999/accounts",
        headers=auth_headers(admin),
    )

    assert response.status_code == 404
