from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class Region(Base):
    __tablename__ = "regions"

    code: Mapped[str] = mapped_column(String(50), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)

    endpoint: Mapped[str] = mapped_column(String(255))
    server_public_key: Mapped[str] = mapped_column(String(255))
    dns: Mapped[str] = mapped_column(String(255), default="1.1.1.1")
    subnet_base: Mapped[str] = mapped_column(String(50))

    management_type: Mapped[str] = mapped_column(String(20), default="local")
    wireguard_interface: Mapped[str] = mapped_column(String(50), default="wg0")

    ssh_host: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ssh_port: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ssh_user: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ssh_key_path: Mapped[str | None] = mapped_column(String(255), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)