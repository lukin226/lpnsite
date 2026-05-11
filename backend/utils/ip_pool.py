import re

from device import Device
from services.wireguard_service import _run_region_command


START_OCTET = 12
MAX_OCTET = 254


def _normalize_subnet_base(subnet_base: str) -> str:
    """
    Приводит subnet_base к виду:
    10.8.0.
    10.10.0.
    """
    if not subnet_base:
        raise ValueError("Region subnet_base is empty")

    subnet_base = subnet_base.strip().replace("-", "")

    if "/" in subnet_base:
        subnet_base = subnet_base.split("/")[0]

    parts = subnet_base.split(".")

    if len(parts) == 4 and parts[-1] == "":
        return subnet_base

    if len(parts) == 4:
        return ".".join(parts[:3]) + "."

    if len(parts) == 3:
        return subnet_base + "."

    raise ValueError(f"Invalid subnet_base: {subnet_base}")


def _extract_last_octet(ip: str, subnet_base: str) -> int | None:
    if not ip:
        return None

    ip = str(ip).strip()
    ip = ip.split("/")[0]

    if not ip.startswith(subnet_base):
        return None

    tail = ip.replace(subnet_base, "", 1)

    if not tail.isdigit():
        return None

    octet = int(tail)

    if 1 <= octet <= MAX_OCTET:
        return octet

    return None


def _extract_octets_from_text(text: str, subnet_base: str) -> set[int]:
    used = set()

    if not text:
        return used

    # Ищем все IP вида 10.10.0.45 или 10.10.0.45/32
    matches = re.findall(r"(\d+\.\d+\.\d+\.\d+)(?:/\d+)?", text)

    for ip in matches:
        octet = _extract_last_octet(ip, subnet_base)

        if octet is not None:
            used.add(octet)

    return used


def _get_used_octets_from_db(db, region, subnet_base: str) -> set[int]:
    used = set()

    devices = (
        db.query(Device)
        .filter(
            Device.region_code == region.code,
            Device.assigned_ip.isnot(None),
        )
        .all()
    )

    for device in devices:
        octet = _extract_last_octet(device.assigned_ip, subnet_base)

        if octet is not None:
            used.add(octet)

    return used


def _get_used_octets_from_wg_runtime(region, subnet_base: str) -> set[int]:
    interface = region.wireguard_interface or "wg0"

    try:
        output = _run_region_command(
            region,
            f"wg show {interface} allowed-ips"
        )
    except Exception as e:
        print(f"[ip_pool] warning: failed to read wg runtime for {region.code}: {e}")
        return set()

    return _extract_octets_from_text(output, subnet_base)


def _get_used_octets_from_wg_config(region, subnet_base: str) -> set[int]:
    interface = region.wireguard_interface or "wg0"
    config_path = f"/etc/wireguard/{interface}.conf"

    try:
        output = _run_region_command(
            region,
            f"cat {config_path}"
        )
    except Exception as e:
        print(f"[ip_pool] warning: failed to read wg config for {region.code}: {e}")
        return set()

    return _extract_octets_from_text(output, subnet_base)


def get_next_free_ip(db, region) -> str:
    """
    Берём последний занятый IP в регионе и выдаём +1.

    Источники:
    1. БД devices
    2. live WireGuard allowed-ips
    3. /etc/wireguard/wg0.conf на нужном сервере

    Для Germany management_type=local.
    Для Sweden management_type=ssh.
    """
    subnet_base = _normalize_subnet_base(region.subnet_base)

    used_octets = set()
    used_octets |= _get_used_octets_from_db(db, region, subnet_base)
    used_octets |= _get_used_octets_from_wg_runtime(region, subnet_base)
    used_octets |= _get_used_octets_from_wg_config(region, subnet_base)

    if used_octets:
        next_octet = max(used_octets) + 1
    else:
        next_octet = START_OCTET

    if next_octet > MAX_OCTET:
        raise RuntimeError("No available IP addresses in this region")

    return f"{subnet_base}{next_octet}"
