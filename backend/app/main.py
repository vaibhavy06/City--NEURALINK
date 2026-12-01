"""SPIDER-SENSE Backend - FastAPI Application Entry Point."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from .config import get_settings
from .database import engine, Base, SessionLocal
from .services.seed import seed_demo_data
from .api import incidents, cyber, briefings, monitoring, sources, analytics, assistant, cameras, reports, notifications, health, auth, knowledge, conversations

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: create tables, seed demo data, ingest real data, start worker."""
    # Create tables
    Base.metadata.create_all(bind=engine)

    # Seed demo data
    db = SessionLocal()
    try:
        seed_demo_data(db)

        # Ingest real RSS data on startup (non-blocking errors)
        if settings.demo_mode:
            # In demo mode, still ingest real RSS feeds alongside simulated data
            try:
                from .services.real_ingestion import ingest_all_rss_sources
                import asyncio
                loop = asyncio.get_event_loop()
                await loop.run_in_executor(None, lambda: ingest_all_rss_sources(db))
            except Exception as e:
                print(f"Real data ingestion on startup failed: {e}")
    finally:
        db.close()

    # Start background worker
    worker = None
    if settings.worker_enabled:
        try:
            from .workers.alert_engine import start_worker
            worker = start_worker()
        except Exception as e:
            print(f"Worker failed to start: {e}")

    yield

    # Cleanup
    if worker:
        try:
            worker.stop()
        except Exception:
            pass


app = FastAPI(
    title="SPIDER-SENSE API",
    description="AI-Powered Regional Intelligence, Public Safety & Cyber Threat Awareness Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, prefix="/api/v1", tags=["health"])
app.include_router(auth.router, prefix="/api/v1", tags=["auth"])
app.include_router(incidents.router, prefix="/api/v1", tags=["incidents"])
app.include_router(cyber.router, prefix="/api/v1", tags=["cyber"])
app.include_router(briefings.router, prefix="/api/v1", tags=["briefings"])
app.include_router(monitoring.router, prefix="/api/v1", tags=["monitoring"])
app.include_router(sources.router, prefix="/api/v1", tags=["sources"])
app.include_router(analytics.router, prefix="/api/v1", tags=["analytics"])
app.include_router(assistant.router, prefix="/api/v1", tags=["assistant"])
app.include_router(cameras.router, prefix="/api/v1", tags=["cameras"])
app.include_router(reports.router, prefix="/api/v1", tags=["reports"])
app.include_router(notifications.router, prefix="/api/v1", tags=["notifications"])
app.include_router(knowledge.router, prefix="/api/v1", tags=["knowledge"])
app.include_router(conversations.router, prefix="/api/v1", tags=["conversations"])

# Serve uploaded files if uploads directory exists
uploads_dir = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")


@app.get("/")
def root():
    return {
        "name": "SPIDER-SENSE API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
        "demo_mode": settings.demo_mode,
    }


@app.get("/api/v1")
def api_root():
    return {
        "name": "SPIDER-SENSE API",
        "version": "1.0.0",
        "status": "operational",
        "demo_mode": settings.demo_mode,
    }
