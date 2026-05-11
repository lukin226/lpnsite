from datetime import datetime
from pydantic import BaseModel, EmailStr

class UserMeResponse(BaseModel):
    id: int
    email: EmailStr
    telegram_id: int | None
    telegram_username: str | None
    is_telegram_linked: bool
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
