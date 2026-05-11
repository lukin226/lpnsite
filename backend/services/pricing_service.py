PLANS = {
    "basic_30d": {
        "name": "30 days",
        "price": 150,
        "duration_days": 30,
        "device_limit": 2,
    }
}

def get_plan(plan_code: str) -> dict | None:
    return PLANS.get(plan_code)
