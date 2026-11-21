"""Pure helpers shared by the BST Telegram bot and offline tests."""
from __future__ import annotations

import re
import ipaddress
from urllib.parse import urlencode, urlsplit, urlunsplit


class ConfigurationError(ValueError):
    """Invalid bot configuration."""


def normalize_uz_phone(value: str) -> str | None:
    """Accept Telegram contact numbers from Uzbekistan, not arbitrary text input."""
    digits = re.sub(r"\D", "", str(value))
    if len(digits) == 9:
        digits = "998" + digits
    if not (len(digits) == 12 and digits.startswith("998")):
        return None
    return "+" + digits


def require_https_site(value: str) -> str:
    """Validate the public deployment URL (production: HTTPS only)."""
    value = (value or "").strip().rstrip("/")
    parts = urlsplit(value)
    if (parts.scheme != "https" or not parts.hostname or parts.username or
            parts.password or parts.query or parts.fragment):
        raise ConfigurationError("BST_PUBLIC_WEB_URL must be a public HTTPS site URL")
    if _is_private_host(parts.hostname):
        raise ConfigurationError("A public site cannot use localhost or a private IP")
    return value


def _is_private_host(host: str) -> bool:
    if host.lower() in {"localhost", "localhost.localdomain"} or host.lower().endswith(".localhost"):
        return True
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return False
    if address.is_loopback:
        return True
    if isinstance(address, ipaddress.IPv4Address):
        return any(address in network for network in (
            ipaddress.IPv4Network("10.0.0.0/8"),
            ipaddress.IPv4Network("172.16.0.0/12"),
            ipaddress.IPv4Network("192.168.0.0/16"),
        ))
    return address in ipaddress.IPv6Network("fc00::/7")


def require_local_site(value: str) -> str:
    """Only private LAN/loopback HTTP destinations allowed for explicit local tests.

    We never permit public HTTP hosts in local test mode: that could expose a
    single-use identity handoff ticket over the internet.
    """
    value = (value or "").strip().rstrip("/")
    parts = urlsplit(value)
    if (parts.scheme != "http" or not parts.hostname or parts.username or
            parts.password or parts.query or parts.fragment or parts.path not in ("", "/")):
        raise ConfigurationError("Local test URL must be http://127.0.0.1:5173 or your private LAN IP")
    if parts.port != 5173 or not _is_private_host(parts.hostname):
        raise ConfigurationError("Local test mode only allows a private address on port 5173")
    return value


def require_site(value: str, *, local_test: bool = False) -> str:
    if local_test and urlsplit((value or "").strip()).scheme == "http":
        return require_local_site(value)
    return require_https_site(value)


def make_test_url(site: str, token: str, language: str = "uz", *, local_test: bool = False) -> str:
    """Only an expiring opaque token goes into the URL, never the phone or bot key."""
    checked = require_site(site, local_test=local_test)
    if not re.fullmatch(r"[A-Za-z0-9_-]{40,100}", token):
        raise ValueError("Invalid one-time ticket")
    if language not in {"uz", "ru", "en"}:
        language = "uz"
    parts = urlsplit(checked)
    base_path = parts.path.rstrip("/")
    return urlunsplit((parts.scheme, parts.netloc, base_path + "/test", "", urlencode({
        "bst_login": token, "lang": language,
    })))
