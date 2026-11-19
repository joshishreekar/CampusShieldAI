from fastapi import APIRouter
from sqlalchemy import text
from app.db.session import engine

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check():
    result = {"status": "healthy", "application": "CampusShield"}
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        result["database"] = "connected"
    except Exception as exc:
        result["database"] = "not_connected"
        result["database_message"] = str(exc).splitlines()[0][:200]
    return result
