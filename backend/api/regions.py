from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models.region import Region
from schemas.region import RegionResponse

router = APIRouter(prefix="/regions", tags=["Regions"])

@router.get("", response_model=list[RegionResponse])
def get_regions(db: Session = Depends(get_db)):
    regions = (
        db.query(Region)
        .filter(Region.is_active == True)
        .order_by(Region.sort_order.asc(), Region.name.asc())
        .all()
    )
    return regions
