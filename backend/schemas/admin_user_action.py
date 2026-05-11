from pydantic import BaseModel

class AdminUserActionResponse(BaseModel):
    message: str
    user_id: int
    is_active: bool
    role: str
