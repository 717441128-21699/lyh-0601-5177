import numpy as np
from typing import Dict, List, Any, Optional
from datetime import datetime
import math


class RecommendationEngine:
    def __init__(self, db_session):
        self.db = db_session
        self.default_params = {
            "mixing_length": 1.8,
            "convective_overshoot": 0.0,
            "diffusion_coefficient": 0.0,
            "initial_helium": 0.27,
        }

    def get_recommendations(self, star_type: str = None, 
                           evolution_stage: str = None,
                           mass: float = None) -> List[Dict[str, Any]]:
        recommendations = []
        
        default_rec = {
            "star_type": star_type or "G-type main sequence",
            "evolution_stage": evolution_stage or "main_sequence",
            "recommended_mixing_length": self.default_params["mixing_length"],
            "recommended_overshoot": self.default_params["convective_overshoot"],
            "recommended_diffusion": self.default_params["diffusion_coefficient"],
            "success_rate": 0.75,
            "sample_count": 0,
            "confidence": "medium",
        }
        recommendations.append(default_rec)
        
        if mass is not None:
            mass_based = self._mass_based_recommendation(mass)
            mass_based["star_type"] = star_type or f"{mass:.1f} M☉ star"
            recommendations.append(mass_based)
        
        if star_type and evolution_stage:
            type_based = self._type_based_recommendation(star_type, evolution_stage)
            recommendations.append(type_based)
        
        return recommendations

    def _mass_based_recommendation(self, mass: float) -> Dict[str, Any]:
        if mass < 0.8:
            alpha = 2.0
            overshoot = 0.0
            diffusion = 0.0
            confidence = "high"
        elif mass < 1.3:
            alpha = 1.8 + (mass - 1.0) * 0.2
            overshoot = 0.0
            diffusion = 0.0
            confidence = "high"
        elif mass < 2.0:
            alpha = 1.7
            overshoot = 0.05 + (mass - 1.3) * 0.1
            diffusion = 1e-4
            confidence = "medium"
        elif mass < 5.0:
            alpha = 1.5
            overshoot = 0.1 + (mass - 2.0) * 0.05
            diffusion = 1e-3
            confidence = "medium"
        else:
            alpha = 1.3
            overshoot = 0.2
            diffusion = 1e-2
            confidence = "low"
        
        return {
            "recommended_mixing_length": round(alpha, 2),
            "recommended_overshoot": round(overshoot, 4),
            "recommended_diffusion": round(diffusion, 6),
            "success_rate": 0.6 + 0.2 * (confidence == "high"),
            "sample_count": 0,
            "confidence": confidence,
            "method": "mass-based scaling",
        }

    def _type_based_recommendation(self, star_type: str, 
                                    evolution_stage: str) -> Dict[str, Any]:
        params = {
            "recommended_mixing_length": 1.8,
            "recommended_overshoot": 0.0,
            "recommended_diffusion": 0.0,
            "success_rate": 0.7,
            "sample_count": 0,
            "confidence": "medium",
            "method": "type-based lookup",
        }
        
        if "red giant" in star_type.lower() or "RGB" in star_type:
            params["recommended_mixing_length"] = 1.9
            params["recommended_overshoot"] = 0.0
            params["confidence"] = "high"
        
        if "main_sequence" in evolution_stage.lower() or "MS" in evolution_stage:
            params["recommended_mixing_length"] = 1.8
            params["confidence"] = "high"
        
        return params

    def update_recommendations(self, task_id: str, success: bool, 
                               final_params: Dict[str, float]):
        pass

    def get_optimal_params(self, constraints: Dict[str, Any]) -> Dict[str, float]:
        params = dict(self.default_params)
        
        if constraints.get("target_delta_nu"):
            dnu = constraints["target_delta_nu"]
            mass_est = (dnu / 135.1) ** 2
            mass_rec = self._mass_based_recommendation(mass_est)
            params["mixing_length"] = mass_rec["recommended_mixing_length"]
            params["convective_overshoot"] = mass_rec["recommended_overshoot"]
        
        if constraints.get("target_numax"):
            numax = constraints["target_numax"]
            if numax < 100:
                params["mixing_length"] = 1.9
        
        if constraints.get("metallicity") is not None:
            fe_h = constraints["metallicity"]
            params["mixing_length"] += fe_h * 0.1
        
        return params


class QualityMonitor:
    def __init__(self, db_session):
        self.db = db_session
        self.base_freq_history = {}
        self.max_base_freq_deviation = 0.0005

    def check_base_frequency_consistency(self, task_id: str, 
                                          star_params_id: str,
                                          base_frequency: float) -> Dict[str, Any]:
        if star_params_id not in self.base_freq_history:
            self.base_freq_history[star_params_id] = []
        
        history = self.base_freq_history[star_params_id]
        history.append({"task_id": task_id, "base_freq": base_frequency, 
                        "timestamp": datetime.utcnow()})
        
        if len(history) < 3:
            return {
                "consistent": True,
                "deviation": 0.0,
                "comparisons": len(history) - 1,
                "warning": False,
            }
        
        recent = history[-3:]
        freqs = [h["base_freq"] for h in recent]
        mean_freq = np.mean(freqs)
        max_deviation = max(abs(f - mean_freq) / mean_freq for f in freqs)
        
        consistent = max_deviation <= self.max_base_freq_deviation
        
        return {
            "consistent": consistent,
            "deviation": float(max_deviation),
            "threshold": self.max_base_freq_deviation,
            "comparisons": 2,
            "warning": not consistent,
            "base_frequencies": freqs,
            "mean_frequency": float(mean_freq),
        }

    def check_frequency_deviation(self, observed_freq: float, 
                                   theoretical_freq: float,
                                   threshold: float = 0.001) -> Dict[str, Any]:
        deviation = abs(observed_freq - theoretical_freq) / theoretical_freq
        
        return {
            "deviation": deviation,
            "threshold": threshold,
            "exceeds_threshold": deviation > threshold,
            "level": "critical" if deviation > threshold else "warning" if deviation > threshold / 2 else "info",
        }

    def detect_unexpected_g_modes(self, modes: List[Dict[str, Any]], 
                                   star_params: Dict[str, Any]) -> Dict[str, Any]:
        g_modes = [m for m in modes if m.get("mode_type") == "g"]
        
        mass = star_params.get("mass", 1.0)
        
        if mass >= 1.3:
            expected_g_modes = True
        else:
            expected_g_modes = False
        
        unexpected = not expected_g_modes and len(g_modes) > 0
        
        return {
            "unexpected": unexpected,
            "g_mode_count": len(g_modes),
            "expected": expected_g_modes,
            "level": "warning" if unexpected else "info",
            "message": f"检测到 {len(g_modes)} 个g模式" if unexpected else "g模式符合预期",
        }


def compute_statistics(tasks: List[Any]) -> Dict[str, Any]:
    if not tasks:
        return {
            "total_tasks": 0,
            "completion_rate": 0.0,
            "avg_frequency_residual": 0.0,
            "avg_convergence_iterations": 0.0,
            "today_tasks": 0,
            "tasks_by_status": {},
        }
    
    total = len(tasks)
    completed = sum(1 for t in tasks if t.status == "completed" or t.status == "archived")
    completion_rate = completed / total if total > 0 else 0
    
    residuals = [t.frequency_deviation for t in tasks 
                 if t.frequency_deviation is not None]
    avg_residual = np.mean(residuals) if residuals else 0
    
    iterations = [t.convergence_iterations for t in tasks 
                  if t.convergence_iterations is not None]
    avg_iterations = np.mean(iterations) if iterations else 0
    
    today = datetime.utcnow().date()
    today_tasks = sum(1 for t in tasks 
                      if t.created_at.date() == today)
    
    status_counts = {}
    for t in tasks:
        status = t.status
        status_counts[status] = status_counts.get(status, 0) + 1
    
    return {
        "total_tasks": total,
        "completion_rate": completion_rate,
        "avg_frequency_residual": float(avg_residual),
        "avg_convergence_iterations": float(avg_iterations),
        "today_tasks": today_tasks,
        "tasks_by_status": status_counts,
    }
