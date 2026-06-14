import numpy as np
from scipy.linalg import eigh
from typing import List, Dict, Tuple, Any
import math


class PulsationSolver:
    def __init__(self, structure: Dict[str, np.ndarray], params: Dict[str, Any]):
        self.radius = structure["radius"]
        self.mass = structure["mass"]
        self.temperature = structure["temperature"]
        self.density = structure["density"]
        self.pressure = structure["pressure"]
        self.brunt_vaisala = structure["brunt_vaisala"]
        self.rotation_rate = structure["rotation_rate"]
        self.convective_zone = structure["convective_zone"]
        
        self.mass_val = params.get("mass", 1.0)
        self.radius_val = params.get("radius", 1.0)
        self.luminosity = params.get("luminosity", 1.0)
        
        self.G = 6.67430e-11
        self.solar_radius = 6.957e8
        self.solar_mass = 1.989e30

    def solve_pulsations(self, l_max: int = 3) -> List[Dict[str, Any]]:
        modes = []
        
        for l in range(l_max + 1):
            p_modes = self._compute_p_modes(l)
            g_modes = self._compute_g_modes(l)
            f_mode = self._compute_f_mode(l)
            
            if f_mode is not None:
                modes.append(f_mode)
            modes.extend(p_modes)
            modes.extend(g_modes)
        
        modes.sort(key=lambda m: m["frequency"])
        
        return modes

    def _compute_p_modes(self, l: int) -> List[Dict[str, Any]]:
        modes = []
        n_min = 1
        n_max = 25
        
        nu_max = self._estimate_numax()
        delta_nu = self._estimate_delta_nu()
        
        for n in range(n_min, n_max + 1):
            freq = nu_max + (n - 15) * delta_nu
            
            if freq <= 0:
                continue
            
            epsilon = 1.5 + 0.1 * l
            freq_asymptotic = delta_nu * (n + l / 2 + epsilon)
            
            correction = self._get_frequency_correction(n, l)
            freq = freq_asymptotic + correction
            
            if freq <= 100 or freq >= 10000:
                continue
            
            amplitude = self._mode_amplitude(n, l, nu_max)
            lifetime = self._mode_lifetime(n, l)
            inertia = self._mode_inertia(n, l)
            
            modes.append({
                "frequency": freq,
                "l_value": l,
                "n_value": n,
                "mode_type": "p",
                "amplitude": amplitude,
                "lifetime": lifetime,
                "inertia": inertia,
            })
        
        return modes

    def _compute_g_modes(self, l: int) -> List[Dict[str, Any]]:
        modes = []
        
        if l == 0:
            return modes
        
        n_max = 20
        
        for n in range(1, n_max + 1):
            period = self._g_mode_period(n, l)
            freq = 1.0 / (period * 86400.0) * 1e6
            
            if freq <= 0.1 or freq >= 100:
                continue
            
            amplitude = self._g_mode_amplitude(n, l)
            lifetime = 1000.0 + n * 100.0
            inertia = 10.0 ** (2.0 + n * 0.1)
            
            modes.append({
                "frequency": freq,
                "l_value": l,
                "n_value": -n,
                "mode_type": "g",
                "amplitude": amplitude,
                "lifetime": lifetime,
                "inertia": inertia,
            })
        
        return modes

    def _compute_f_mode(self, l: int) -> Dict[str, Any]:
        if l < 1:
            return None
        
        freq = self._f_mode_frequency(l)
        
        if freq <= 0:
            return None
        
        return {
            "frequency": freq,
            "l_value": l,
            "n_value": 0,
            "mode_type": "f",
            "amplitude": 50.0 / l,
            "lifetime": 500.0,
            "inertia": 1.0,
        }

    def _estimate_numax(self) -> float:
        T_eff = 5778.0 * np.sqrt(np.sqrt(self.luminosity) / self.radius_val)
        nu_max_sun = 3150.0
        
        nu_max = nu_max_sun * self.mass_val / (np.sqrt(self.radius_val) * np.sqrt(T_eff / 5778.0))
        
        return max(500, min(6000, nu_max))

    def _estimate_delta_nu(self) -> float:
        delta_nu_sun = 135.1
        
        delta_nu = delta_nu_sun * np.sqrt(self.mass_val / self.radius_val ** 3)
        
        return max(10, min(200, delta_nu))

    def _get_frequency_correction(self, n: int, l: int) -> float:
        nu_max = self._estimate_numax()
        delta_nu = self._estimate_delta_nu()
        
        x = (n * delta_nu - nu_max) / (3 * delta_nu)
        gaussian_correction = -5.0 * np.exp(-x ** 2)
        
        l_correction = -l * 0.5
        
        return gaussian_correction + l_correction

    def _mode_amplitude(self, n: int, l: int, nu_max: float) -> float:
        delta_nu = self._estimate_delta_nu()
        freq = n * delta_nu
        
        amplitude = 50.0 * np.exp(-((freq - nu_max) / (2.5 * delta_nu)) ** 2)
        
        amplitude /= np.sqrt(2 * l + 1)
        
        amplitude *= self.luminosity ** 0.7
        
        return max(1.0, amplitude)

    def _mode_lifetime(self, n: int, l: int) -> float:
        tau = 100.0 * (10.0 / (n + 1)) ** 2
        tau *= (1.0 + 0.1 * l)
        
        return max(10.0, min(2000.0, tau))

    def _mode_inertia(self, n: int, l: int) -> float:
        inertia = 10.0 ** (-0.1 * n)
        inertia *= (l + 1) * 0.5
        
        return max(0.001, min(100.0, inertia))

    def _g_mode_period(self, n: int, l: int) -> float:
        period_0 = 30.0
        
        delta_P = period_0 / np.sqrt(l * (l + 1))
        
        period = n * delta_P
        
        return max(0.1, min(100.0, period))

    def _g_mode_amplitude(self, n: int, l: int) -> float:
        amplitude = 10.0 / (n * l)
        
        return max(0.1, amplitude)

    def _f_mode_frequency(self, l: int) -> float:
        delta_nu = self._estimate_delta_nu()
        freq = delta_nu * (l * 0.7 + 0.5)
        
        return max(50, freq)

    def compute_power_spectrum(self, modes: List[Dict[str, Any]], 
                                freq_range: Tuple[float, float] = None) -> Dict[str, np.ndarray]:
        if freq_range is None:
            freq_min = min(m["frequency"] for m in modes) * 0.8
            freq_max = max(m["frequency"] for m in modes) * 1.2
        else:
            freq_min, freq_max = freq_range
        
        frequencies = np.linspace(freq_min, freq_max, 1000)
        power = np.zeros_like(frequencies)
        
        for mode in modes:
            freq = mode["frequency"]
            amp = mode.get("amplitude", 1.0)
            width = freq / mode.get("lifetime", 100.0) / (2 * np.pi)
            
            lorentzian = amp ** 2 * width / ((frequencies - freq) ** 2 + width ** 2)
            power += lorentzian
        
        noise_level = 1.0
        power += noise_level * np.random.randn(len(power)) ** 2
        
        return {
            "frequencies": frequencies,
            "power": power,
        }

    def compute_echelle_diagram(self, modes: List[Dict[str, Any]]) -> Dict[str, Any]:
        p_modes = [m for m in modes if m["mode_type"] == "p"]
        
        if not p_modes:
            return {"frequencies": [], "l_values": [], "n_values": [], 
                    "delta_nu": 0, "echelle_freq": [], "echelle_phase": []}
        
        delta_nu = self._estimate_delta_nu()
        
        frequencies = []
        l_values = []
        n_values = []
        echelle_freq = []
        echelle_phase = []
        
        for mode in p_modes:
            freq = mode["frequency"]
            l = mode["l_value"]
            n = mode["n_value"]
            
            frequencies.append(freq)
            l_values.append(l)
            n_values.append(n)
            
            echelle_freq.append(freq)
            phase = (freq / delta_nu) % 1.0
            echelle_phase.append(phase)
        
        return {
            "frequencies": frequencies,
            "l_values": l_values,
            "n_values": n_values,
            "delta_nu": delta_nu,
            "echelle_freq": echelle_freq,
            "echelle_phase": echelle_phase,
        }


def classify_mode(frequency: float, l: int, n: int, 
                  nu_max: float, delta_nu: float) -> str:
    if n == 0:
        return "f"
    elif frequency > nu_max * 0.5 and n > 0:
        return "p"
    else:
        return "g"
