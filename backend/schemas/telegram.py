from datetime import datetime
from pydantic import BaseModel

class TelegramLinkCodeResponse(BaseModel):
    code: str
    expires_at: datetime

class TelegramLinkConfirmRequest(BaseModel):
    code: str
    telegram_id: int
    telegram_username: str | None = None

class TelegramLinkConfirmResponse(BaseModel):
    message: str
    user_id: int
    telegram_id: int
    is_telegram_linked: bool
