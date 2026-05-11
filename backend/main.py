from fastapi import FastAPI
from database import Base, engine
from subscription import Subscription
from device import Device
from user import User
from fastapi.middleware.cors import CORSMiddleware

from api.telegram import router as telegram_router
from api.auth import router as auth_router
from api.payments import router as payment_router
from api.subscriptions import router as subscriptions_router
from api.devices import router as devices_router
from api.regions import router as regions_router
from api.admin_promo import router as admin_promos_router
from api.admin_regions import router as admin_regions_router
from api.admin_users import router as admin_users_router
from api.admin_billing import router as admin_billing_router
from api.admin_devices import router as admin_devices_router
from api.site_access import router as site_access_router

app = FastAPI(title="LPN Backend")

Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(telegram_router)
app.include_router(subscriptions_router)
app.include_router(devices_router)
app.include_router(regions_router)
app.include_router(admin_promos_router)
app.include_router(admin_regions_router)
app.include_router(admin_users_router)
app.include_router(admin_billing_router)
app.include_router(admin_devices_router)
app.include_router(payment_router)
app.include_router(site_access_router)

@app.get("/")
def root():
    return {"message": "LPN backend is running"}
