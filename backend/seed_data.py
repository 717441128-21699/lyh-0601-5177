from datetime import datetime, timedelta
from sqlalchemy.orm import Session
import uuid

from app.models import (
    SimulationTask, StellarParams, AdvancedParams,
    Warning, PulsationMode, ApprovalRecord, DailyStats
)
from app.schemas import SimulationTaskCreate, StellarParamsCreate, AdvancedParamsCreate


def seed_demo_data(db: Session):
    if db.query(SimulationTask).count() > 0:
        return
    
    tasks_data = [
        {
            "name": "太阳型恒星模拟-Sun-001",
            "params": {
                "luminosity": 1.0,
                "effective_temp": 5778.0,
                "metallicity": 0.0,
                "rotation_rate": 2.0,
                "star_type": "G-type",
                "evolution_stage": "main_sequence",
            },
            "advanced": {
                "mixing_length": 1.8,
                "convective_overshoot": 0.0,
                "diffusion_coefficient": 0.0,
                "initial_helium": 0.27,
            },
            "status": "completed",
            "progress": 100.0,
            "days_ago": 1,
        },
        {
            "name": "红巨星模拟-RGB-042",
            "params": {
                "luminosity": 50.0,
                "effective_temp": 4500.0,
                "metallicity": -0.2,
                "rotation_rate": 1.5,
                "star_type": "K-type",
                "evolution_stage": "red_giant_branch",
            },
            "advanced": {
                "mixing_length": 1.9,
                "convective_overshoot": 0.0,
                "diffusion_coefficient": 1e-4,
                "initial_helium": 0.28,
            },
            "status": "frequency_calculation",
            "progress": 45.0,
            "days_ago": 0,
        },
        {
            "name": "A型主序星模拟-A-108",
            "params": {
                "luminosity": 15.0,
                "effective_temp": 8500.0,
                "metallicity": 0.1,
                "rotation_rate": 120.0,
                "star_type": "A-type",
                "evolution_stage": "main_sequence",
            },
            "advanced": {
                "mixing_length": 1.7,
                "convective_overshoot": 0.1,
                "diffusion_coefficient": 0.0,
                "initial_helium": 0.27,
            },
            "status": "model_building",
            "progress": 20.0,
            "days_ago": 0,
        },
        {
            "name": "低质量恒星-M003",
            "params": {
                "luminosity": 0.1,
                "effective_temp": 3500.0,
                "metallicity": -0.5,
                "rotation_rate": 5.0,
                "star_type": "M-type",
                "evolution_stage": "main_sequence",
            },
            "advanced": {
                "mixing_length": 2.0,
                "convective_overshoot": 0.0,
                "diffusion_coefficient": 0.0,
                "initial_helium": 0.25,
            },
            "status": "approval_level1",
            "progress": 100.0,
            "days_ago": 2,
        },
        {
            "name": "次巨星模拟-SG-017",
            "params": {
                "luminosity": 5.0,
                "effective_temp": 5200.0,
                "metallicity": 0.05,
                "rotation_rate": 3.0,
                "star_type": "G-type",
                "evolution_stage": "subgiant",
            },
            "advanced": {
                "mixing_length": 1.85,
                "convective_overshoot": 0.02,
                "diffusion_coefficient": 0.0,
                "initial_helium": 0.27,
            },
            "status": "pattern_recognition",
            "progress": 60.0,
            "days_ago": 0,
        },
        {
            "name": "已归档太阳模拟-Archived-001",
            "params": {
                "luminosity": 1.0,
                "effective_temp": 5777.0,
                "metallicity": 0.0,
                "rotation_rate": 2.0,
                "star_type": "G-type",
                "evolution_stage": "main_sequence",
            },
            "advanced": {
                "mixing_length": 1.8,
                "convective_overshoot": 0.0,
                "diffusion_coefficient": 0.0,
                "initial_helium": 0.27,
            },
            "status": "archived",
            "progress": 100.0,
            "days_ago": 7,
        },
        {
            "name": "大质量恒星模拟-O-001",
            "params": {
                "luminosity": 10000.0,
                "effective_temp": 35000.0,
                "metallicity": 0.0,
                "rotation_rate": 200.0,
                "star_type": "O-type",
                "evolution_stage": "main_sequence",
            },
            "advanced": {
                "mixing_length": 1.3,
                "convective_overshoot": 0.2,
                "diffusion_coefficient": 0.01,
                "initial_helium": 0.3,
            },
            "status": "structure_inversion",
            "progress": 80.0,
            "days_ago": 0,
        },
        {
            "name": "异常回退任务-Fallback-003",
            "params": {
                "luminosity": 100.0,
                "effective_temp": 10000.0,
                "metallicity": 0.5,
                "rotation_rate": 50.0,
                "star_type": "B-type",
                "evolution_stage": "main_sequence",
            },
            "advanced": {
                "mixing_length": 1.5,
                "convective_overshoot": 0.1,
                "diffusion_coefficient": 0.001,
                "initial_helium": 0.28,
            },
            "status": "fallback",
            "progress": 35.0,
            "days_ago": 1,
        },
    ]
    
    for i, task_data in enumerate(tasks_data):
        stellar_params = StellarParams(**task_data["params"])
        advanced_params = AdvancedParams(**task_data["advanced"])
        
        db.add(stellar_params)
        db.add(advanced_params)
        db.flush()
        
        task = SimulationTask(
            name=task_data["name"],
            status=task_data["status"],
            progress=task_data["progress"],
            current_step=get_status_label(task_data["status"]),
            stellar_params_id=stellar_params.id,
            advanced_params_id=advanced_params.id,
            convergence_iterations=8 if task_data["status"] in ["completed", "archived"] else 0,
            base_frequency=3100.0 if task_data["status"] in ["completed", "archived"] else None,
            frequency_deviation=0.0003 if task_data["status"] in ["completed", "archived"] else None,
        )
        
        created_at = datetime.utcnow() - timedelta(days=task_data["days_ago"])
        task.created_at = created_at
        task.updated_at = created_at
        
        db.add(task)
        db.flush()
        
        if task_data["status"] in ["completed", "archived", "approval_level1", "approval_level2"]:
            seed_modes(db, task.id, stellar_params)
        
        if task_data["status"] == "fallback":
            warning = Warning(
                task_id=task.id,
                level="critical",
                type="convergence_failure",
                message="模型计算不收敛，已回退至上一稳定状态",
            )
            db.add(warning)
        
        if i == 2:
            warning = Warning(
                task_id=task.id,
                level="warning",
                type="high_rotation",
                message="自转速率较高，可能影响模式识别精度",
            )
            db.add(warning)
    
    seed_daily_stats(db)
    
    db.commit()


def get_status_label(status: str) -> str:
    labels = {
        "pending_validation": "等待参数校验",
        "model_building": "构建恒星结构模型",
        "frequency_calculation": "计算振荡频率",
        "pattern_recognition": "识别脉动模式",
        "structure_inversion": "进行结构反演",
        "completed": "模拟完成",
        "fallback": "异常回退",
        "approval_level1": "等待博士后审批",
        "approval_level2": "等待教授审批",
        "archived": "已归档",
        "paused": "已暂停",
    }
    return labels.get(status, status)


def seed_modes(db: Session, task_id: str, stellar_params: StellarParams):
    import numpy as np
    
    nu_max = 3150.0 * stellar_params.luminosity ** 0.0 / np.sqrt(stellar_params.mass or 1.0)
    delta_nu = 135.1 * np.sqrt((stellar_params.mass or 1.0) / (stellar_params.radius or 1.0) ** 3)
    
    modes = []
    for l in range(4):
        for n in range(5, 25):
            epsilon = 1.5 + 0.1 * l
            freq = delta_nu * (n + l / 2 + epsilon)
            
            amp = 50.0 * np.exp(-((freq - nu_max) / (2.5 * delta_nu)) ** 2)
            amp /= np.sqrt(2 * l + 1)
            
            lifetime = 100.0 * (10.0 / (n + 1)) ** 2 * (1 + 0.1 * l)
            inertia = 10.0 ** (-0.1 * n) * (l + 1) * 0.5
            
            modes.append(PulsationMode(
                task_id=task_id,
                frequency=float(freq),
                l_value=l,
                n_value=n,
                amplitude=float(max(1.0, amp)),
                lifetime=float(max(10.0, lifetime)),
                mode_type="p",
                inertia=float(max(0.001, inertia)),
            ))
    
    for mode in modes:
        db.add(mode)


def seed_daily_stats(db: Session):
    from datetime import timedelta
    
    for i in range(30):
        date = datetime.utcnow().date() - timedelta(days=29 - i)
        
        total = 8 + int(5 * (i / 30))
        completed = int(total * (0.7 + 0.2 * (i / 30)))
        
        stat = DailyStats(
            date=date,
            total_tasks=total,
            completed_tasks=completed,
            completion_rate=completed / total,
            avg_frequency_residual=0.0005 + 0.0003 * (1 - i / 30),
            avg_convergence_iterations=8 + int(2 * (1 - i / 30)),
        )
        db.add(stat)
