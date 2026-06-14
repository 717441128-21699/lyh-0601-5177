from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid

from ..database import get_db
from ..models import SimulationTask as TaskModel, Warning as WarningModel
from ..schemas import (
    SimulationTaskCreate, SimulationTask, SimulationTaskSummary,
    StellarStructureData, PulsationMode, Warning,
    Statistics, ApprovalSubmit, ApprovalRecord,
    TaskRestartRequest, PowerSpectrumData, EchelleData,
    DailyStatsData, Recommendation, TrendDataPoint,
)
from ..services.simulation_service import SimulationService
from ..services.approval_service import ApprovalService, StatisticsService
from ..services.report_service import ReportService
from ..engines.recommendation import RecommendationEngine

router = APIRouter(prefix="/api", tags=["tasks"])


@router.get("/tasks", response_model=List[SimulationTaskSummary])
def get_tasks(
    status: Optional[str] = None,
    star_type: Optional[str] = None,
    evolution_stage: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(TaskModel)
    
    if status:
        query = query.filter(TaskModel.status == status)
    if star_type:
        query = query.filter(TaskModel.stellar_params.has(star_type=star_type))
    if evolution_stage:
        query = query.filter(TaskModel.stellar_params.has(evolution_stage=evolution_stage))
    
    tasks = query.order_by(TaskModel.created_at.desc()).offset(skip).limit(limit).all()
    
    result = []
    for task in tasks:
        result.append(SimulationTaskSummary(
            id=task.id,
            name=task.name,
            status=task.status,
            progress=task.progress,
            current_step=task.current_step,
            star_type=task.stellar_params.star_type,
            evolution_stage=task.stellar_params.evolution_stage,
            created_at=task.created_at,
            updated_at=task.updated_at,
        ))
    
    return result


@router.get("/tasks/{task_id}", response_model=SimulationTask)
def get_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    return task


@router.post("/tasks", response_model=SimulationTask, status_code=201)
async def create_task(
    task_data: SimulationTaskCreate,
    db: Session = Depends(get_db)
):
    service = SimulationService(db)
    task = service.create_task(task_data)
    
    await service.start_simulation(task.id)
    
    return task


@router.post("/tasks/{task_id}/restart", response_model=SimulationTask)
def restart_task(
    task_id: str,
    request: TaskRestartRequest,
    db: Session = Depends(get_db)
):
    service = SimulationService(db)
    task = service.restart_task(task_id, request.adjust_params, request.reason)
    
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    return task


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    db.delete(task)
    db.commit()
    return None


@router.get("/tasks/{task_id}/modes", response_model=List[PulsationMode])
def get_modes(task_id: str, db: Session = Depends(get_db)):
    task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    return task.pulsation_modes


@router.get("/tasks/{task_id}/structure", response_model=Optional[StellarStructureData])
def get_structure(task_id: str, db: Session = Depends(get_db)):
    service = SimulationService(db)
    data = service.get_structure_data(task_id)
    
    if not data:
        raise HTTPException(status_code=404, detail="结构数据不存在")
    
    return StellarStructureData(**data)


@router.get("/tasks/{task_id}/power-spectrum", response_model=Optional[PowerSpectrumData])
def get_power_spectrum(task_id: str, db: Session = Depends(get_db)):
    service = SimulationService(db)
    data = service.get_power_spectrum(task_id)
    
    if not data:
        raise HTTPException(status_code=404, detail="数据不存在")
    
    return data


@router.get("/tasks/{task_id}/echelle", response_model=Optional[EchelleData])
def get_echelle_data(task_id: str, db: Session = Depends(get_db)):
    service = SimulationService(db)
    data = service.get_echelle_data(task_id)
    
    if not data:
        raise HTTPException(status_code=404, detail="数据不存在")
    
    return data


@router.get("/tasks/{task_id}/warnings", response_model=List[Warning])
def get_warnings(task_id: str, db: Session = Depends(get_db)):
    task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    return task.warnings


@router.post("/tasks/{task_id}/warnings/{warning_id}/acknowledge", response_model=Warning)
def acknowledge_warning(
    task_id: str,
    warning_id: str,
    db: Session = Depends(get_db)
):
    warning = db.query(WarningModel).filter(
        WarningModel.id == warning_id,
        WarningModel.task_id == task_id
    ).first()
    
    if not warning:
        raise HTTPException(status_code=404, detail="预警不存在")
    
    warning.acknowledged = True
    db.commit()
    db.refresh(warning)
    
    return warning


@router.get("/approval/pending", response_model=List[SimulationTaskSummary])
def get_pending_approvals(
    level: Optional[int] = None,
    db: Session = Depends(get_db)
):
    service = ApprovalService(db)
    tasks = service.get_pending_approvals(level)
    
    result = []
    for task in tasks:
        result.append(SimulationTaskSummary(
            id=task.id,
            name=task.name,
            status=task.status,
            progress=task.progress,
            current_step=task.current_step,
            star_type=task.stellar_params.star_type,
            evolution_stage=task.stellar_params.evolution_stage,
            created_at=task.created_at,
            updated_at=task.updated_at,
        ))
    
    return result


@router.post("/approval", response_model=ApprovalRecord)
def submit_approval(
    approval_data: ApprovalSubmit,
    db: Session = Depends(get_db)
):
    service = ApprovalService(db)
    record = service.process_approval(approval_data)
    
    if not record:
        raise HTTPException(status_code=400, detail="审批失败")
    
    return record


@router.get("/approval/{task_id}/history", response_model=List[ApprovalRecord])
def get_approval_history(task_id: str, db: Session = Depends(get_db)):
    service = ApprovalService(db)
    return service.get_approval_history(task_id)


@router.get("/archive", response_model=List[SimulationTaskSummary])
def get_archived_tasks(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    tasks = db.query(TaskModel).filter(
        TaskModel.status == "archived"
    ).order_by(TaskModel.updated_at.desc()).offset(skip).limit(limit).all()
    
    result = []
    for task in tasks:
        result.append(SimulationTaskSummary(
            id=task.id,
            name=task.name,
            status=task.status,
            progress=task.progress,
            current_step=task.current_step,
            star_type=task.stellar_params.star_type,
            evolution_stage=task.stellar_params.evolution_stage,
            created_at=task.created_at,
            updated_at=task.updated_at,
        ))
    
    return result


@router.get("/recommendations", response_model=List[Recommendation])
def get_recommendations(
    star_type: Optional[str] = None,
    evolution_stage: Optional[str] = None,
    mass: Optional[float] = None,
    db: Session = Depends(get_db)
):
    engine = RecommendationEngine(db)
    recs = engine.get_recommendations(star_type, evolution_stage, mass)
    return recs


@router.get("/statistics", response_model=Statistics)
def get_statistics(db: Session = Depends(get_db)):
    service = StatisticsService(db)
    return service.get_overall_stats()


@router.get("/statistics/trend", response_model=List[TrendDataPoint])
def get_trend_data(days: int = 30, db: Session = Depends(get_db)):
    service = StatisticsService(db)
    return service.get_trend_data(days)


@router.get("/statistics/daily", response_model=DailyStatsData)
def get_daily_stats(date: Optional[str] = None, db: Session = Depends(get_db)):
    service = StatisticsService(db)
    return service.get_daily_stats(date)
