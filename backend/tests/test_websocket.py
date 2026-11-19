
import pytest
from sqlalchemy.orm import sessionmaker
from starlette.websockets import WebSocketDisconnect

from app.api.routes import websocket as websocket_route
from app.core.security import create_access_token, hash_password
from app.models import User


def test_websocket_rejects_untrusted_origin(client):
    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect(
            "/api/ws?token=invalid",
            headers={"origin": "https://evil.example"},
        ):
            pass

    assert exc_info.value.code == 1008


def test_websocket_rejects_missing_origin(client):
    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect(
            "/api/ws?token=invalid",
        ):
            pass

    assert exc_info.value.code == 1008


def test_websocket_rejects_invalid_token_from_allowed_origin(client):
    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect(
            "/api/ws?token=invalid",
            headers={"origin": "http://localhost:5173"},
        ):
            pass

    assert exc_info.value.code == 1008


def test_authenticated_user_can_connect_to_websocket(
    client,
    db_session,
    monkeypatch,
):
    # Create an active test user.
    user = User(
        full_name="WebSocket Test Student",
        username="websocketstudent",
        email="websocketstudent@example.com",
        password_hash=hash_password("TestPassword123"),
        role="student",
        is_active=True,
    )

    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    # Make the WebSocket route use the test database,
    # not the application's real PostgreSQL database.
    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=db_session.get_bind(),
    )

    monkeypatch.setattr(
        websocket_route,
        "SessionLocal",
        TestingSessionLocal,
    )

    # Generate a valid JWT for the test user.
    token = create_access_token({
        "sub": str(user.id),
        "role": user.role,
    })

    # Verify that the permitted frontend origin can connect.
    with client.websocket_connect(
        f"/api/ws?token={token}",
        headers={"origin": "http://localhost:5173"},
    ) as websocket:
        message = websocket.receive_json()

        assert message["type"] == "connection"
        assert message["message"] == (
            "CampusShield real-time connection established."
        )
