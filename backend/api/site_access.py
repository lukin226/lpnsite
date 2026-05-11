from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from config import settings

router = APIRouter(prefix="/site-access", tags=["site-access"])


class UnlockRequest(BaseModel):
    password: str


@router.post("/unlock")
def unlock_site(data: UnlockRequest):
    password = (data.password or "").strip()

    if not settings.SITE_ACCESS_PASSWORD:
        raise HTTPException(status_code=500, detail="SITE_ACCESS_PASSWORD is not configured")

    if password != settings.SITE_ACCESS_PASSWORD:
        raise HTTPException(status_code=401, detail="Wrong password")

    return {"ok": True, "message": "Access granted"}
