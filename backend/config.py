from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    SITE_ACCESS_PASSWORD: str = ""
    BOT_INTERNAL_TOKEN: str
    PAYMENT_WEBHOOK_TOKEN: str | None = None

    YOOKASSA_SHOP_ID: str
    YOOKASSA_SECRET_KEY: str
    YOOKASSA_RETURN_URL: str

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
