import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

# ВАЖНО:
# импортируем все модели, чтобы SQLAlchemy увидел таблицы и связи
from user import User  # noqa: F401
from device import Device  # noqa: F401
from subscription import Subscription  # noqa: F401
from models.region import Region  # noqa: F401

from database import SessionLocal
from services.subscription_expiry_service import expire_subscriptions_and_revoke_devices


def main():
    db = SessionLocal()

    try:
        result = expire_subscriptions_and_revoke_devices(db)
        print(result)
    except Exception as e:
        db.rollback()
        print({
            "ok": False,
            "error": str(e),
        })
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()