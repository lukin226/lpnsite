from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime
from sqlalchemy.orm import Session
from fastapi.responses import PlainTextResponse
from deps import get_current_user
from database import get_db
from models.region import Region
from subscription import Subscription
from user import User
from schemas.device import (
    DeviceCreateRequest,
    DeviceCreateResponse,
    DeviceResponse
)
from utils.ip_pool import get_next_free_ip
from device import Device
from services.wireguard_service import (
    add_peer_to_region,
    build_wireguard_config,
    generate_wireguard_keys,
    remove_peer_from_region,
)

router = APIRouter(prefix="/devices", tags=["Devices"])

@router.get("/", response_model=list[DeviceResponse])
def get_my_devices_slash(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_devices(db=db, current_user=current_user)

@router.get("/{device_id}/config", response_class=PlainTextResponse)
def get_device_config(
    device_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    device = (
        db.query(Device)
        .filter(
           Device.id == device_id,
           Device.user_id == current_user.id,
        )
        .first()
    )
    if device is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found"
        )
    if device.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Config is available only for active devices"
        )
    return PlainTextResponse(
        content=device.config_text,
        headers={
            "Content-Disposition": f'attachment; filename="{device.device_name}.conf"'
        },
    )

@router.post("/", response_model=DeviceCreateResponse, status_code=status.HTTP_201_CREATED)
def create_device_slash(
    data: DeviceCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_device(data=data, db=db, current_user=current_user)

@router.get("", response_model=list[DeviceResponse])
def get_my_devices(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    devices = (
        db.query(Device)
        .filter(
            Device.user_id == current_user.id,
            Device.status == "active",
        )
        .order_by(Device.created_at.desc())
        .all()
    )
    return devices

@router.post("", response_model=DeviceCreateResponse, status_code=status.HTTP_201_CREATED)
def create_device(
    data: DeviceCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.utcnow()
    active_subscription = (
        db.query(Subscription)
        .filter(
            Subscription.user_id == current_user.id,
            Subscription.status == "active",
            Subscription.expires_at > now,
        )
        .order_by(Subscription.expires_at.desc())
        .first()
    )
    if active_subscription is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Active subscription is required to create a device"
        )
    region = (
        db.query(Region)
        .filter(
            Region.code == data.region_code,
            Region.is_active == True,
        )
        .first()
    )
    if region is None:
                raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Region not found or inactive"
        )
    if active_subscription.region_code and active_subscription.region_code != region.code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This subscription is locked to another region"
        )
    active_devices_count = (
          db.query(Device)
          .filter(
                Device.user_id == current_user.id,
                Device.status == "active",
          )
          .count()
    )
    if active_devices_count >= active_subscription.device_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Device limit reached for current subscription"
        )
    assigned_ip = get_next_free_ip(db, region=region)

    private_key, public_key = generate_wireguard_keys()

    config_text = build_wireguard_config(
        private_key=private_key,
        assigned_ip=assigned_ip,
        region=region,
    )

    try:
        add_peer_to_region(
            region=region,
            public_key=public_key,
            assigned_ip=assigned_ip,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to add WireGuard peer: {str(e)}",
        )

    device = Device(
        user_id=current_user.id,
        subscription_id=active_subscription.id,
        region_code=region.code,
        device_name=data.device_name,
        assigned_ip=assigned_ip,
        public_key=public_key,
        private_key=private_key,
        config_text=config_text,
        status="active",
    )
    db.add(device)
    db.commit()
    db.refresh(device)

    return device

@router.delete("/{device_id}")
def delete_device(
    device_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    device = (
        db.query(Device)
        .filter(
            Device.id == device_id,
            Device.user_id == current_user.id,
        )
        .first()
    )

    if device is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found",
        )

    if device.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active devices can be deleted",
        )

    region = db.query(Region).filter(Region.code == device.region_code).first()
    if region is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Region not found",
        )

    try:
        remove_peer_from_region(
            region=region,
            public_key=device.public_key,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to remove WireGuard peer: {str(e)}",
        )

    device.status = "deleted"
    device.assigned_ip = None

    db.commit()

    return {
        "message": "Device deleted successfully",
        "device_id": device.id,
        "status": device.status,
    }
