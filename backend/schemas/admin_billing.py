from datetime import datetime
from pydantic import BaseModel

class AdminPaymentListItemResponse(BaseModel):
    id: int
    user_id: int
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

class AdminSubscriptionListItemResponse(BaseModel):
    id: int
    user_id: int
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
