from pydantic import BaseModel

class AdminDeviceActionResponse(BaseModel):
    message: str
    device_id: int
    status: str
