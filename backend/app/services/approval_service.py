from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session

from ..models import SimulationTask, ApprovalRecord, DailyStats
from ..schemas import ApprovalSubmit
from ..engines.state_machine import state_machine, TaskStatus


class ApprovalService:
    def __init__(self, db: Session):
        self.db = db

    def get_pending_approvals(self, level: int = None) -> List[SimulationTask]:
        query = self.db.query(SimulationTask)
        
        if level == 1:
            query = query.filter(SimulationTask.status == TaskStatus.APPROVAL_LEVEL1)
        elif level == 2:
            query = query.filter(SimulationTask.status == TaskStatus.APPROVAL_LEVEL2)
        else:
            query = query.filter(
                SimulationTask.status.in_([
                    TaskStatus.APPROVAL_LEVEL1,
                    TaskStatus.APPROVAL_LEVEL2
                ])
            )
        
        return query.order_by(SimulationTask.created_at.desc()).all()

    def submit_for_approval(self, task_id: str) -> Optional[SimulationTask]:
        task = self.db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
        if not task:
            return None
        
        if task.status != TaskStatus.COMPLETED:
            return None
        
        new_status = state_machine.transition(task.status, "submit_approval1")
        if new_status:
            task.status = new_status
            task.current_step = "等待博士后审批"
            task.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(task)
        
        return task

    def process_approval(self, approval_data: ApprovalSubmit) -> Optional[ApprovalRecord]:
        task = self.db.query(SimulationTask).filter(
            SimulationTask.id == approval_data.task_id
        ).first()
        
        if not task:
            return None
        
        record = ApprovalRecord(
            task_id=approval_data.task_id,
            level=approval_data.level,
            approver=approval_data.approver,
            status=approval_data.status,
            comments=approval_data.comments,
            frequency_residual=approval_data.frequency_residual,
            structure_valid=approval_data.structure_valid,
        )
        
        self.db.add(record)
        
        if approval_data.status == "approved":
            if approval_data.level == 1 and task.status == TaskStatus.APPROVAL_LEVEL1:
                new_status = state_machine.transition(task.status, "approve")
                if new_status:
                    task.status = new_status
                    task.current_step = "等待教授审批"
            elif approval_data.level == 2 and task.status == TaskStatus.APPROVAL_LEVEL2:
                new_status = state_machine.transition(task.status, "approve")
                if new_status:
                    task.status = new_status
                    task.current_step = "已归档至恒星建模数据库"
        elif approval_data.status == "rejected":
            if approval_data.level == 1:
                new_status = state_machine.transition(task.status, "reject")
                if new_status:
                    task.status = new_status
                    task.current_step = "审批被拒绝，返回重新计算"
        
        task.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(record)
        
        return record

    def get_approval_history(self, task_id: str) -> List[ApprovalRecord]:
        return self.db.query(ApprovalRecord).filter(
            ApprovalRecord.task_id == task_id
        ).order_by(ApprovalRecord.created_at.desc()).all()


class StatisticsService:
    def __init__(self, db: Session):
        self.db = db

    def get_overall_stats(self) -> Dict[str, Any]:
        from .simulation_service import compute_statistics
        
        tasks = self.db.query(SimulationTask).all()
        stats = compute_statistics(tasks)
        
        return stats

    def get_trend_data(self, days: int = 30) -> List[Dict[str, Any]]:
        from datetime import timedelta
        
        end_date = datetime.utcnow().date()
        start_date = end_date - timedelta(days=days - 1)
        
        daily_stats = self.db.query(DailyStats).filter(
            DailyStats.date >= start_date,
            DailyStats.date <= end_date
        ).order_by(DailyStats.date).all()
        
        if not daily_stats:
            return self._generate_mock_trend_data(days)
        
        result = []
        for stat in daily_stats:
            result.append({
                "date": stat.date.isoformat(),
                "completion_rate": stat.completion_rate,
                "avg_frequency_residual": stat.avg_frequency_residual,
                "total_tasks": stat.total_tasks,
            })
        
        return result

    def _generate_mock_trend_data(self, days: int) -> List[Dict[str, Any]]:
        from datetime import timedelta
        import random
        
        end_date = datetime.utcnow().date()
        result = []
        
        for i in range(days):
            date = end_date - timedelta(days=days - 1 - i)
            base_rate = 0.75 + i * 0.003
            result.append({
                "date": date.isoformat(),
                "completion_rate": round(min(0.95, base_rate + random.uniform(-0.05, 0.05)), 4),
                "avg_frequency_residual": round(0.0005 + random.uniform(-0.0002, 0.0003), 6),
                "total_tasks": random.randint(5, 20),
            })
        
        return result

    def get_daily_stats(self, date: str = None) -> Optional[Dict[str, Any]]:
        if date:
            from datetime import date as date_type
            target_date = date_type.fromisoformat(date)
        else:
            target_date = datetime.utcnow().date()
        
        stat = self.db.query(DailyStats).filter(DailyStats.date == target_date).first()
        
        if not stat:
            return {
                "date": target_date.isoformat(),
                "total_tasks": 0,
                "completed_tasks": 0,
                "completion_rate": 0.0,
                "avg_frequency_residual": 0.0,
                "avg_convergence_iterations": 0.0,
            }
        
        return {
            "date": stat.date.isoformat(),
            "total_tasks": stat.total_tasks,
            "completed_tasks": stat.completed_tasks,
            "completion_rate": stat.completion_rate,
            "avg_frequency_residual": stat.avg_frequency_residual,
            "avg_convergence_iterations": stat.avg_convergence_iterations,
        }

    def compute_daily_stats(self, date: str = None):
        if date:
            from datetime import date as date_type
            target_date = date_type.fromisoformat(date)
        else:
            target_date = datetime.utcnow().date()
        
        tasks = self.db.query(SimulationTask).filter(
            SimulationTask.created_at >= datetime.combine(target_date, datetime.min.time()),
            SimulationTask.created_at < datetime.combine(
                target_date + timedelta(days=1), datetime.min.time()
            )
        ).all()
        
        total = len(tasks)
        completed = sum(1 for t in tasks 
                       if t.status in [TaskStatus.COMPLETED, TaskStatus.ARCHIVED])
        
        residuals = [t.frequency_deviation for t in tasks 
                    if t.frequency_deviation is not None]
        avg_residual = sum(residuals) / len(residuals) if residuals else 0
        
        iterations = [t.convergence_iterations for t in tasks 
                     if t.convergence_iterations is not None]
        avg_iterations = sum(iterations) / len(iterations) if iterations else 0
        
        completion_rate = completed / total if total > 0 else 0
        
        existing = self.db.query(DailyStats).filter(DailyStats.date == target_date).first()
        
        if existing:
            existing.total_tasks = total
            existing.completed_tasks = completed
            existing.completion_rate = completion_rate
            existing.avg_frequency_residual = avg_residual
            existing.avg_convergence_iterations = avg_iterations
        else:
            stat = DailyStats(
                date=target_date,
                total_tasks=total,
                completed_tasks=completed,
                completion_rate=completion_rate,
                avg_frequency_residual=avg_residual,
                avg_convergence_iterations=avg_iterations,
            )
            self.db.add(stat)
        
        self.db.commit()
