import shlex
import subprocess


def _run_local_command(command: str) -> str:
    result = subprocess.run(
        command,
        shell=True,
        capture_output=True,
        text=True,
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or "Local command failed")

    return result.stdout.strip()


def _run_remote_command(region, command: str) -> str:
    if not region.ssh_host:
        raise RuntimeError("Region ssh_host is not configured")

    ssh_user = region.ssh_user or "root"
    ssh_port = region.ssh_port or 22
    ssh_key_path = region.ssh_key_path

    ssh_command = [
        "ssh",
        "-o",
        "StrictHostKeyChecking=no",
        "-o",
        "BatchMode=yes",
        "-p",
        str(ssh_port),
    ]

    if ssh_key_path:
        ssh_command.extend(["-i", ssh_key_path])

    ssh_command.append(f"{ssh_user}@{region.ssh_host}")
    ssh_command.append(command)

    result = subprocess.run(
        ssh_command,
        capture_output=True,
        text=True,
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or "Remote command failed")

    return result.stdout.strip()


def _run_region_command(region, command: str) -> str:
    management_type = (region.management_type or "local").lower()

    if management_type == "local":
        return _run_local_command(command)

    if management_type == "ssh":
        return _run_remote_command(region, command)

    raise RuntimeError(f"Unsupported region management_type: {region.management_type}")


def generate_wireguard_keys() -> tuple[str, str]:
    private_key = _run_local_command("wg genkey")
    public_key = _run_local_command(
        f"printf %s {shlex.quote(private_key)} | wg pubkey"
    )

    return private_key, public_key


def add_peer_to_region(region, public_key: str, assigned_ip: str) -> None:
    interface = region.wireguard_interface or "wg0"

    ip = assigned_ip.split("/")[0].strip()
    allowed_ip = f"{ip}/32"

    command = (
        f"wg set {shlex.quote(interface)} "
        f"peer {shlex.quote(public_key)} "
        f"allowed-ips {shlex.quote(allowed_ip)}"
    )

    _run_region_command(region, command)

    # Пытаемся сохранить runtime-конфиг.
    # Если на сервере нет SaveConfig=true, команда может упасть,
    # поэтому не ломаем создание устройства из-за save.
    try:
        _run_region_command(region, f"wg-quick save {shlex.quote(interface)}")
    except Exception as e:
        print(f"[wireguard] warning: failed to save config for {region.code}: {e}")


def remove_peer_from_region(region, public_key: str) -> None:
    interface = region.wireguard_interface or "wg0"

    command = (
        f"wg set {shlex.quote(interface)} "
        f"peer {shlex.quote(public_key)} "
        f"remove"
    )

    _run_region_command(region, command)

    try:
        _run_region_command(region, f"wg-quick save {shlex.quote(interface)}")
    except Exception as e:
        print(f"[wireguard] warning: failed to save config for {region.code}: {e}")

def build_wireguard_config(
    region,
    private_key: str,
    assigned_ip: str,
) -> str:
    ip = assigned_ip.split("/")[0].strip()

    return f"""[Interface]
PrivateKey = {private_key}
Address = {ip}/32
DNS = {region.dns}

[Peer]
PublicKey = {region.server_public_key}
AllowedIPs = 0.0.0.0/0, ::/0
Endpoint = {region.endpoint}
PersistentKeepalive = 25
"""
