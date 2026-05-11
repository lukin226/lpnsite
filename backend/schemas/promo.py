from datetime import datetime
from pydantic import BaseModel

class PromoResponse(BaseModel):
    id: int
    code: str
    discount_percent: int | None
    discount_amount: int | None
    max_usages: int | None
    current_usages: int
    is_active: bool
    first_purchase_only: bool
    created_at: datetime

    model_config = {"from_attributes": True}

class PromoCreateRequest(BaseModel):
    code: str
    discount_percent: int | None
    discount_amount: int | None
    max_usages: int | None
    first_purchase_only: bool
