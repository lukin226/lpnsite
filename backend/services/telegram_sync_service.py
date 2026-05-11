from datetime import datetime
from sqlalchemy.orm import Session

from subscription import Subscription
from models.telegram_subscription import TelegramSubscription
from user import User

def sync_telegram_subscriptions_for_user(db: Session, user: User) -> int:
    if user.telegram_id is None:
        return 0
    now = datetime.utcnow()

    telegram_subscriptions = (
        db.query(TelegramSubscription)
        .filter(
            TelegramSubscription.telegram_id == user.telegram_id,
            TelegramSubscription.expires_at > now,
        )
        .all()
    )
    synces_count = 0
    for tg_sub in telegram_subscriptions:
        external_id = (
            tg_sub.external_subscription_id
            if tg_sub.external_subscription_id is not None
            else str(tg_sub.id)
        )
        existing_subscription = (
            db.query(Subscription)
            .filter(
                Subscription.user_id == user.id,
                Subscription.source == "telegram",
                Subscription.external_source_id == external_id,
            )
            .first()
        )
        if existing_subscription:
            existing_subscription.plan_code = tg_sub.plan_code
            existing_subscription.status = tg_sub.status
            existing_subscription.starts_at = tg_sub.starts_at
            existing_subscription.expires_at = tg_sub.expires_at
            existing_subscription.device_limit = tg_sub.device_limit
            existing_subscription.region_code = tg_sub.region_code
        else:
            new_subscription = Subscription(
                user_id=user.id,
                source="telegram",
                external_source_id=external_id,
                plan_code=tg_sub.plan_code,
                status=tg_sub.status,
                starts_at=tg_sub.starts_at,
                device_limit=tg_sub.device_limit,
                region_code=tg_sub.region_code
            )
            db.add(new_subscription)
        synces_count += 1
    db.commit()
    return synces_count
