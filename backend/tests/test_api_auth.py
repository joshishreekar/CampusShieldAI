from app.models import User
from app.core.security import hash_password


def test_root_endpoint(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "running"


def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"
    assert response.json()["database"] == "connected"


def test_student_registration(client):
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Student",
            "username": "teststudent",
            "email": "teststudent@example.com",
            "password": "TestPassword123",
            "role": "student",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["username"] == "teststudent"
    assert data["role"] == "student"
    assert data["is_active"] is True
    assert "password" not in data
    assert "password_hash" not in data


def test_duplicate_registration_is_rejected(client):
    payload = {
        "full_name": "Test Student",
        "username": "duplicateuser",
        "email": "duplicate@example.com",
        "password": "TestPassword123",
        "role": "student",
    }

    first_response = client.post(
        "/api/auth/register",
        json=payload,
    )

    second_response = client.post(
        "/api/auth/register",
        json=payload,
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_login_with_username(client):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Login Student",
            "username": "loginstudent",
            "email": "loginstudent@example.com",
            "password": "TestPassword123",
            "role": "student",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "username": "loginstudent",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["user"]["username"] == "loginstudent"
    assert response.json()["access_token"]


def test_login_with_email(client):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Email Student",
            "username": "emailstudent",
            "email": "emailstudent@example.com",
            "password": "TestPassword123",
            "role": "student",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "username": "emailstudent@example.com",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 200
    assert response.json()["user"]["email"] == "emailstudent@example.com"


def test_invalid_password_is_rejected(client):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Invalid Login",
            "username": "invalidlogin",
            "email": "invalidlogin@example.com",
            "password": "CorrectPassword123",
            "role": "student",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "username": "invalidlogin",
            "password": "WrongPassword123",
        },
    )

    assert response.status_code == 401


def test_inactive_user_cannot_login(client, db_session):
    inactive_user = User(
        full_name="Inactive Student",
        username="inactiveuser",
        email="inactive@example.com",
        password_hash=hash_password("TestPassword123"),
        role="student",
        is_active=False,
    )

    db_session.add(inactive_user)
    db_session.commit()

    response = client.post(
        "/api/auth/login",
        json={
            "username": "inactiveuser",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 403


def test_profile_requires_authentication(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_authenticated_user_can_view_profile(client):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Profile Student",
            "username": "profilestudent",
            "email": "profile@example.com",
            "password": "TestPassword123",
            "role": "student",
        },
    )

    login_response = client.post(
        "/api/auth/login",
        json={
            "username": "profilestudent",
            "password": "TestPassword123",
        },
    )

    token = login_response.json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {token}",
        },
    )

    assert response.status_code == 200
    assert response.json()["username"] == "profilestudent"

def test_login_rate_limit(client):
    payload = {
        "username": "unknownuser",
        "password": "WrongPassword123",
    }

    # First five attempts should reach authentication.
    for _ in range(5):
        response = client.post(
            "/api/auth/login",
            json=payload,
        )
        assert response.status_code == 401

    # Sixth attempt should be rate limited.
    response = client.post(
        "/api/auth/login",
        json=payload,
    )

    assert response.status_code == 429


def test_registration_rate_limit(client):
    payload = {
        "full_name": "Rate Limit Student",
        "username": "ratelimitstudent",
        "email": "ratelimitstudent@example.com",
        "password": "TestPassword123",
        "role": "student",
    }

    # First request succeeds.
    response = client.post(
        "/api/auth/register",
        json=payload,
    )
    assert response.status_code == 201

    # Next four requests reach the registration logic.
    for _ in range(4):
        response = client.post(
            "/api/auth/register",
            json=payload,
        )
        assert response.status_code == 409

    # Sixth request is rate limited.
    response = client.post(
        "/api/auth/register",
        json=payload,
    )
    assert response.status_code == 429
