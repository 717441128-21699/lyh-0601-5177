import asyncio
import json
from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from ..database import SessionLocal
from ..models import SimulationTask
from ..services.simulation_service import SimulationService


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, task_id: str, websocket: WebSocket):
        await websocket.accept()
        if task_id not in self.active_connections:
            self.active_connections[task_id] = set()
        self.active_connections[task_id].add(websocket)

    def disconnect(self, task_id: str, websocket: WebSocket):
        if task_id in self.active_connections:
            self.active_connections[task_id].discard(websocket)
            if not self.active_connections[task_id]:
                del self.active_connections[task_id]

    async def send_to_task(self, task_id: str, message: dict):
        if task_id in self.active_connections:
            dead_connections = set()
            for websocket in self.active_connections[task_id]:
                try:
                    await websocket.send_json(message)
                except Exception:
                    dead_connections.add(websocket)
            
            for ws in dead_connections:
                self.active_connections[task_id].discard(ws)


manager = ConnectionManager()


async def websocket_endpoint(websocket: WebSocket, task_id: str):
    await manager.connect(task_id, websocket)
    
    try:
        db = SessionLocal()
        task = db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
        
        if task:
            initial_state = {
                "type": "initial",
                "task_id": task_id,
                "status": task.status,
                "progress": task.progress,
                "current_step": task.current_step,
                "warnings": [
                    {
                        "id": w.id,
                        "level": w.level,
                        "type": w.type,
                        "message": w.message,
                        "timestamp": w.timestamp.isoformat(),
                    }
                    for w in task.warnings
                ],
            }
            await websocket.send_json(initial_state)
        
        db.close()
        
        while True:
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
            except json.JSONDecodeError:
                pass
    
    except WebSocketDisconnect:
        manager.disconnect(task_id, websocket)


async def broadcast_task_update(task_id: str, db: Session):
    task = db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
    if not task:
        return
    
    update = {
        "type": "update",
        "task_id": task_id,
        "status": task.status,
        "progress": task.progress,
        "current_step": task.current_step,
        "updated_at": task.updated_at.isoformat(),
    }
    
    await manager.send_to_task(task_id, update)


async def broadcast_warning(task_id: str, warning):
    message = {
        "type": "warning",
        "task_id": task_id,
        "warning": {
            "id": warning.id,
            "level": warning.level,
            "type": warning.type,
            "message": warning.message,
            "frequency_deviation": warning.frequency_deviation,
            "timestamp": warning.timestamp.isoformat(),
        },
    }
    
    await manager.send_to_task(task_id, message)
