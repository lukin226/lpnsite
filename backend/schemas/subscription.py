from datetime import datetime
from pydantic import BaseModel

class SubscriptionResponse(BaseModel):
    id: int
    source: str
    external_source_id: str | None
    plan_code: str
    status: str
    starts_at: datetime
    expires_at: datetime
    device_limit: int
    region_code: str | None

    model_config = {"from_attributes": True}
