from database import SessionLocal
from models.promo import Promo

def seed_promos():
    db = SessionLocal()

    promos = [
        {
            "code": "WELCOME",
            "discount_percent": 20,
            "discount_amount": None,
            "max_usages": None,
            "first_purchase_only": True,
            "is_active": True,
        },
        {
            "code": "TEST100",
            "discount_percent": None,
            "discount_amount": 100,
            "max_usages": 50,
            "first_purchase_only": False,
            "is_active": True,
        },
    ]

    for item in promos:
        existing = db.query(Promo).filter(Promo.code == item["code"]).first()
        if existing:
            continue

        promo = Promo(**item)
        db.add(promo)

    db.commit()
    db.close()


if __name__ == "__main__":
    seed_promos()