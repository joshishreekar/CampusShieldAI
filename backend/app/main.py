import asyncio  
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.services.camera_runtime import camera_runtime

from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.incidents import router as incidents_router
from app.api.routes.departments import router as departments_router
from app.api.routes.users import router as users_router
from app.api.routes.analytics import router as analytics_router
from app.api.routes.notifications import router as notifications_router
from app.api.routes.evidence import router as evidence_router
from app.api.routes.websocket import router as websocket_router
from app.api.routes.cameras import router as cameras_router

from fastapi import Request
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.core.security_headers import SecurityHeadersMiddleware
from app.core.rate_limit import limiter

from starlette.middleware.trustedhost import TrustedHostMiddleware

@asynccontextmanager
async def lifespan(app: FastAPI):
    notification_loop = asyncio.get_running_loop()
    camera_runtime.set_notification_loop(notification_loop)

    try:
        yield
    finally:
        camera_runtime.stop_all()
        camera_runtime.set_notification_loop(None)


app = FastAPI(
    title=settings.app_name,
    description="AI-Powered Campus Emergency and Safety Management System",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(SecurityHeadersMiddleware)
# Register rate limiting.
app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)


app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.trusted_hosts,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "Accept",
    ],
    expose_headers=[
        "Content-Disposition",
    ],
    max_age=600,
)

# Register API routes
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(incidents_router)
app.include_router(departments_router)
app.include_router(users_router)
app.include_router(analytics_router)
app.include_router(notifications_router)
app.include_router(evidence_router)
app.include_router(websocket_router)
app.include_router(cameras_router)


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to CampusShield API",
        "status": "running",
        "docs": "/docs",
    }
