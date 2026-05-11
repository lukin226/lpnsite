from pydantic import BaseModel

class RegionResponse(BaseModel):
    code: str
    name: str
    endpoint: str
    dns: str
    subnet_base: str
    is_active: bool
    sort_order: int

    model_config = {"from_attributes": True}
    
class RegionCreateRequest(BaseModel):
    code: str
    name: str
    endpoint: str
    server_public_key: str
    dns: str = "1.1.1.1"
    subnet_base: str
    sort_order: int = 0
    