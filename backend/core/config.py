from pathlib import Path

from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "AgriSen FullStack API"
    API_V1_STR: str = "/api/v1"
    USE_LOCAL_MARKET_ENGINE: bool = True
    
    # API Keys (will be injected via env)
    OPENAI_API_KEY: str = ""
    OPENWEATHER_API_KEY: str = ""
    AGMARKNET_API_KEY: str = ""
    HF_API_KEY: str = ""
    API_KEY: str = ""
    
    # MongoDB Config
    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "smartagriculture"
    
    class Config:
        env_file = Path(__file__).resolve().parent.parent / ".env"
        case_sensitive = True
        extra = "ignore"

settings = Settings()
