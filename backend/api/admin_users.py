from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import cast, String, or_
from sqlalchemy.orm import Session

from deps import get_current_admin
from database import get_db
from subscription import Subscription
from user import User
from schemas.admin_user import (
    AdminCreateSubscriptionRequest,
    AdminSubscriptionActionResponse,
    AdminUserListItemResponse,
)
from schemas.admin_user_action import AdminUserActionResponse
from device import Device
from models.payment import Payment
from schemas.admin_user_detal import AdminUserDetailResponse
from services.admin_subscription_service import (
    cancel_subscription_and_revoke_devices,
    create_manual_subscription_for_user,
)

router = APIRouter(prefix="/admin", tags=["Admin Users"])

@router.post("/users/{user_id}/block", response_model=AdminUserActionResponse)
def block_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    user.is_active = False
    db.commit()
    db.refresh(user)
    return AdminUserActionResponse(
        message="User blocked successfully",
        user_id=user.id,
        is_active=user.is_active,
        role=user.role,
    )

@router.post("/users/{user_id}/unblock", response_model=AdminUserActionResponse)
def unblock_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    user.is_active = True
    db.commit()
    db.refresh(user)
    return AdminUserActionResponse(
        message="User unblocked successfully",
        user_id=user.id,
        is_active=user.is_active,
        role=user.role,
    )

@router.post("/users/{user_id}/make-admin", response_model=AdminUserActionResponse)
def make_user_admin(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    user.role = "admin"

    db.commit()
    db.refresh(user)

    return AdminUserActionResponse(
        message="User promoted to admin successfully",
        user_id=user.id,
        is_active=user.is_active,
        role=user.role,
    )


@router.post("/users/{user_id}/remove-admin", response_model=AdminUserActionResponse)
def remove_user_admin_role(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove your own admin role",
        )

    user.role = "user"

    db.commit()
    db.refresh(user)

    return AdminUserActionResponse(
        message="Admin role removed successfully",
        user_id=user.id,
        is_active=user.is_active,
        role=user.role,
    )

@router.get("/users/{user_id}", response_model=AdminUserDetailResponse)
def get_user_detail(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    devices = (
        db.query(Device)
        .filter(Device.user_id == user.id)
        .order_by(Device.created_at.desc())
        .all()
    )
    subscriptions = (
        db.query(Subscription)
        .filter(Subscription.user_id == user.id)
        .order_by(Subscription.created_at.desc())
        .all()
    )
    payments = (
        db.query(Payment)
        .filter(Payment.user_id == user.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
    return AdminUserDetailResponse(
        id=user.id,
        email=user.email,
        telegram_id=user.telegram_id,
        telegram_username=user.telegram_username,
        is_telegram_linked=user.is_telegram_linked,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        devices=devices,
        subscriptions=subscriptions,
        payments=payments,
    )

@router.get("/users", response_model=list[AdminUserListItemResponse])
def get_users(
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    query = db.query(User)
    if q:
        search = f"%{q.strip()}%"
        query = query.filter(
            or_(
                User.email.ilike(search),
                User.telegram_username.ilike(search),
                cast(User.telegram_id, String).ilike(search),
            )
        )

    users = query.order_by(User.created_at.desc()).all()
    return users

@router.post("/users/{user_id}/subscriptions", response_model=AdminSubscriptionActionResponse, status_code=status.HTTP_201_CREATED)
def add_subscription_to_user(
    user_id: int,
    data: AdminCreateSubscriptionRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    try:
        subscription = create_manual_subscription_for_user(
            db=db,
            user=user,
            plan_code=data.plan_code,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    db.commit()
    db.refresh(subscription)
    return AdminSubscriptionActionResponse(
        message="Subscription added successfully",
        subscription_id=subscription.id,
        status=subscription.status,
    )

@router.post("/subscriptions/{subscription_id}/cancel", response_model=AdminSubscriptionActionResponse)
def cancel_user_subscription(
    subscription_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    subscription = (
        db.query(Subscription)
        .filter(Subscription.id == subscription_id)
        .first()
    )
    if subscription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subscription not found"
        )
    if subscription.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active subscriptions can be cancelled"
        )
    cancel_subscription_and_revoke_devices(db, subscription)
    db.commit()
    db.refresh(subscription)

    return AdminSubscriptionActionResponse(
        message="Subscription cancelled and devices revoked",
        subscription_id=subscription.id,
        status=subscription.status
    )
