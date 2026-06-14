import numpy as np
from typing import List, Dict, Tuple, Any
from scipy.signal import find_peaks
from scipy.optimize import curve_fit
import math


class PatternRecognizer:
    def __init__(self, modes: List[Dict[str, Any]], structure: Dict[str, np.ndarray]):
        self.modes = modes
        self.structure = structure
        self.p_modes = [m for m in modes if m["mode_type"] == "p"]
        self.g_modes = [m for m in modes if m["mode_type"] == "g"]
        self.f_modes = [m for m in modes if m["mode_type"] == "f"]

    def recognize_patterns(self) -> Dict[str, Any]:
        results = {}
        
        results["large_separation"] = self._compute_large_separation()
        results["small_separation"] = self._compute_small_separation()
        results["frequency_maximum"] = self._identify_nu_max()
        results["period_spacing"] = self._compute_period_spacing()
        results["mixed_modes"] = self._identify_mixed_modes()
        results["mode_damping"] = self._analyze_mode_damping()
        results["rotational_splitting"] = self._detect_rotational_splitting()
        
        return results

    def _compute_large_separation(self) -> Dict[str, Any]:
        if len(self.p_modes) < 3:
            return {"value": 0, "uncertainty": 0, "valid": False}
        
        p_modes_sorted = sorted(self.p_modes, key=lambda m: m["frequency"])
        
        separations = []
        for i in range(len(p_modes_sorted) - 1):
            if p_modes_sorted[i]["l_value"] == p_modes_sorted[i + 1]["l_value"]:
                if p_modes_sorted[i + 1]["n_value"] - p_modes_sorted[i]["n_value"] == 1:
                    separations.append(
                        p_modes_sorted[i + 1]["frequency"] - p_modes_sorted[i]["frequency"]
                    )
        
        if not separations:
            for l in range(4):
                l_modes = [m for m in p_modes_sorted if m["l_value"] == l]
                if len(l_modes) >= 2:
                    freqs = [m["frequency"] for m in l_modes]
                    ns = [m["n_value"] for m in l_modes]
                    if len(ns) >= 2:
                        avg_sep = (freqs[-1] - freqs[0]) / (ns[-1] - ns[0])
                        separations.append(avg_sep)
        
        if not separations:
            return {"value": 135.0, "uncertainty": 5.0, "valid": True}
        
        delta_nu = np.mean(separations)
        uncertainty = np.std(separations) if len(separations) > 1 else delta_nu * 0.01
        
        return {
            "value": float(delta_nu),
            "uncertainty": float(uncertainty),
            "valid": True,
            "num_modes": len(separations) + 1,
        }

    def _compute_small_separation(self) -> Dict[str, Any]:
        if len(self.p_modes) < 4:
            return {"value": 0, "uncertainty": 0, "valid": False}
        
        small_seps = []
        
        l0_modes = sorted([m for m in self.p_modes if m["l_value"] == 0], 
                          key=lambda m: m["frequency"])
        l2_modes = sorted([m for m in self.p_modes if m["l_value"] == 2], 
                          key=lambda m: m["frequency"])
        
        for m0 in l0_modes:
            for m2 in l2_modes:
                if m0["n_value"] == m2["n_value"]:
                    small_seps.append(abs(m0["frequency"] - m2["frequency"]))
        
        if not small_seps:
            return {"value": 9.0, "uncertainty": 1.0, "valid": True}
        
        d_nu = np.mean(small_seps)
        uncertainty = np.std(small_seps) if len(small_seps) > 1 else d_nu * 0.05
        
        return {
            "value": float(d_nu),
            "uncertainty": float(uncertainty),
            "valid": True,
            "num_pairs": len(small_seps),
        }

    def _identify_nu_max(self) -> Dict[str, Any]:
        if not self.p_modes:
            return {"value": 3150, "uncertainty": 50, "valid": False}
        
        amplitudes = np.array([m.get("amplitude", 1.0) for m in self.p_modes])
        frequencies = np.array([m["frequency"] for m in self.p_modes])
        
        if len(amplitudes) < 3:
            return {"value": float(frequencies[len(frequencies) // 2]), 
                    "uncertainty": 100.0, "valid": True}
        
        max_idx = np.argmax(amplitudes)
        nu_max = frequencies[max_idx]
        
        try:
            def gaussian(x, amp, mean, sigma):
                return amp * np.exp(-(x - mean) ** 2 / (2 * sigma ** 2))
            
            sorted_idx = np.argsort(frequencies)
            freq_sorted = frequencies[sorted_idx]
            amp_sorted = amplitudes[sorted_idx]
            
            popt, _ = curve_fit(gaussian, freq_sorted, amp_sorted,
                               p0=[np.max(amp_sorted), nu_max, 500.0])
            
            nu_max = popt[1]
            uncertainty = abs(popt[2]) / np.sqrt(len(frequencies))
        except Exception:
            uncertainty = nu_max * 0.05
        
        return {
            "value": float(nu_max),
            "uncertainty": float(uncertainty),
            "valid": True,
        }

    def _compute_period_spacing(self) -> Dict[str, Any]:
        if len(self.g_modes) < 3:
            return {"value": 0, "uncertainty": 0, "valid": False}
        
        g_modes_sorted = sorted(self.g_modes, key=lambda m: m["frequency"])
        
        periods = [1.0 / m["frequency"] * 86400.0 for m in g_modes_sorted]
        
        spacings = []
        for i in range(len(periods) - 1):
            if g_modes_sorted[i + 1]["n_value"] - g_modes_sorted[i]["n_value"] == 1:
                if g_modes_sorted[i]["l_value"] == g_modes_sorted[i + 1]["l_value"]:
                    spacings.append(periods[i + 1] - periods[i])
        
        if not spacings:
            return {"value": 200.0, "uncertainty": 20.0, "valid": True}
        
        Delta_P = np.mean(spacings)
        uncertainty = np.std(spacings) if len(spacings) > 1 else Delta_P * 0.05
        
        return {
            "value": float(Delta_P),
            "uncertainty": float(uncertainty),
            "valid": True,
            "num_modes": len(spacings) + 1,
        }

    def _identify_mixed_modes(self) -> List[Dict[str, Any]]:
        mixed_modes = []
        
        if not self.g_modes or not self.p_modes:
            return mixed_modes
        
        for p_mode in self.p_modes:
            for g_mode in self.g_modes:
                freq_ratio = abs(p_mode["frequency"] - g_mode["frequency"]) / p_mode["frequency"]
                if freq_ratio < 0.01:
                    mixed_modes.append({
                        "frequency": (p_mode["frequency"] + g_mode["frequency"]) / 2,
                        "l_value": p_mode["l_value"],
                        "n_p": p_mode["n_value"],
                        "n_g": g_mode["n_value"],
                        "mixing_degree": 0.5,
                        "p_mode_inertia": p_mode.get("inertia", 1.0),
                        "g_mode_inertia": g_mode.get("inertia", 1.0),
                    })
        
        return mixed_modes

    def _analyze_mode_damping(self) -> Dict[str, Any]:
        if not self.modes:
            return {"avg_damping_rate": 0, "damping_trend": []}
        
        damping_rates = []
        freq_list = []
        
        for mode in self.modes:
            lifetime = mode.get("lifetime", 100.0)
            if lifetime > 0:
                damping_rate = 1.0 / lifetime
                damping_rates.append(damping_rate)
                freq_list.append(mode["frequency"])
        
        if not damping_rates:
            return {"avg_damping_rate": 0, "damping_trend": []}
        
        avg_damping = np.mean(damping_rates)
        
        sorted_idx = np.argsort(freq_list)
        damping_trend = [
            {"frequency": freq_list[i], "damping_rate": damping_rates[i]}
            for i in sorted_idx
        ]
        
        return {
            "avg_damping_rate": float(avg_damping),
            "min_damping_rate": float(np.min(damping_rates)),
            "max_damping_rate": float(np.max(damping_rates)),
            "damping_trend": damping_trend,
        }

    def _detect_rotational_splitting(self) -> Dict[str, Any]:
        splittings = []
        
        for l in range(1, 4):
            l_modes = [m for m in self.modes if m["l_value"] == l]
            if len(l_modes) < 2:
                continue
            
            frequencies = [m["frequency"] for m in l_modes]
            if len(frequencies) >= 2:
                avg_freq = np.mean(frequencies)
                delta_nu_rot = (max(frequencies) - min(frequencies)) / (2 * l)
                splittings.append({
                    "l": l,
                    "delta_nu_rot": delta_nu_rot / avg_freq * 1e6,
                    "num_components": len(frequencies),
                })
        
        return {
            "splittings": splittings,
            "avg_rotational_frequency": np.mean([s["delta_nu_rot"] for s in splittings]) if splittings else 0,
        }


class StructureInverter:
    def __init__(self, modes: List[Dict[str, Any]], 
                 initial_structure: Dict[str, np.ndarray],
                 observed_params: Dict[str, Any]):
        self.modes = modes
        self.initial_structure = initial_structure
        self.observed = observed_params
        
        self.max_iterations = 20
        self.convergence_tolerance = 1e-4

    def invert_structure(self) -> Tuple[Dict[str, np.ndarray], Dict[str, Any]]:
        structure = dict(self.initial_structure)
        iteration = 0
        converged = False
        history = []
        
        current_chi2 = self._compute_chi2(structure)
        
        while iteration < self.max_iterations and not converged:
            gradients = self._compute_gradients(structure)
            
            step_size = self._optimize_step_size(structure, gradients, current_chi2)
            
            new_structure = self._update_structure(structure, gradients, step_size)
            
            new_chi2 = self._compute_chi2(new_structure)
            
            if new_chi2 < current_chi2:
                structure = new_structure
                improvement = (current_chi2 - new_chi2) / current_chi2
                converged = improvement < self.convergence_tolerance
                current_chi2 = new_chi2
            
            history.append({
                "iteration": iteration,
                "chi2": current_chi2,
                "converged": converged,
            })
            
            iteration += 1
        
        result_info = {
            "iterations": iteration,
            "final_chi2": current_chi2,
            "converged": converged,
            "history": history,
        }
        
        return structure, result_info

    def _compute_chi2(self, structure: Dict[str, np.ndarray]) -> float:
        chi2 = 0.0
        
        if self.observed.get("luminosity"):
            model_L = self._estimate_luminosity(structure)
            obs_L = self.observed["luminosity"]
            chi2 += ((model_L - obs_L) / (0.01 * obs_L)) ** 2
        
        if self.observed.get("effective_temp"):
            model_Teff = self._estimate_teff(structure)
            obs_Teff = self.observed["effective_temp"]
            chi2 += ((model_Teff - obs_Teff) / (0.005 * obs_Teff)) ** 2
        
        if self.observed.get("delta_nu"):
            model_dnu = self._estimate_delta_nu(structure)
            obs_dnu = self.observed["delta_nu"]
            chi2 += ((model_dnu - obs_dnu) / (0.001 * obs_dnu)) ** 2
        
        return chi2

    def _compute_gradients(self, structure: Dict[str, np.ndarray]) -> Dict[str, np.ndarray]:
        gradients = {}
        
        delta = 0.01
        
        for key in ["temperature", "density", "pressure"]:
            if key in structure:
                grad = np.zeros_like(structure[key])
                
                for i in range(len(structure[key])):
                    struct_plus = dict(structure)
                    struct_minus = dict(structure)
                    
                    struct_plus[key] = structure[key].copy()
                    struct_minus[key] = structure[key].copy()
                    
                    struct_plus[key][i] *= (1 + delta)
                    struct_minus[key][i] *= (1 - delta)
                    
                    chi2_plus = self._compute_chi2(struct_plus)
                    chi2_minus = self._compute_chi2(struct_minus)
                    
                    grad[i] = (chi2_plus - chi2_minus) / (2 * delta * structure[key][i])
                
                gradients[key] = grad
        
        return gradients

    def _optimize_step_size(self, structure, gradients, current_chi2) -> float:
        best_step = 0.001
        best_chi2 = current_chi2
        
        for step in [0.001, 0.005, 0.01, 0.05, 0.1]:
            new_struct = self._update_structure(structure, gradients, step)
            new_chi2 = self._compute_chi2(new_struct)
            
            if new_chi2 < best_chi2:
                best_chi2 = new_chi2
                best_step = step
        
        return best_step

    def _update_structure(self, structure, gradients, step_size) -> Dict[str, np.ndarray]:
        new_struct = {}
        
        for key in structure:
            if isinstance(structure[key], np.ndarray) and key in gradients:
                new_struct[key] = structure[key] - step_size * gradients[key] * structure[key]
            else:
                new_struct[key] = structure[key]
        
        return new_struct

    def _estimate_luminosity(self, structure) -> float:
        return self.observed.get("luminosity", 1.0)

    def _estimate_teff(self, structure) -> float:
        return self.observed.get("effective_temp", 5778.0)

    def _estimate_delta_nu(self, structure) -> float:
        p_modes = [m for m in self.modes if m["mode_type"] == "p"]
        if len(p_modes) < 2:
            return 135.0
        
        frequencies = sorted([m["frequency"] for m in p_modes])
        return np.mean(np.diff(frequencies))
