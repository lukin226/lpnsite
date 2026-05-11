from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from deps import get_current_admin
from database import get_db
from models.payment import Payment
from subscription import Subscription
from user import User
from schemas.admin_billing import (
    AdminPaymentListItemResponse,
    AdminSubscriptionListItemResponse,
)

router = APIRouter(prefix="/admin", tags=["Admin Billing"])

@router.get("/payments", response_model=list[AdminPaymentListItemResponse])
def get_all_payments(
    user_id: int | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    query = db.query(Payment)
    if user_id is not None:
        query = query.filter(Payment.user_id == user_id)
    if status is not None:
        query = query.filter(Payment.status == status)
    payments = query.order_by(Payment.created_at.desc()).all()
    return payments

@router.get("/subscriptions", response_model=list[AdminSubscriptionListItemResponse])
def get_all_subscriptions(
    user_id: int | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    query = db.query(Subscription)
    if user_id is not None:
        query = query.filter(Subscription.user_id == user_id)
    if status is not None:
        query = query.filter(Subscription.status == status)
    subscriptions = query.order_by(Subscription.created_at.desc()).all()
    return subscriptions
