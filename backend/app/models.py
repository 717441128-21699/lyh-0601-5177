import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, Boolean, DateTime, ForeignKey, Text, Date
from sqlalchemy.orm import relationship

from .database import Base


def generate_uuid():
    return str(uuid.uuid4())


class StellarParams(Base):
    __tablename__ = "stellar_params"

    id = Column(String, primary_key=True, default=generate_uuid)
    luminosity = Column(Float, nullable=False)
    effective_temp = Column(Float, nullable=False)
    metallicity = Column(Float, nullable=False)
    rotation_rate = Column(Float, nullable=False)
    mass = Column(Float)
    radius = Column(Float)
    star_type = Column(String)
    evolution_stage = Column(String)


class AdvancedParams(Base):
    __tablename__ = "advanced_params"

    id = Column(String, primary_key=True, default=generate_uuid)
    mixing_length = Column(Float, default=1.8)
    convective_overshoot = Column(Float, default=0.0)
    diffusion_coefficient = Column(Float, default=0.0)
    initial_helium = Column(Float, default=0.27)


class SimulationTask(Base):
    __tablename__ = "simulation_tasks"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    status = Column(String, nullable=False, default="pending_validation")
    progress = Column(Float, default=0.0)
    current_step = Column(String)
    stellar_params_id = Column(String, ForeignKey("stellar_params.id"), nullable=False)
    advanced_params_id = Column(String, ForeignKey("advanced_params.id"), nullable=False)
    restart_count = Column(Integer, default=0)
    base_frequency = Column(Float)
    frequency_deviation = Column(Float)
    convergence_iterations = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    stellar_params = relationship("StellarParams", lazy="joined")
    advanced_params = relationship("AdvancedParams", lazy="joined")
    warnings = relationship("Warning", back_populates="task", cascade="all, delete-orphan")
    approval_records = relationship("ApprovalRecord", back_populates="task", cascade="all, delete-orphan")
    pulsation_modes = relationship("PulsationMode", back_populates="task", cascade="all, delete-orphan")
    adjustment_logs = relationship("AdjustmentLog", back_populates="task", cascade="all, delete-orphan")
    structure = relationship("StellarStructure", uselist=False, back_populates="task", cascade="all, delete-orphan")


class Warning(Base):
    __tablename__ = "warnings"

    id = Column(String, primary_key=True, default=generate_uuid)
    task_id = Column(String, ForeignKey("simulation_tasks.id"), nullable=False)
    level = Column(String, nullable=False)
    type = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    frequency_deviation = Column(Float)
    acknowledged = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    task = relationship("SimulationTask", back_populates="warnings")


class ApprovalRecord(Base):
    __tablename__ = "approval_records"

    id = Column(String, primary_key=True, default=generate_uuid)
    task_id = Column(String, ForeignKey("simulation_tasks.id"), nullable=False)
    level = Column(Integer, nullable=False)
    approver = Column(String, nullable=False)
    status = Column(String, nullable=False, default="pending")
    comments = Column(Text)
    frequency_residual = Column(Float)
    structure_valid = Column(Boolean)
    created_at = Column(DateTime, default=datetime.utcnow)

    task = relationship("SimulationTask", back_populates="approval_records")


class PulsationMode(Base):
    __tablename__ = "pulsation_modes"

    id = Column(String, primary_key=True, default=generate_uuid)
    task_id = Column(String, ForeignKey("simulation_tasks.id"), nullable=False)
    frequency = Column(Float, nullable=False)
    l_value = Column(Integer, nullable=False)
    n_value = Column(Integer, nullable=False)
    amplitude = Column(Float)
    lifetime = Column(Float)
    mode_type = Column(String)
    inertia = Column(Float)

    task = relationship("SimulationTask", back_populates="pulsation_modes")


class StellarStructure(Base):
    __tablename__ = "stellar_structures"

    id = Column(String, primary_key=True, default=generate_uuid)
    task_id = Column(String, ForeignKey("simulation_tasks.id"), nullable=False)
    hdf5_path = Column(String, nullable=False)
    grid_points = Column(Integer)
    core_rotation_rate = Column(Float)
    envelope_rotation_rate = Column(Float)

    task = relationship("SimulationTask", back_populates="structure")


class AdjustmentLog(Base):
    __tablename__ = "adjustment_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    task_id = Column(String, ForeignKey("simulation_tasks.id"), nullable=False)
    parameter_name = Column(String, nullable=False)
    old_value = Column(Float, nullable=False)
    new_value = Column(Float, nullable=False)
    reason = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow)

    task = relationship("SimulationTask", back_populates="adjustment_logs")


class DailyStats(Base):
    __tablename__ = "daily_stats"

    date = Column(Date, primary_key=True)
    total_tasks = Column(Integer, default=0)
    completed_tasks = Column(Integer, default=0)
    completion_rate = Column(Float, default=0.0)
    avg_frequency_residual = Column(Float, default=0.0)
    avg_convergence_iterations = Column(Float, default=0.0)


class RecommendationHistory(Base):
    __tablename__ = "recommendation_history"

    id = Column(String, primary_key=True, default=generate_uuid)
    star_type = Column(String, nullable=False)
    evolution_stage = Column(String, nullable=False)
    recommended_mixing_length = Column(Float)
    recommended_overshoot = Column(Float)
    success_rate = Column(Float)
    sample_count = Column(Integer, default=0)
