from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session

from deps import get_current_user
from database import get_db
from models.telegram_link_code import TelegramLinkCode
from user import User
from schemas.telegram import TelegramLinkCodeResponse, TelegramLinkConfirmRequest, TelegramLinkConfirmResponse
from utils.code_generator import generate_link_code
from config import settings
from services.telegram_sync_service import sync_telegram_subscriptions_for_user

router = APIRouter(prefix="/telegram", tags=["Telegram"])

def verify_bot_internal_token(x_internal_token: str = Header(...)):
    if x_internal_token != settings.BOT_INTERNAL_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid internal token"
        )

@router.post("/link/create-code", response_model=TelegramLinkCodeResponse)
def create_telegram_link_code(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.is_telegram_linked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Telegram is already linked"
        )
    now = datetime.utcnow()
    existing_code = (
        db.query(TelegramLinkCode)
        .filter(
            TelegramLinkCode.user_id == current_user,
            TelegramLinkCode.is_used == False,
            TelegramLinkCode.expires_at > now,
        )
        .order_by(TelegramLinkCode.created_at.desc())
        .first()
    )
    if existing_code:
        return TelegramLinkCodeResponse(
            code=existing_code.code,
            expires_at=existing_code.expires_at,
        )
    code = generate_link_code()
    expires_at = now + timedelta(minutes=10)

    while db.query(TelegramLinkCode).filter(TelegramLinkCode.code == code).first():
        code = generate_link_code()

    link_code = TelegramLinkCode(
        user_id=current_user.id,
        code=code,
        expires_at=expires_at
    )
    db.add(link_code)
    db.commit()
    db.refresh(link_code)

    return TelegramLinkCodeResponse(
        code=link_code.code,
        expires_at=expires_at
    )

@router.post(
    "/link/confirm",
    response_model=TelegramLinkConfirmResponse,
    dependencies=[Depends(verify_bot_internal_token)]
)
def confirm_telegram_link(
    data: TelegramLinkConfirmRequest,
    db: Session = Depends(get_db)
):
    now = datetime.utcnow()
    link_code = (
        db.query(TelegramLinkCode)
        .filter(
            TelegramLinkCode.code == data.code,
            TelegramLinkCode.is_used == False,
            TelegramLinkCode.expires_at > now
        )
        .first()
    )
    if link_code is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Code is invalid, expired or already used"
        )
    user = db.query(User).filter(User.id == link_code.user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    existing_user_with_telegram = (
        db.query(User)
        .filter(User.telegram_id == data.telegram_id, User.id != user.id)
        .first()
    )
    if existing_user_with_telegram:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This Telegram account is already linked to another user"
        )
    user.telegram_id = data.telegram_id
    user.telegram_username = data.telegram_username
    user.is_telegram_linked = True
    link_code.is_used = True

    other_codes = (
        db.query(TelegramLinkCode)
        .filter(
            TelegramLinkCode.user_id == user.id,
            TelegramLinkCode.is_used == False,
            TelegramLinkCode.id != link_code.id
        )
        .all()
    )
    for code in other_codes:
        code.is_used = True
    db.commit()
    db.refresh(user)

    synced_count = sync_telegram_subscriptions_for_user(db, user)

    return TelegramLinkCodeResponse(
        message=f"Telegram linked successfully. Synced subscriptions: {synced_count}",
        user_id=user.id,
        telegram_id=user.telegram_id,
        is_telegram_linked=user.is_telegram_linked,
    )
