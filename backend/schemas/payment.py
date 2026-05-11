from datetime import datetime
from pydantic import BaseModel

class CreatePaymentRequest(BaseModel):
    plan_code: str
    promo_code: str | None = None

class CreatePaymentResponse(BaseModel):
    payment_id: int
    provider: str
    original_amount: int
    discount_amount: int
    amount: int
    currency: str
    status: str
    payment_url: str | None
    created_at: datetime

class PaymentWebhookRequest(BaseModel):
    payment_id: int
    external_payment_id: str | None = None
    status: str

class PaymentWebhookResponse(BaseModel):
    message: str
    payment_id: int
    payment_status: str
    subscription_id: int | None = None

class PaymentHistoryItemResponse(BaseModel):
    id: int
    provider: str

class PaymentStatusResponse(BaseModel):
    payment_id: int
    provider: str
    external_payment_id: str | None
    plan_code: str
    original_amount: int
    discount_amount: int
    amount: int
    currency: str
    status: str
    promo_code: str | None
    subscription_id: int | None
    created_at: datetime
    paid_at: datetime | None

    model_config = {"from_attributes": True}

class YooKassaWebhookObject(BaseModel):
    id: str
    status: str


class YooKassaWebhookRequest(BaseModel):
    type: str
    event: str
    object: YooKassaWebhookObject