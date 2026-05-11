from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from deps import get_current_user
from database import get_db
from subscription import Subscription
from user import User
from schemas.subscription import SubscriptionResponse

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

@router.get("/me", response_model=SubscriptionResponse)
def get_my_active_subscription(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.utcnow()

    subscription = (
        db.query(Subscription)
        .filter(
            Subscription.user_id == current_user.id,
            Subscription.status == "active",
            Subscription.expires_at > now,
        )
        .order_by(Subscription.expires_at.desc())
        .first()
    )

    if subscription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active subscription not found"
        )

    return subscription
