import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.core.rate_limit import limiter

from app.db.session import Base, get_db
from app.main import app
from app.models import (
    Department,
    User,
    Incident,
    IncidentHistory,
    Notification,
    IncidentEvidence,
    CameraSource,
    AIAlert,
)


@pytest.fixture
def test_engine():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=engine)

    yield engine

    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture
def db_session(test_engine):
    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client(test_engine, monkeypatch):
    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    # Health endpoint uses the global engine directly.
    monkeypatch.setattr(
        "app.api.routes.health.engine",
        test_engine,
    )

    # Do not use TestClient as a context manager:
    # camera lifespan startup/shutdown is not needed for API tests.
    test_client = TestClient(app)

    yield test_client

    limiter.reset()
    app.dependency_overrides.clear()
