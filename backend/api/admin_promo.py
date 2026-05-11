from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from deps import get_current_admin
from database import get_db
from models.promo import Promo
from user import User
from schemas.promo import PromoCreateRequest, PromoResponse

router = APIRouter(prefix="/admin/promos", tags=["Admin Promos"])

@router.get("", response_model=list[PromoResponse])
def get_all_promos(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    promos = (
        db.query(Promo)
        .order_by(Promo.created_at.desc())
        .all()
    )
    return promos

@router.post("", response_model=PromoResponse, status_code=status.HTTP_201_CREATED)
def create_promo(
    data: PromoCreateRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    normalized_promo = data.code.strip().upper()
    existing_promo = db.query(Promo).filter(Promo.code == normalized_promo).first()
    if existing_promo:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Promo code already exists"
        )
    if data.discount_percent is None and data.discount_amount is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Promo must have discount_percent or discount_amount"
        )
    if data.discount_percent is not None and data.discount_amount is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use either discount_percent or discount_amount, not both"
        )
    if data.discount_percent is not None:
        if data.discount_percent <= 0 or data.discount_percent > 100:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="discount_percent must be between 1 and 100"
            )
    if data.discount_amount is not None:
        if data.discount_amount <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="discount_amount must be greater than 0"
            )
    if data.max_usages is not None and data.max_usages <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="max_usages must be greater than 0"
        )
    promo = Promo(
        code=normalized_promo,
        discount_percent=data.discount_percent,
        discount_amount=data.discount_amount,
        max_usages=data.max_usages,
        first_purchase_only=data.first_purchase_only,
        is_active=True,
    )
    db.add(promo)
    db.commit()
    db.refresh(promo)

    return promo

@router.post("/{promo_id}/disable", response_model=PromoResponse)
def disable_promo(
    promo_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    promo = db.query(Promo).filter(Promo.id == promo_id).first()
    if promo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promo not found"
        )
    promo.is_active = False
    db.commit()
    db.refresh(promo)
    return promo
