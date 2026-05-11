import uuid
import httpx

from config import settings

YOOKASSA_API_BASE = "https://api.yookassa.ru/v3"


def _get_auth() -> tuple[str, str]:
    return (settings.YOOKASSA_SHOP_ID, settings.YOOKASSA_SECRET_KEY)


def _client() -> httpx.Client:
    return httpx.Client(
        timeout=httpx.Timeout(20.0, connect=10.0),
        follow_redirects=False,
        trust_env=False,
        http2=False,
    )


def create_yookassa_payment(
    amount: int,
    description: str,
    internal_payment_id: int,
) -> dict:
    payload = {
        "amount": {
            "value": f"{float(amount):.2f}",
            "currency": "RUB",
        },
        "capture": True,
        "confirmation": {
            "type": "redirect",
            "return_url": settings.YOOKASSA_RETURN_URL,
        },
        "description": description,
        "metadata": {
            "internal_payment_id": str(internal_payment_id),
        },
    }

    headers = {
        "Idempotence-Key": str(uuid.uuid4()),
        "Content-Type": "application/json",
    }

    try:
        with _client() as client:
            response = client.post(
                f"{YOOKASSA_API_BASE}/payments",
                auth=_get_auth(),
                headers=headers,
                json=payload,
            )
        response.raise_for_status()
        return response.json()
    except httpx.HTTPStatusError as e:
        raise Exception(f"YooKassa HTTP {e.response.status_code}: {e.response.text}") from e
    except httpx.HTTPError as e:
        raise Exception(f"YooKassa network error: {repr(e)}") from e


def get_yookassa_payment(payment_id: str) -> dict:
    try:
        with _client() as client:
            response = client.get(
                f"{YOOKASSA_API_BASE}/payments/{payment_id}",
                auth=_get_auth(),
            )
        response.raise_for_status()
        return response.json()
    except httpx.HTTPStatusError as e:
        raise Exception(f"YooKassa HTTP {e.response.status_code}: {e.response.text}") from e
    except httpx.HTTPError as e:
        raise Exception(f"YooKassa network error: {repr(e)}") from e