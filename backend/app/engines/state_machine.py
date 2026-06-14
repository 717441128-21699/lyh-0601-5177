from enum import Enum
from typing import Callable, Dict, Optional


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


class SimulationStateMachine:
    def __init__(self):
        self.transitions: Dict[str, Dict[str, Callable]] = {}
        self._init_transitions()

    def _init_transitions(self):
        self.transitions = {
            TaskStatus.PENDING_VALIDATION: {
                "validate": self._to_model_building,
                "invalidate": self._to_fallback,
            },
            TaskStatus.MODEL_BUILDING: {
                "complete": self._to_frequency_calculation,
                "fail": self._to_fallback,
            },
            TaskStatus.FREQUENCY_CALCULATION: {
                "complete": self._to_pattern_recognition,
                "warn": self._handle_warning,
                "fail": self._to_fallback,
            },
            TaskStatus.PATTERN_RECOGNITION: {
                "complete": self._to_structure_inversion,
                "warn": self._handle_warning,
                "fail": self._to_fallback,
            },
            TaskStatus.STRUCTURE_INVERSION: {
                "complete": self._to_completed,
                "fail": self._to_fallback,
            },
            TaskStatus.COMPLETED: {
                "submit_approval1": self._to_approval1,
            },
            TaskStatus.APPROVAL_LEVEL1: {
                "approve": self._to_approval2,
                "reject": self._to_frequency_calculation,
            },
            TaskStatus.APPROVAL_LEVEL2: {
                "approve": self._to_archived,
                "reject": self._to_fallback,
            },
            TaskStatus.FALLBACK: {
                "restart": self._to_model_building,
            },
        }

    def can_transition(self, current_status: str, event: str) -> bool:
        if current_status not in self.transitions:
            return False
        return event in self.transitions[current_status]

    def transition(self, current_status: str, event: str) -> Optional[str]:
        if not self.can_transition(current_status, event):
            return None
        handler = self.transitions[current_status][event]
        return handler()

    def _to_model_building(self) -> str:
        return TaskStatus.MODEL_BUILDING

    def _to_frequency_calculation(self) -> str:
        return TaskStatus.FREQUENCY_CALCULATION

    def _to_pattern_recognition(self) -> str:
        return TaskStatus.PATTERN_RECOGNITION

    def _to_structure_inversion(self) -> str:
        return TaskStatus.STRUCTURE_INVERSION

    def _to_completed(self) -> str:
        return TaskStatus.COMPLETED

    def _to_fallback(self) -> str:
        return TaskStatus.FALLBACK

    def _to_approval1(self) -> str:
        return TaskStatus.APPROVAL_LEVEL1

    def _to_approval2(self) -> str:
        return TaskStatus.APPROVAL_LEVEL2

    def _to_archived(self) -> str:
        return TaskStatus.ARCHIVED

    def _handle_warning(self) -> str:
        return None


state_machine = SimulationStateMachine()


TASK_STATUS_LABELS = {
    TaskStatus.PENDING_VALIDATION: "待校验",
    TaskStatus.MODEL_BUILDING: "模型构建",
    TaskStatus.FREQUENCY_CALCULATION: "频率计算",
    TaskStatus.PATTERN_RECOGNITION: "模式识别",
    TaskStatus.STRUCTURE_INVERSION: "结构反演",
    TaskStatus.COMPLETED: "已完成",
    TaskStatus.FALLBACK: "异常回退",
    TaskStatus.APPROVAL_LEVEL1: "博士后审批",
    TaskStatus.APPROVAL_LEVEL2: "教授审批",
    TaskStatus.ARCHIVED: "已归档",
    TaskStatus.PAUSED: "已暂停",
}

TASK_STATUS_ORDER = [
    TaskStatus.PENDING_VALIDATION,
    TaskStatus.MODEL_BUILDING,
    TaskStatus.FREQUENCY_CALCULATION,
    TaskStatus.PATTERN_RECOGNITION,
    TaskStatus.STRUCTURE_INVERSION,
    TaskStatus.COMPLETED,
]
