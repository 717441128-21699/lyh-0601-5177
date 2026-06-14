from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    app_name: str = "高精度星震学模拟平台"
    version: str = "1.0.0"
    
    base_dir: Path = Path(__file__).resolve().parent.parent
    data_dir: Path = base_dir / "data"
    hdf5_dir: Path = data_dir / "hdf5"
    report_dir: Path = data_dir / "reports"
    upload_dir: Path = data_dir / "uploads"
    
    database_url: str = f"sqlite:///{data_dir / 'stellar.db'}"
    
    frequency_deviation_threshold: float = 0.001
    base_frequency_consistency_threshold: float = 0.0005
    
    max_concurrent_simulations: int = 3
    
    class Config:
        env_file = ".env"


settings = Settings()

for directory in [settings.data_dir, settings.hdf5_dir, settings.report_dir, settings.upload_dir]:
    directory.mkdir(parents=True, exist_ok=True)
