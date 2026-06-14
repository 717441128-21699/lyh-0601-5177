from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional
from enum import Enum


class TaskStatus(str, Enum):
    PENDING_VALIDATION = "pending_validation"
    MODEL_BUILDING = "model_building"
    FREQUENCY_CALCULATION = "frequency_calculation"
    PATTERN_RECOGNITION = "pattern_recognition"
    STRUCTURE_INVERSION = "structure_inversion"
    COMPLETED = "completed"
    FALLBACK = "fallback"
    APPROVAL_LEVEL1 = "approval_level1"
    APPROVAL_LEVEL2 = "approval_level2"
    ARCHIVED = "archived"
    PAUSED = "paused"


class WarningLevel(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class ModeType(str, Enum):
    P_MODE = "p"
    G_MODE = "g"
    F_MODE = "f"


class StellarParamsBase(BaseModel):
    luminosity: float = Field(..., description="光度 (L☉)")
    effective_temp: float = Field(..., description="有效温度 (K)")
    metallicity: float = Field(..., description="金属丰度 [Fe/H]")
    rotation_rate: float = Field(..., description="自转速率 (km/s)")
    mass: Optional[float] = Field(None, description="质量 (M☉)")
    radius: Optional[float] = Field(None, description="半径 (R☉)")
    star_type: Optional[str] = Field(None, description="恒星类型")
    evolution_stage: Optional[str] = Field(None, description="演化阶段")


class StellarParamsCreate(StellarParamsBase):
    pass


class StellarParams(StellarParamsBase):
    id: str

    class Config:
        from_attributes = True


class AdvancedParamsBase(BaseModel):
    mixing_length: float = Field(1.8, description="混合长度参数 α")
    convective_overshoot: float = Field(0.0, description="对流超射")
    diffusion_coefficient: float = Field(0.0, description="扩散系数")
    initial_helium: float = Field(0.27, description="初始氦丰度")


class AdvancedParamsCreate(AdvancedParamsBase):
    pass


class AdvancedParams(AdvancedParamsBase):
    id: str

    class Config:
        from_attributes = True


class WarningBase(BaseModel):
    level: WarningLevel
    type: str
    message: str
    frequency_deviation: Optional[float] = None


class WarningCreate(WarningBase):
    task_id: str


class Warning(WarningBase):
    id: str
    acknowledged: bool
    timestamp: datetime

    class Config:
        from_attributes = True


class PulsationModeBase(BaseModel):
    frequency: float
    l_value: int
    n_value: int
    amplitude: Optional[float] = None
    lifetime: Optional[float] = None
    mode_type: Optional[str] = None
    inertia: Optional[float] = None


class PulsationModeCreate(PulsationModeBase):
    task_id: str


class PulsationMode(PulsationModeBase):
    id: str

    class Config:
        from_attributes = True


class ApprovalRecordBase(BaseModel):
    level: int
    approver: str
    comments: Optional[str] = None
    frequency_residual: Optional[float] = None
    structure_valid: Optional[bool] = None


class ApprovalCreate(ApprovalRecordBase):
    task_id: str
    status: str = "pending"


class ApprovalRecord(ApprovalRecordBase):
    id: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class AdjustmentLogBase(BaseModel):
    parameter_name: str
    old_value: float
    new_value: float
    reason: Optional[str] = None


class AdjustmentLogCreate(AdjustmentLogBase):
    task_id: str


class AdjustmentLog(AdjustmentLogBase):
    id: str
    timestamp: datetime

    class Config:
        from_attributes = True


class SimulationTaskBase(BaseModel):
    name: str


class SimulationTaskCreate(SimulationTaskBase):
    stellar_params: StellarParamsCreate
    advanced_params: AdvancedParamsCreate = AdvancedParamsCreate()


class SimulationTask(SimulationTaskBase):
    id: str
    status: TaskStatus
    progress: float
    current_step: Optional[str] = None
    restart_count: int
    base_frequency: Optional[float] = None
    frequency_deviation: Optional[float] = None
    convergence_iterations: int
    created_at: datetime
    updated_at: datetime
    stellar_params: StellarParams
    advanced_params: AdvancedParams
    warnings: List[Warning] = []
    pulsation_modes: List[PulsationMode] = []
    approval_records: List[ApprovalRecord] = []
    adjustment_logs: List[AdjustmentLog] = []

    class Config:
        from_attributes = True


class SimulationTaskSummary(BaseModel):
    id: str
    name: str
    status: TaskStatus
    progress: float
    current_step: Optional[str] = None
    star_type: Optional[str] = None
    evolution_stage: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class StellarStructureData(BaseModel):
    radius: List[float]
    mass: List[float]
    temperature: List[float]
    density: List[float]
    pressure: List[float]
    brunt_vaisala: List[float]
    rotation_rate: List[float]
    convective_zone: List[bool]


class Statistics(BaseModel):
    total_tasks: int
    completion_rate: float
    avg_frequency_residual: float
    avg_convergence_iterations: float
    today_tasks: int
    tasks_by_status: dict


class TrendDataPoint(BaseModel):
    date: str
    completion_rate: float
    avg_frequency_residual: float
    total_tasks: int


class DailyStatsData(BaseModel):
    date: str
    total_tasks: int
    completed_tasks: int
    completion_rate: float
    avg_frequency_residual: float
    avg_convergence_iterations: float


class Recommendation(BaseModel):
    star_type: str
    evolution_stage: str
    recommended_mixing_length: float
    recommended_overshoot: float
    success_rate: float
    sample_count: int


class ApprovalSubmit(BaseModel):
    task_id: str
    level: int
    approver: str
    status: str
    comments: Optional[str] = None
    frequency_residual: Optional[float] = None
    structure_valid: Optional[bool] = None


class TaskRestartRequest(BaseModel):
    adjust_params: Optional[dict] = None
    reason: Optional[str] = None


class PowerSpectrumData(BaseModel):
    frequencies: List[float]
    power: List[float]


class EchelleData(BaseModel):
    frequencies: List[float]
    l_values: List[int]
    n_values: List[int]
    delta_nu: float
    echelle_freq: List[float]
    echelle_phase: List[float]
