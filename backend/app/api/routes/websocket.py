
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.db.session import SessionLocal
from app.core.config import settings
from app.core.security import verify_access_token
from app.models.user import User
from app.services.websocket_manager import manager


router = APIRouter(tags=["WebSocket"])


@router.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket, token: str):
    # Validate the browser origin before authentication or database access.
    origin = websocket.headers.get("origin")

    allowed_origins = {
        configured_origin.rstrip("/")
        for configured_origin in settings.frontend_origins
    }

    if not origin or origin.rstrip("/") not in allowed_origins:
        await websocket.close(
            code=1008,
            reason="Untrusted WebSocket origin.",
        )
        return

    db = SessionLocal()
    user = None

    try:
        payload = verify_access_token(token)

        if not payload or not payload.get("sub"):
            await websocket.close(code=1008)
            return

        try:
            user_id = int(payload["sub"])
        except (ValueError, TypeError):
            await websocket.close(code=1008)
            return

        user = db.scalar(
            select(User).where(
                User.id == user_id,
                User.is_active.is_(True),
            )
        )

        if not user:
            await websocket.close(code=1008)
            return

        await manager.connect(websocket, user)

        await websocket.send_json({
            "type": "connection",
            "message": "CampusShield real-time connection established.",
        })

        while True:
            await websocket.receive_text()

    except WebSocketDisconnect:
        pass

    finally:
        if user is not None:
            manager.disconnect(websocket)

        db.close()
