
from fastapi import WebSocket
from fastapi.websockets import WebSocketDisconnect


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[WebSocket, dict] = {}

    async def connect(self, websocket: WebSocket, user):
        await websocket.accept()

        self.active_connections[websocket] = {
            "user_id": user.id,
            "role": user.role,
            "department_id": user.department_id,
        }

    def disconnect(self, websocket: WebSocket):
        self.active_connections.pop(websocket, None)

    async def send_to_recipients(self, payload: dict, predicate):
        disconnected = []

        for websocket, user_info in list(self.active_connections.items()):
            if not predicate(user_info):
                continue

            try:
                await websocket.send_json(payload)
            except (WebSocketDisconnect, RuntimeError, OSError):
                disconnected.append(websocket)

        for websocket in disconnected:
            self.disconnect(websocket)

    async def notify_department_and_admins(
        self,
        department_id: int,
        payload: dict,
    ):
        await self.send_to_recipients(
            payload,
            lambda user: (
                user["role"] == "admin"
                or (
                    user["role"] == "department"
                    and user["department_id"] == department_id
                )
            ),
        )

    async def notify_departments_and_admins(
        self,
        department_payloads: dict[int, dict],
        admin_payload: dict,
    ):
        """Send each department its notification and admins one event per alert."""
        disconnected = []

        for websocket, user_info in list(self.active_connections.items()):
            if user_info["role"] == "admin":
                payload = admin_payload
            elif user_info["role"] == "department":
                payload = department_payloads.get(user_info["department_id"])
            else:
                continue

            if payload is None:
                continue

            try:
                await websocket.send_json(payload)
            except (WebSocketDisconnect, RuntimeError, OSError):
                disconnected.append(websocket)

        for websocket in disconnected:
            self.disconnect(websocket)

    async def notify_user_and_admins(
        self,
        user_id: int,
        payload: dict,
    ):
        await self.send_to_recipients(
            payload,
            lambda user: (
                user["role"] == "admin"
                or user["user_id"] == user_id
            ),
        )

    async def notify_all_admins(self, payload: dict):
        await self.send_to_recipients(
            payload,
            lambda user: user["role"] == "admin",
        )


manager = ConnectionManager()
