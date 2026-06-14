from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .config import settings
from .database import engine, Base, get_db
from .routers import api_router
from .websockets.connection import websocket_endpoint


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    
    from .database import SessionLocal
    from .services.simulation_service import SimulationService
    from .schemas import (
        SimulationTaskCreate, StellarParamsCreate, AdvancedParamsCreate
    )
    
    db = SessionLocal()
    
    try:
        import sys
        import os
        sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        import seed_data
        seed_data.seed_demo_data(db)
    except Exception:
        pass
    
    db.close()
    
    yield
    
    print("应用关闭")


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description="高精度星震学模拟与恒星内部结构反演平台",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.websocket("/ws/tasks/{task_id}")
async def websocket_route(websocket, task_id: str):
    from .websockets.connection import websocket_endpoint
    await websocket_endpoint(websocket, task_id)


@app.get("/")
async def root():
    return {
        "name": settings.app_name,
        "version": settings.version,
        "status": "running",
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
