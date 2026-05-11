from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from deps import get_current_admin
from database import get_db
from device import Device
from models.region import Region
from user import User
from schemas.admin_device import AdminDeviceActionResponse
from services.wireguard_service import remove_peer_from_region


router = APIRouter(prefix="/admin/devices", tags=["Admin Devices"])


@router.get("/{device_id}/config", response_class=PlainTextResponse)
def get_device_config_as_admin(
    device_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    device = db.query(Device).filter(Device.id == device_id).first()

    if device is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found",
        )

    return PlainTextResponse(
        content=device.config_text,
        headers={
            "Content-Disposition": f'attachment; filename="{device.device_name}.conf"'
        },
    )


@router.post("/{device_id}/revoke", response_model=AdminDeviceActionResponse)
def revoke_device_as_admin(
    device_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    device = db.query(Device).filter(Device.id == device_id).first()

    if device is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found",
        )

    if device.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active devices can be revoked",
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
            detail=f"Failed to revoke WireGuard peer: {str(e)}",
        )

    device.status = "revoked"

    db.commit()
    db.refresh(device)

    return AdminDeviceActionResponse(
        message="Device revoked successfully",
        device_id=device.id,
        status=device.status,
    )


@router.post("/{device_id}/delete", response_model=AdminDeviceActionResponse)
def delete_device_as_admin(
    device_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    device = db.query(Device).filter(Device.id == device_id).first()

    if device is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Device not found",
        )

    if device.status == "deleted":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Device is already deleted",
        )

    if device.status == "active":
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
                detail=f"Failed to delete WireGuard peer: {str(e)}",
            )

    device.status = "deleted"

    db.commit()
    db.refresh(device)

    return AdminDeviceActionResponse(
        message="Device deleted successfully",
        device_id=device.id,
        status=device.status,
    )