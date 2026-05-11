from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from device import Device
from subscription import Subscription
from user import User
from services.pricing_service import get_plan

def create_manual_subscription_for_user(
        db: Session,
        user: User,
        plan_code: str,
) -> Subscription:
    plan = get_plan(plan_code)
    if plan is None:
        raise ValueError("Plan not found")
    starts_at = datetime.utcnow()
    expires_at = starts_at + timedelta(days=plan["duration_days"])
    subscription = Subscription(
        user_id=user.id,
        source="admin",
        external_source_id=None,
        plan_code=plan_code,
        status="active",
        starts_at=starts_at,
        expires_at=expires_at,
        device_limit=plan["device_limit"],
        region_code=None,
    )
    db.add(subscription)
    db.flush()
    return subscription

def cancel_subscription_and_revoke_devices(
        db: Session,
        subscription: Subscription,
) -> int:
    subscription.status = "cancelled"
    now = datetime.utcnow()
    if subscription.expires_at > now:
        subscription.expires_at = now
    devices = (
        db.query(Device)
        .filter(
            Device.subscription_id == subscription.id,
            Device.status == "active",
        )
        .all()
    )
    revoked_count = 0
    for device in devices:
        device.status = "revoked"
        revoked_count += 1
    return revoked_count
