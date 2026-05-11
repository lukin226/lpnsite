from sqlalchemy.orm import Session
from models.payment import Payment
from models.promo import Promo
from user import User

def apply_promo_code(
        db: Session,
        user: User,
        base_amount: int,
        promo_code: str | None,
) -> tuple[int, int, Promo | None]:
    if not promo_code:
        return base_amount, 0, None
    normalized_code = promo_code.strip().upper()
    promo = db.query(Promo).filter(Promo.code == normalized_code).first()
    if promo is None:
        raise ValueError("Promo code not found")
    if not promo.is_active:
        raise ValueError("Promo code is inactive")
    if promo.max_usages is not None and promo.current_usages >= promo.max_usages:
        raise ValueError("Promo code usage limit reached")
    if promo.first_purchase_only:
        successful_payments_count = (
            db.query(Payment)
            .filter(
                Payment.user_id == user.id,
                Payment.status == "succeeded",
            )
            .count()
        )
        if successful_payments_count > 0:
            raise ValueError("Promo code is available only for the first purchase")
    if promo.discount_percent is not None:
        discount_amount = (base_amount * promo.discount_percent) // 100
    elif promo.discount_amount is not None:
        discount_amount = promo.discount_amount
    else:
        raise ValueError("Promo code has no discount settings")
    if discount_amount < 0:
        discount_amount = 0
    final_amount = max(1, base_amount - discount_amount)
    return final_amount, discount_amount, promo
