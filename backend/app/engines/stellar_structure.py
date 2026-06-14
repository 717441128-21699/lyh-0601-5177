import numpy as np
from scipy.integrate import odeint
from scipy.interpolate import interp1d
from typing import Tuple, Dict, Any
import math


class StellarStructureModel:
    def __init__(self, params: Dict[str, Any]):
        self.luminosity = params.get("luminosity", 1.0)
        self.effective_temp = params.get("effective_temp", 5778.0)
        self.metallicity = params.get("metallicity", 0.0)
        self.rotation_rate = params.get("rotation_rate", 2.0)
        self.mass = params.get("mass", 1.0)
        self.radius = params.get("radius", 1.0)
        self.mixing_length = params.get("mixing_length", 1.8)
        self.convective_overshoot = params.get("convective_overshoot", 0.0)
        self.diffusion_coefficient = params.get("diffusion_coefficient", 0.0)
        self.initial_helium = params.get("initial_helium", 0.27)
        
        self.grid_points = 200
        self.solar_radius = 6.957e8
        self.solar_mass = 1.989e30
        self.solar_luminosity = 3.828e26

    def build_model(self) -> Dict[str, np.ndarray]:
        r = np.linspace(0.001, 1.0, self.grid_points)
        
        mass = self._mass_profile(r)
        temperature = self._temperature_profile(r)
        density = self._density_profile(r, mass, temperature)
        pressure = self._pressure_profile(density, temperature)
        brunt_vaisala = self._brunt_vaisala_frequency(r, density, temperature)
        rotation = self._rotation_profile(r)
        convective_zone = self._identify_convective_zone(r, density, temperature, pressure)
        
        return {
            "radius": r,
            "mass": mass,
            "temperature": temperature,
            "density": density,
            "pressure": pressure,
            "brunt_vaisala": brunt_vaisala,
            "rotation_rate": rotation,
            "convective_zone": convective_zone,
        }

    def _mass_profile(self, r: np.ndarray) -> np.ndarray:
        m_core = 0.2
        r_core = 0.25
        core_mass = self.mass * m_core * (1.0 - np.exp(-(r / r_core) ** 3))
        envelope_mass = self.mass * (1.0 - m_core) * (1.0 - np.sqrt(1.0 - r ** 2))
        return np.minimum(core_mass + envelope_mass, self.mass * 0.999)

    def _temperature_profile(self, r: np.ndarray) -> np.ndarray:
        T_core = 15.7e6 * (self.mass ** 0.7)
        T_surface = self.effective_temp
        
        t = 1.0 - r
        temperature = T_surface + (T_core - T_surface) * t ** 0.5
        return temperature

    def _density_profile(self, r: np.ndarray, mass: np.ndarray, temperature: np.ndarray) -> np.ndarray:
        rho_core = 150.0 * (self.mass / self.radius ** 3)
        rho_surface = 1e-7 * self.mass / self.radius ** 3
        
        density = rho_core * np.exp(-10.0 * r ** 1.5) + rho_surface
        return density

    def _pressure_profile(self, density: np.ndarray, temperature: np.ndarray) -> np.ndarray:
        k_B = 1.380649e-23
        m_p = 1.6726219e-27
        mu = 0.6
        
        pressure = density * k_B * temperature / (mu * m_p)
        return pressure

    def _brunt_vaisala_frequency(self, r: np.ndarray, density: np.ndarray, temperature: np.ndarray) -> np.ndarray:
        gamma = 5.0 / 3.0
        g = self._gravity(r)
        
        dlnrho_dr = np.gradient(np.log(density), r)
        dlnT_dr = np.gradient(np.log(temperature), r)
        
        N_squared = g * (dlnrho_dr - dlnT_dr / gamma)
        
        N = np.sqrt(np.maximum(N_squared, 0.0))
        
        N = N / (2 * np.pi) * 1e6
        
        return N

    def _gravity(self, r: np.ndarray) -> np.ndarray:
        G = 6.67430e-11
        M_r = self.mass * (1.0 - (1.0 - r) ** 3)
        g = G * M_r * self.solar_mass / (r * self.solar_radius) ** 2
        return g

    def _rotation_profile(self, r: np.ndarray) -> np.ndarray:
        omega_surface = self.rotation_rate / self.radius
        
        core_enhancement = 5.0
        r_core = 0.3
        omega_core = omega_surface * core_enhancement
        
        omega = omega_surface + (omega_core - omega_surface) * np.exp(-(r / r_core) ** 2)
        
        return omega

    def _identify_convective_zone(self, r: np.ndarray, density: np.ndarray, 
                                    temperature: np.ndarray, pressure: np.ndarray) -> np.ndarray:
        gamma = 5.0 / 3.0
        
        dlnP_dr = np.gradient(np.log(pressure), r)
        dlnT_dr = np.gradient(np.log(temperature), r)
        
        nabla = dlnT_dr / dlnP_dr
        nabla_ad = (gamma - 1.0) / gamma
        
        convective = np.abs(nabla) > nabla_ad
        
        if self.mass >= 1.0:
            convective[r > 0.7] = True
            convective[r < 0.25] = False
        else:
            convective[r < 0.3] = True
            convective[r > 0.7] = False
        
        return convective


def estimate_stellar_mass(luminosity: float, effective_temp: float, metallicity: float) -> float:
    log_L = np.log10(luminosity)
    log_Teff = np.log10(effective_temp)
    
    mass_est = 10 ** (0.5 * log_L + 0.1 * (log_Teff - 3.76) + 0.05 * metallicity)
    
    return max(0.1, min(50.0, mass_est))


def estimate_stellar_radius(luminosity: float, effective_temp: float) -> float:
    sigma = 5.670374419e-8
    L_sun = 3.828e26
    T_sun = 5778.0
    
    L = luminosity * L_sun
    T = effective_temp
    
    R = np.sqrt(L / (4 * np.pi * sigma * T ** 4))
    R_sun = R / (6.957e8)
    
    return R_sun
