from fastapi import APIRouter, Depends, HTTPException, status, Header, Request
from sqlalchemy.orm import Session
from deps import get_current_user
from database import get_db
from models.payment import Payment
from user import User
from schemas.payment import CreatePaymentRequest, PaymentStatusResponse, PaymentHistoryItemResponse, CreatePaymentResponse, PaymentWebhookRequest, PaymentWebhookResponse, YooKassaWebhookObject, YooKassaWebhookRequest
from services.pricing_service import get_plan
from services.subscription_service import create_subscription_from_payment
from config import settings
from models.promo import Promo
from services.promo_service import apply_promo_code
from services.yookassa_service import create_yookassa_payment, get_yookassa_payment

router = APIRouter(prefix="/payments", tags=["Payments"])

@router.post("/check/{payment_id}", response_model=PaymentWebhookResponse)
def check_payment_status(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    payment = (
        db.query(Payment)
        .filter(
            Payment.id == payment_id,
            Payment.user_id == current_user.id,
        )
        .first()
    )

    if payment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found",
        )

    if not payment.external_payment_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="External payment id is missing",
        )

    yookassa_payment = get_yookassa_payment(payment.external_payment_id)
    actual_status = yookassa_payment["status"]
    payment.status = actual_status

    if payment.status == "succeeded" and payment.subscription_id is not None:
        db.commit()
        return PaymentWebhookResponse(
            message="Payment already processed",
            payment_id=payment.id,
            payment_status=payment.status,
            subscription_id=payment.subscription_id,
        )

    if actual_status == "succeeded":
        subscription = create_subscription_from_payment(db, payment)

        if payment.promo_code:
            promo = db.query(Promo).filter(Promo.code == payment.promo_code).first()
            if promo:
                promo.current_usages += 1

        db.commit()
        db.refresh(payment)

        return PaymentWebhookResponse(
            message="Payment succeeded and subscription created",
            payment_id=payment.id,
            payment_status=payment.status,
            subscription_id=subscription.id,
        )

    db.commit()

    return PaymentWebhookResponse(
        message="Payment status checked",
        payment_id=payment.id,
        payment_status=payment.status,
        subscription_id=payment.subscription_id,
    )

@router.get("/{payment_id}", response_model=PaymentStatusResponse)
def get_payment_status(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    payment = (
        db.query(Payment)
        .filter(
            Payment.id == payment_id,
            Payment.user_id == current_user.id,
        )
        .first()
    )

    if payment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found",
        )

    return payment

def verify_payment_webhook_token(x_payment_webhook_token: str = Header(...)):
    if x_payment_webhook_token != settings.PAYMENT_WEBHOOK_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid payment webhook token"
        )

@router.get("/history", response_model=list[PaymentHistoryItemResponse])
def get_payment_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    payments = (
        db.query(Payment)
        .filter(Payment.user_id == current_user.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
    return payments

@router.post("/create", response_model=CreatePaymentResponse, status_code=status.HTTP_201_CREATED)
def create_payment(
    data: CreatePaymentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    plan = get_plan(data.plan_code)
    if plan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Plan not found",
        )

    original_amount = plan["price"]

    try:
        final_amount, discount_amount, promo = apply_promo_code(
            db=db,
            user=current_user,
            base_amount=original_amount,
            promo_code=data.promo_code,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    payment = Payment(
        user_id=current_user.id,
        provider="yookassa",
        plan_code=data.plan_code,
        original_amount=original_amount,
        discount_amount=discount_amount,
        amount=final_amount,
        currency="RUB",
        status="pending",
        promo_code=promo.code if promo else None,
    )

    db.add(payment)
    db.commit()
    db.refresh(payment)

    description = f"LPN subscription: {data.plan_code}"

    try:
        yookassa_payment = create_yookassa_payment(
            amount=payment.amount,
            description=description,
            internal_payment_id=payment.id,
        )
    except Exception as e:
        payment.status = "failed"
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"YooKassa create payment failed: {str(e)}",
        )

    payment.external_payment_id = yookassa_payment["id"]
    payment.status = yookassa_payment["status"]

    db.commit()
    db.refresh(payment)

    confirmation = yookassa_payment.get("confirmation") or {}
    payment_url = confirmation.get("confirmation_url")

    return CreatePaymentResponse(
        payment_id=payment.id,
        provider=payment.provider,
        original_amount=payment.original_amount,
        discount_amount=payment.discount_amount,
        amount=payment.amount,
        currency=payment.currency,
        status=payment.status,
        payment_url=payment_url,
        created_at=payment.created_at,
    )

@router.post("/webhook", response_model=PaymentWebhookResponse)
def payment_webhook(
    data: YooKassaWebhookRequest,
    db: Session = Depends(get_db),
):
    external_payment_id = data.object.id

    payment = (
        db.query(Payment)
        .filter(Payment.external_payment_id == external_payment_id)
        .first()
    )

    if payment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found",
        )

    # Дополнительная защита: сверяем текущий статус платежа через API YooKassa
    try:
        yookassa_payment = get_yookassa_payment(external_payment_id)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to verify YooKassa payment: {str(e)}",
        )

    actual_status = yookassa_payment["status"]
    payment.status = actual_status

    if payment.status == "succeeded" and payment.subscription_id is not None:
        db.commit()
        return PaymentWebhookResponse(
            message="Payment already processed",
            payment_id=payment.id,
            payment_status=payment.status,
            subscription_id=payment.subscription_id,
        )

    if actual_status == "succeeded":
        subscription = create_subscription_from_payment(db, payment)

        if payment.promo_code:
            promo = db.query(Promo).filter(Promo.code == payment.promo_code).first()
            if promo:
                promo.current_usages += 1

        db.commit()
        db.refresh(payment)

        return PaymentWebhookResponse(
            message="Payment succeeded and subscription created",
            payment_id=payment.id,
            payment_status=payment.status,
            subscription_id=subscription.id,
        )

    if actual_status in {"canceled", "waiting_for_capture"}:
        db.commit()

        return PaymentWebhookResponse(
            message="Payment status updated",
            payment_id=payment.id,
            payment_status=payment.status,
            subscription_id=payment.subscription_id,
        )

    db.commit()

    return PaymentWebhookResponse(
        message="Webhook processed",
        payment_id=payment.id,
        payment_status=payment.status,
        subscription_id=payment.subscription_id,
    )
