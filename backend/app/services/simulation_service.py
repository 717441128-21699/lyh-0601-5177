import asyncio
import uuid
from datetime import datetime
from typing import Dict, List, Optional, Any
import numpy as np
import h5py
from pathlib import Path

from sqlalchemy.orm import Session

from ..config import settings
from ..models import (
    SimulationTask, StellarParams, AdvancedParams, Warning,
    PulsationMode, StellarStructure, AdjustmentLog, ApprovalRecord
)
from ..schemas import SimulationTaskCreate
from ..engines.state_machine import state_machine, TaskStatus, TASK_STATUS_ORDER
from ..engines.stellar_structure import StellarStructureModel, estimate_stellar_mass, estimate_stellar_radius
from ..engines.pulsation_solver import PulsationSolver
from ..engines.pattern_recognition import PatternRecognizer, StructureInverter
from ..engines.recommendation import QualityMonitor


class SimulationService:
    def __init__(self, db: Session):
        self.db = db
        self.active_simulations: Dict[str, asyncio.Task] = {}
        self.quality_monitor = QualityMonitor(db)

    def create_task(self, task_data: SimulationTaskCreate) -> SimulationTask:
        stellar_params = StellarParams(**task_data.stellar_params.model_dump())
        
        if not stellar_params.mass:
            stellar_params.mass = estimate_stellar_mass(
                stellar_params.luminosity,
                stellar_params.effective_temp,
                stellar_params.metallicity
            )
        
        if not stellar_params.radius:
            stellar_params.radius = estimate_stellar_radius(
                stellar_params.luminosity,
                stellar_params.effective_temp
            )
        
        if not stellar_params.star_type:
            stellar_params.star_type = self._classify_star_type(
                stellar_params.mass,
                stellar_params.luminosity,
                stellar_params.effective_temp
            )
        
        if not stellar_params.evolution_stage:
            stellar_params.evolution_stage = self._estimate_evolution_stage(
                stellar_params.mass,
                stellar_params.luminosity,
                stellar_params.effective_temp
            )
        
        advanced_params = AdvancedParams(**task_data.advanced_params.model_dump())
        
        self.db.add(stellar_params)
        self.db.add(advanced_params)
        self.db.flush()
        
        task = SimulationTask(
            name=task_data.name,
            status=TaskStatus.PENDING_VALIDATION,
            progress=0.0,
            current_step="等待参数校验",
            stellar_params_id=stellar_params.id,
            advanced_params_id=advanced_params.id,
        )
        
        self.db.add(task)
        self.db.commit()
        self.db.refresh(task)
        
        return task

    async def start_simulation(self, task_id: str) -> bool:
        if task_id in self.active_simulations:
            return False
        
        task = self.db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
        if not task:
            return False
        
        simulation_task = asyncio.create_task(self._run_simulation(task_id))
        self.active_simulations[task_id] = simulation_task
        
        return True

    async def _run_simulation(self, task_id: str):
        try:
            task = self.db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
            if not task:
                return
            
            new_status = state_machine.transition(task.status, "validate")
            if new_status:
                self._update_task_status(task, new_status, 10.0, "参数校验通过，开始构建恒星结构模型")
                await asyncio.sleep(0.5)
            
            structure = await self._run_model_building(task)
            
            new_status = state_machine.transition(task.status, "complete")
            if new_status:
                self._update_task_status(task, new_status, 30.0, "恒星结构模型构建完成，开始频率计算")
                await asyncio.sleep(0.3)
            
            modes = await self._run_frequency_calculation(task, structure)
            
            quality_result = self.quality_monitor.check_frequency_deviation(
                modes[0]["frequency"] if modes else 0,
                task.base_frequency or modes[0]["frequency"] if modes else 0,
                settings.frequency_deviation_threshold
            )
            
            if quality_result["exceeds_threshold"]:
                self._add_warning(task, quality_result["level"], 
                                "frequency_deviation",
                                f"频率偏差 {quality_result['deviation']*100:.4f}% 超过阈值",
                                quality_result["deviation"])
            
            g_mode_check = self.quality_monitor.detect_unexpected_g_modes(
                modes,
                {"mass": task.stellar_params.mass}
            )
            
            if g_mode_check["unexpected"]:
                self._add_warning(task, g_mode_check["level"],
                                "unexpected_g_modes",
                                g_mode_check["message"])
            
            new_status = state_machine.transition(task.status, "complete")
            if new_status:
                self._update_task_status(task, new_status, 50.0, "频率计算完成，开始模式识别")
                await asyncio.sleep(0.3)
            
            patterns = await self._run_pattern_recognition(task, modes, structure)
            
            new_status = state_machine.transition(task.status, "complete")
            if new_status:
                self._update_task_status(task, new_status, 70.0, "模式识别完成，开始结构反演")
                await asyncio.sleep(0.3)
            
            inverted_structure, invert_info = await self._run_structure_inversion(
                task, modes, structure
            )
            
            self._save_structure_data(task.id, inverted_structure)
            
            new_status = state_machine.transition(task.status, "complete")
            if new_status:
                self._update_task_status(task, new_status, 100.0, "模拟完成")
                task.convergence_iterations = invert_info.get("iterations", 0)
                self.db.commit()
            
            base_freq = self._compute_base_frequency(modes)
            task.base_frequency = base_freq
            self.db.commit()
            
            consistency = self.quality_monitor.check_base_frequency_consistency(
                task.id, task.stellar_params_id, base_freq
            )
            
            if consistency.get("warning"):
                self._add_warning(task, "critical",
                                "base_frequency_inconsistency",
                                f"基频一致性偏差 {consistency['deviation']*100:.4f}% 超过阈值")
            
        except Exception as e:
            task = self.db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
            if task:
                new_status = state_machine.transition(task.status, "fail")
                if new_status:
                    self._update_task_status(task, new_status, task.progress, f"模拟失败: {str(e)}")
                self._add_warning(task, "critical", "simulation_error", f"模拟异常: {str(e)}")
        finally:
            if task_id in self.active_simulations:
                del self.active_simulations[task_id]

    async def _run_model_building(self, task: SimulationTask) -> Dict[str, np.ndarray]:
        task.current_step = "构建一维恒星结构模型"
        self.db.commit()
        
        params = {
            "luminosity": task.stellar_params.luminosity,
            "effective_temp": task.stellar_params.effective_temp,
            "metallicity": task.stellar_params.metallicity,
            "rotation_rate": task.stellar_params.rotation_rate,
            "mass": task.stellar_params.mass,
            "radius": task.stellar_params.radius,
            "mixing_length": task.advanced_params.mixing_length,
            "convective_overshoot": task.advanced_params.convective_overshoot,
            "diffusion_coefficient": task.advanced_params.diffusion_coefficient,
            "initial_helium": task.advanced_params.initial_helium,
        }
        
        model = StellarStructureModel(params)
        structure = model.build_model()
        
        for i in range(5):
            await asyncio.sleep(0.2)
            task.progress = 10.0 + (i + 1) * 4.0
            task.current_step = f"模型迭代中... 步骤 {i+1}/5"
            self.db.commit()
        
        return structure

    async def _run_frequency_calculation(self, task: SimulationTask, 
                                          structure: Dict[str, np.ndarray]) -> List[Dict[str, Any]]:
        task.current_step = "求解脉动本征方程"
        self.db.commit()
        
        params = {
            "mass": task.stellar_params.mass,
            "radius": task.stellar_params.radius,
            "luminosity": task.stellar_params.luminosity,
        }
        
        solver = PulsationSolver(structure, params)
        modes = solver.solve_pulsations(l_max=3)
        
        self._save_modes(task.id, modes)
        
        for i in range(5):
            await asyncio.sleep(0.15)
            task.progress = 30.0 + (i + 1) * 4.0
            task.current_step = f"求解 l={i} 阶模式..."
            self.db.commit()
        
        return modes

    async def _run_pattern_recognition(self, task: SimulationTask,
                                        modes: List[Dict[str, Any]],
                                        structure: Dict[str, np.ndarray]) -> Dict[str, Any]:
        task.current_step = "识别脉动模式"
        self.db.commit()
        
        recognizer = PatternRecognizer(modes, structure)
        patterns = recognizer.recognize_patterns()
        
        for i in range(3):
            await asyncio.sleep(0.2)
            task.progress = 50.0 + (i + 1) * 6.0
            task.current_step = f"模式分析阶段 {i+1}/3"
            self.db.commit()
        
        return patterns

    async def _run_structure_inversion(self, task: SimulationTask,
                                        modes: List[Dict[str, Any]],
                                        structure: Dict[str, np.ndarray]):
        task.current_step = "进行结构反演"
        self.db.commit()
        
        observed = {
            "luminosity": task.stellar_params.luminosity,
            "effective_temp": task.stellar_params.effective_temp,
        }
        
        inverter = StructureInverter(modes, structure, observed)
        inverted_structure, info = inverter.invert_structure()
        
        for i in range(min(5, info.get("iterations", 5))):
            await asyncio.sleep(0.15)
            task.progress = 70.0 + (i + 1) * 6.0
            task.current_step = f"反演迭代 {i+1}"
            self.db.commit()
        
        return inverted_structure, info

    def _save_modes(self, task_id: str, modes: List[Dict[str, Any]]):
        existing = self.db.query(PulsationMode).filter(PulsationMode.task_id == task_id).all()
        for m in existing:
            self.db.delete(m)
        
        for mode_data in modes:
            mode = PulsationMode(
                task_id=task_id,
                frequency=mode_data["frequency"],
                l_value=mode_data["l_value"],
                n_value=mode_data["n_value"],
                amplitude=mode_data.get("amplitude"),
                lifetime=mode_data.get("lifetime"),
                mode_type=mode_data.get("mode_type"),
                inertia=mode_data.get("inertia"),
            )
            self.db.add(mode)
        
        self.db.commit()

    def _save_structure_data(self, task_id: str, structure: Dict[str, np.ndarray]):
        hdf5_path = settings.hdf5_dir / f"{task_id}.h5"
        
        with h5py.File(hdf5_path, "w") as f:
            for key, value in structure.items():
                if isinstance(value, np.ndarray):
                    f.create_dataset(key, data=value)
        
        existing = self.db.query(StellarStructure).filter(
            StellarStructure.task_id == task_id
        ).first()
        
        if existing:
            existing.hdf5_path = str(hdf5_path)
            existing.grid_points = len(structure.get("radius", []))
            if "rotation_rate" in structure and len(structure["rotation_rate"]) > 0:
                existing.core_rotation_rate = float(structure["rotation_rate"][0])
                existing.envelope_rotation_rate = float(structure["rotation_rate"][-1])
        else:
            struct = StellarStructure(
                task_id=task_id,
                hdf5_path=str(hdf5_path),
                grid_points=len(structure.get("radius", [])),
            )
            self.db.add(struct)
        
        self.db.commit()

    def get_structure_data(self, task_id: str) -> Optional[Dict[str, list]]:
        struct_meta = self.db.query(StellarStructure).filter(
            StellarStructure.task_id == task_id
        ).first()
        
        if not struct_meta:
            return None
        
        hdf5_path = Path(struct_meta.hdf5_path)
        if not hdf5_path.exists():
            return None
        
        result = {}
        with h5py.File(hdf5_path, "r") as f:
            for key in f.keys():
                result[key] = f[key][:].tolist()
        
        return result

    def _update_task_status(self, task: SimulationTask, status: str, 
                            progress: float, step: str):
        task.status = status
        task.progress = progress
        task.current_step = step
        task.updated_at = datetime.utcnow()
        self.db.commit()

    def _add_warning(self, task: SimulationTask, level: str, 
                     warning_type: str, message: str,
                     frequency_deviation: float = None):
        warning = Warning(
            task_id=task.id,
            level=level,
            type=warning_type,
            message=message,
            frequency_deviation=frequency_deviation,
        )
        self.db.add(warning)
        self.db.commit()

    def _compute_base_frequency(self, modes: List[Dict[str, Any]]) -> float:
        p_modes = [m for m in modes if m.get("mode_type") == "p" and m.get("l_value") == 0]
        if not p_modes:
            p_modes = [m for m in modes if m.get("mode_type") == "p"]
        
        if not p_modes:
            return 0.0
        
        freqs = [m["frequency"] for m in p_modes]
        return float(np.median(freqs))

    def _classify_star_type(self, mass: float, luminosity: float, 
                             effective_temp: float) -> str:
        if mass > 8:
            return "O-type"
        elif mass > 2.1:
            return "B-type"
        elif mass > 1.4:
            return "A-type"
        elif mass > 1.04:
            return "F-type"
        elif mass > 0.8:
            return "G-type"
        elif mass > 0.45:
            return "K-type"
        else:
            return "M-type"

    def _estimate_evolution_stage(self, mass: float, luminosity: float,
                                   effective_temp: float) -> str:
        if luminosity > 100:
            return "red_giant_branch"
        elif luminosity > 10 and effective_temp < 5000:
            return "subgiant"
        else:
            return "main_sequence"

    def restart_task(self, task_id: str, adjust_params: dict = None, 
                     reason: str = None) -> Optional[SimulationTask]:
        task = self.db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
        if not task:
            return None
        
        if adjust_params:
            for param_name, new_value in adjust_params.items():
                old_value = getattr(task.advanced_params, param_name, None)
                if old_value is not None:
                    setattr(task.advanced_params, param_name, new_value)
                    
                    log = AdjustmentLog(
                        task_id=task_id,
                        parameter_name=param_name,
                        old_value=old_value,
                        new_value=new_value,
                        reason=reason or "参数调整",
                    )
                    self.db.add(log)
        
        task.restart_count += 1
        task.status = TaskStatus.MODEL_BUILDING
        task.progress = 10.0
        task.current_step = "重新开始模拟..."
        
        self.db.commit()
        
        asyncio.create_task(self._run_simulation(task_id))
        
        return task

    def get_power_spectrum(self, task_id: str) -> Optional[Dict[str, list]]:
        modes = self.db.query(PulsationMode).filter(
            PulsationMode.task_id == task_id
        ).all()
        
        if not modes:
            return None
        
        mode_list = []
        for m in modes:
            mode_list.append({
                "frequency": m.frequency,
                "amplitude": m.amplitude or 1.0,
                "lifetime": m.lifetime or 100.0,
                "l_value": m.l_value,
                "n_value": m.n_value,
                "mode_type": m.mode_type,
            })
        
        if not mode_list:
            return None
        
        task = self.db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
        
        structure = {}
        params = {
            "mass": task.stellar_params.mass if task else 1.0,
            "radius": task.stellar_params.radius if task else 1.0,
            "luminosity": task.stellar_params.luminosity if task else 1.0,
        }
        solver = PulsationSolver(structure, params)
        spectrum = solver.compute_power_spectrum(mode_list)
        
        return {
            "frequencies": spectrum["frequencies"].tolist(),
            "power": spectrum["power"].tolist(),
        }

    def get_echelle_data(self, task_id: str) -> Optional[Dict[str, Any]]:
        modes = self.db.query(PulsationMode).filter(
            PulsationMode.task_id == task_id
        ).all()
        
        if not modes:
            return None
        
        mode_list = []
        for m in modes:
            mode_list.append({
                "frequency": m.frequency,
                "l_value": m.l_value,
                "n_value": m.n_value,
                "mode_type": m.mode_type,
            })
        
        task = self.db.query(SimulationTask).filter(SimulationTask.id == task_id).first()
        structure = {}
        params = {
            "mass": task.stellar_params.mass if task else 1.0,
            "radius": task.stellar_params.radius if task else 1.0,
            "luminosity": task.stellar_params.luminosity if task else 1.0,
        }
        solver = PulsationSolver(structure, params)
        echelle = solver.compute_echelle_diagram(mode_list)
        
        return echelle
