from datetime import datetime
from pydantic import BaseModel, EmailStr

class AdminUserDeviceItemResponse(BaseModel):
    id: int
    subscription_id: int
    region_code: str
    device_name: str
    assigned_ip: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}

class AdminUserSubscriptionItemResponse(BaseModel):
    id: int
    source: str
    external_source_id: str | None
    plan_code: str
    status: str
    starts_at: datetime
    expires_at: datetime
    device_limit: int
    region_code: str | None
    created_at: datetime

    model_config = {"from_attributes": True}

class AdminUserPaymentItemResponse(BaseModel):
    id: int
    subscription_id: int | None
    provider: str
    external_payment_id: str | None
    plan_code: str
    original_amount: int
    discount_amount: int
    amount: int
    currency: str
    status: str
    promo_code: str | None
    created_at: datetime
    paid_at: datetime | None

    model_config = {"from_attributes": True}

class AdminUserDetailResponse(BaseModel):
    id: int
    email: EmailStr
    telegram_id: int | None
    telegram_username: str | None
    is_telegram_linked: bool
    role: str
    is_active: bool
    created_at: datetime

    devices: list[AdminUserDeviceItemResponse]
    subscriptions: list[AdminUserSubscriptionItemResponse]
    payments: list[AdminUserPaymentItemResponse]

    model_config = {"from_attributes": True}
