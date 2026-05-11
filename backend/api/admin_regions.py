from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from deps import get_current_admin
from database import get_db
from models.region import Region
from user import User
from schemas.region import RegionCreateRequest, RegionResponse

router = APIRouter(prefix="/admin/regions", tags=["Admin Regions"])

@router.get("", response_model=list[RegionResponse])
def get_all_regions(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    regions = (
        db.query(Region)
        .order_by(Region.sort_order.asc(), Region.name.asc())
        .all()
    )
    return regions

@router.post("", response_model=RegionResponse, status_code=status.HTTP_201_CREATED)
def create_region(
    data: RegionCreateRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    normalized_code = data.code.strip().lower()
    normalized_name = data.name.strip()
    existing_region = db.query(Region).filter(Region.code == normalized_code).first()
    if existing_region:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Region code already exists",
        )
    existing_name = db.query(Region).filter(Region.name == normalized_name).first() 
    if existing_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Region name already exists",
        )
    region = Region(
        code=normalized_code,
        name=normalized_name,
        endpoint=data.endpoint.strip(),
        server_public_key=data.server_public_key.strip(),
        dns=data.dns.strip(),
        subnet_base=data.subnet_base.strip(),
        sort_order=data.sort_order,
        is_active=True,
    )
    db.add(region)
    db.commit()
    db.refresh(region)

    return region

@router.post("/{region_code}/disable", response_model=RegionResponse)
def disable_region(
    region_code: str,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    region = db.query(Region).filter(Region.code == region_code.lower()).first()
    if region is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Region not found"
        )
    region.is_active = False
    db.commit()
    db.refresh(region)
    return region

@router.post("/{region_code}/enable", response_model=RegionResponse)
def enable_region(
    region_code: str,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    region = db.query(Region).filter(Region.code == region_code.lower()).first()
    if region is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Region not found"
        )
    region.is_active = True
    db.commit()
    db.refresh(region)
    return region
