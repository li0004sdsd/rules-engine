from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    secret_key: str = "supersecretkey123456789abcdef"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24
    database_url: str = "sqlite:///./rules_engine.db"

    class Config:
        env_file = ".env"


settings = Settings()
