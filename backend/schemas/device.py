from datetime import datetime
from pydantic import BaseModel

class DeviceResponse(BaseModel):
    id: int
    subscription_id: int
    region_code: str
    device_name: str
    assigned_ip: str
    public_key: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}

class DeviceCreateRequest(BaseModel):
    device_name: str
    region_code: str

class DeviceCreateResponse(BaseModel):
    id: int
    subscription_id: int
    region_code: str
    device_name: str
    assigned_ip: str
    public_key: str
    status: str
    config_text: str
    created_at: datetime

    model_config = {"from_attributes": True}
