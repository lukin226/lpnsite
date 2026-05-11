from datetime import datetime

from sqlalchemy.orm import Session

# ВАЖНО:
# импорт User нужен, чтобы SQLAlchemy видел таблицу users при flush/commit
from user import User  # noqa: F401
from device import Device
from models.region import Region
from subscription import Subscription
from services.wireguard_service import remove_peer_from_region


def expire_subscriptions_and_revoke_devices(db: Session) -> dict:
    now = datetime.utcnow()

    expired_subscriptions = (
        db.query(Subscription)
        .filter(
            Subscription.status == "active",
            Subscription.expires_at <= now,
        )
        .all()
    )

    expired_count = 0
    revoked_devices_count = 0
    failed_revoke_count = 0

    for subscription in expired_subscriptions:
        devices = (
            db.query(Device)
            .filter(
                Device.subscription_id == subscription.id,
                Device.status == "active",
            )
            .all()
        )

        for device in devices:
            region = db.query(Region).filter(Region.code == device.region_code).first()

            if region is None:
                device.status = "revoke_failed"
                failed_revoke_count += 1
                continue

            try:
                remove_peer_from_region(
                    region=region,
                    public_key=device.public_key,
                )

                device.status = "revoked"
                device.assigned_ip = None
                revoked_devices_count += 1

            except Exception as e:
                print(f"[expiry] failed to revoke device_id={device.id}: {e}")
                device.status = "revoke_failed"
                failed_revoke_count += 1

        subscription.status = "expired"
        expired_count += 1

    db.commit()

    return {
        "checked_at": now.isoformat(),
        "expired_subscriptions": expired_count,
        "revoked_devices": revoked_devices_count,
        "failed_revokes": failed_revoke_count,
    }