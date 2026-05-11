from datetime import datetime
from pydantic import BaseModel, EmailStr

class AdminUserListItemResponse(BaseModel):
    id: int
    email: EmailStr
    telegram_id: int | None
    telegram_username: str | None
    is_telegram_linked: bool
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}

class AdminCreateSubscriptionRequest(BaseModel):
    plan_code: str

class AdminSubscriptionActionResponse(BaseModel):
    message: str
    subscription_id: int
    status: str
    