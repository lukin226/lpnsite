from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from models.payment import Payment
from subscription import Subscription


SUBSCRIPTION_DAYS = 30
DEFAULT_DEVICE_LIMIT = 2


def create_subscription_from_payment(db: Session, payment: Payment) -> Subscription:
    now = datetime.utcnow()

    # Защита от повторной обработки одного и того же платежа
    if payment.subscription_id is not None:
        existing_subscription = (
            db.query(Subscription)
            .filter(Subscription.id == payment.subscription_id)
            .first()
        )

        if existing_subscription is not None:
            return existing_subscription

    active_subscription = (
        db.query(Subscription)
        .filter(
            Subscription.user_id == payment.user_id,
            Subscription.status == "active",
            Subscription.expires_at > now,
        )
        .order_by(Subscription.expires_at.desc())
        .first()
    )

    if active_subscription is not None:
        active_subscription.expires_at = active_subscription.expires_at + timedelta(days=SUBSCRIPTION_DAYS)
        active_subscription.device_limit = active_subscription.device_limit or DEFAULT_DEVICE_LIMIT

        payment.subscription_id = active_subscription.id

        return active_subscription

    subscription = Subscription(
        user_id=payment.user_id,
        source="web",
        external_source_id=str(payment.id),
        plan_code=payment.plan_code,
        status="active",
        starts_at=now,
        expires_at=now + timedelta(days=SUBSCRIPTION_DAYS),
        device_limit=DEFAULT_DEVICE_LIMIT,
        region_code=None,
        created_at=now,
    )

    db.add(subscription)
    db.flush()

    payment.subscription_id = subscription.id

    return subscription
