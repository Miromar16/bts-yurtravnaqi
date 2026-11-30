"""Explicit, version-guarded backend-only release. Keeps live UI and credentials.

--plan only reads remote state. Actual release requires a clean committed checkout,
an explicit expected version, successful validation, and a verified fresh backup.
No remote migrations, seed, data restore, or automatic CI re-enable are performed.
"""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import sys
import tomllib
import urllib.error
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parent.parent
ACCOUNT = "7b16aaede386489470feb1d881f574a6"
WORKER = "bst-navigator"
DATABASE = "843aba26-af43-40bd-a3c9-7584a8663dc7"
SITE = "https://soliqtexnikum.uz"
API = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}"
HEADERS = "/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'\n  Strict-Transport-Security: max-age=31536000\n"
REQUIRED_TABLES = {"AuthSession", "ApiRateLimit", "WebsiteOtpCooldown", "AssessmentCompletion"}


def validate_state(settings, versions, expected):
    if len(versions) != 1 or versions[0].get("version_id") != expected or versions[0].get("percentage") != 100:
        raise RuntimeError("Active version differs from the expected single 100% deployment")
    bindings = {item["name"]: item for item in settings["bindings"]}
    if bindings.get("DB", {}).get("id") != DATABASE or bindings["DB"].get("type") != "d1":
        raise RuntimeError("Unexpected production database; refusing release")
    if not {"ASSETS", "JWT_SECRET", "ADMIN_SERVICE_SECRET", "TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET"}.issubset(bindings):
        raise RuntimeError("Required production bindings missing")


def metadata(settings):
    return {
        "main_module": "worker.js", "compatibility_date": settings["compatibility_date"],
        "compatibility_flags": settings.get("compatibility_flags", []), "keep_assets": True,
        "keep_bindings": ["secret_text", "secret_key"],
        "bindings": [dict(item) for item in settings["bindings"] if item["type"] not in ("secret_text", "secret_key") and item["name"] != "WEB_ORIGIN"]
        + [{"type": "plain_text", "name": "WEB_ORIGIN", "text": SITE}],
        "assets": {"config": {"run_worker_first": ["/api/*", "/admin", "/admin/*"], "not_found_handling": "single-page-application", "_headers": HEADERS}},
        "annotations": {"workers/message": "Validated backend-only release; verified backup; preserve deployed frontend"},
    }


def verify_backup(path):
    with sqlite3.connect(":memory:") as connection:
        connection.executescript(path.read_text(encoding="utf-8-sig"))
        if connection.execute("PRAGMA integrity_check").fetchone()[0] != "ok" or connection.execute("PRAGMA foreign_key_check").fetchall():
            raise RuntimeError("Backup integrity verification failed")
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not REQUIRED_TABLES.issubset(tables):
            raise RuntimeError("Backup lacks required security tables; migrations need separate review")
    return {"sha256": hashlib.sha256(path.read_bytes()).hexdigest(), "bytes": path.stat().st_size, "integrity": "ok", "foreign_keys": "ok"}


def assets(html):
    return re.findall(r'(?:src|href)="([^\"]+\.(?:js|css))"', html)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", action="store_true", help="Read remote state; do not upload, deploy or export data")
    parser.add_argument("--expected-version", help="Exact active Worker UUID; required for actual publication")
    args = parser.parse_args()
    if not args.plan and not args.expected_version:
        parser.error("--expected-version is required for publication")
    if args.expected_version:
        uuid.UUID(args.expected_version)
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js is required")
    cli = ROOT / "node_modules/wrangler/bin/wrangler.js"
    if not args.plan:
        dirty = subprocess.check_output(["git", "status", "--porcelain"], cwd=ROOT, text=True)
        if dirty.strip():
            raise RuntimeError("Commit/review working changes first; production releases require a clean checkout")
    token = os.environ.get("CLOUDFLARE_API_TOKEN")
    if not token:
        # Refresh Wrangler OAuth without relaying potentially sensitive diagnostics.
        refresh = subprocess.run([node, str(cli), "whoami"], cwd=ROOT, capture_output=True, timeout=90)
        if refresh.returncode:
            raise RuntimeError("Wrangler authentication unavailable")
        if os.name == "nt":
            config = Path(os.environ["APPDATA"]) / "xdg.config/.wrangler/config/default.toml"
        else:
            config = Path(os.environ.get("XDG_CONFIG_HOME", str(Path.home() / ".config"))) / ".wrangler/config/default.toml"
        token = tomllib.loads(config.read_text(encoding="utf-8"))["oauth_token"]

    def request(path, method="GET", data=None, content_type="application/json"):
        if isinstance(data, dict):
            data = json.dumps(data).encode()
        req = urllib.request.Request(API + path, data=data, method=method, headers={"Authorization": "Bearer " + token, "Content-Type": content_type})
        try:
            with urllib.request.urlopen(req, timeout=90) as response:
                result = json.load(response)
        except urllib.error.HTTPError as error:
            raise RuntimeError(f"Cloudflare {method} failed with HTTP {error.code}; no credentials printed") from None
        if not result.get("success"):
            raise RuntimeError("Cloudflare rejected the request; no credentials printed")
        return result["result"]

    def current():
        return request(f"/workers/scripts/{WORKER}/deployments")["deployments"][0]["versions"]

    def public(path, method="GET", extra=None):
        req = urllib.request.Request(SITE + path, method=method, headers={"User-Agent": "Mozilla/5.0", **(extra or {})})
        try:
            with urllib.request.urlopen(req, timeout=20) as response:
                return response.status, response.read().decode("utf-8")
        except urllib.error.HTTPError as error:
            return error.code, error.read().decode("utf-8", errors="replace")

    versions = current()
    settings = request(f"/workers/scripts/{WORKER}/settings")
    expected = args.expected_version or versions[0]["version_id"]
    validate_state(settings, versions, expected)
    if args.plan:
        print(json.dumps({"worker": WORKER, "active_version": expected, "mode": "read-only plan", "preserve_frontend": True, "database_verified": True}))
        return
    npm_cli = os.environ.get("npm_execpath")
    if not npm_cli or not Path(npm_cli).is_file():
        raise RuntimeError("Run through npm run prod:release -- --expected-version UUID")
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ") + "-" + uuid.uuid4().hex[:8]
    folder = ROOT / ".backups/releases" / stamp
    folder.mkdir(parents=True, mode=0o700)

    def run(command, log):
        with (folder / log).open("wb") as output:
            result = subprocess.run(command, cwd=ROOT, stdout=output, stderr=subprocess.STDOUT, timeout=600)
        if result.returncode:
            raise RuntimeError(f"Step failed; inspect private release log {log}")

    run([node, npm_cli, "run", "prod:release:validate"], "validation.log")
    if current() != versions:
        raise RuntimeError("Concurrent deployment detected after validation; abort")
    # Re-read dashboard config after validation instead of overwriting recent edits.
    settings = request(f"/workers/scripts/{WORKER}/settings")
    validate_state(settings, current(), expected)
    (folder / "settings-before-private.json").write_text(json.dumps(settings), encoding="utf-8")
    backup = folder / "database.sql"
    run([node, str(cli), "d1", "export", DATABASE, "--remote", "--config", str(ROOT / "cloudflare/wrangler.jsonc"), "--output", str(backup)], "export-private.log")
    backup_info = verify_backup(backup)
    (folder / "backup-manifest.json").write_text(json.dumps(backup_info), encoding="utf-8")
    status, html_before = public("/")
    if status != 200 or not assets(html_before):
        raise RuntimeError("Current frontend unavailable; abort")
    (folder / "index-before.html").write_text(html_before, encoding="utf-8")
    boundary = "----bst-" + uuid.uuid4().hex
    chunks = []

    def part(name, data, mime, filename=None):
        disposition = f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"'
        if filename:
            disposition += f'; filename="{filename}"'
        chunks.append((disposition + f"\r\nContent-Type: {mime}\r\n\r\n").encode() + data + b"\r\n")

    part("metadata", json.dumps(metadata(settings)).encode(), "application/json")
    bundle = ROOT / ".cache/production-release/bundle"
    if not (bundle / "worker.js").is_file():
        raise RuntimeError("Validated backend bundle missing")
    for file in bundle.iterdir():
        if file.suffix in (".js", ".wasm", ".map"):
            mime = "application/wasm" if file.suffix == ".wasm" else "application/source-map" if file.suffix == ".map" else "application/javascript+module"
            part(file.name, file.read_bytes(), mime, file.name)
    if current() != versions:
        raise RuntimeError("Concurrent deployment detected before upload; abort")
    uploaded = request(f"/workers/scripts/{WORKER}/versions", "POST", b"".join(chunks) + f"--{boundary}--\r\n".encode(), f"multipart/form-data; boundary={boundary}")
    version = uploaded["id"]
    receipt = {"previous_version": expected, "uploaded_version": version, "activated": False, "backup": backup_info}
    (folder / "receipt.json").write_text(json.dumps(receipt, indent=2), encoding="utf-8")
    if current() != versions:
        raise RuntimeError("Concurrent deployment detected before activation; staged version was NOT activated")
    request(f"/workers/scripts/{WORKER}/deployments", "POST", {"strategy": "percentage", "versions": [{"version_id": version, "percentage": 100}]})
    receipt["activated"] = True
    try:
        status, ready = public("/api/ready")
        if status != 200 or json.loads(ready).get("ok") is not True:
            raise RuntimeError("Readiness failed")
        status, catalog = public("/api/programs")
        if status != 200 or len(json.loads(catalog).get("programs", [])) != 8:
            raise RuntimeError("Catalog check failed")
        status, html_after = public("/")
        if status != 200 or assets(html_after) != assets(html_before):
            raise RuntimeError("Frontend changed unexpectedly")
        if public("/api/auth/logout", "POST", {"Origin": "https://attacker.invalid", "X-BST-Request": "1"})[0] != 403:
            raise RuntimeError("CSRF regression")
        if current() != [{"version_id": version, "percentage": 100}]:
            raise RuntimeError("Concurrent change after activation")
        receipt["verified"] = True
    except Exception:
        if current() == [{"version_id": version, "percentage": 100}]:
            request(f"/workers/scripts/{WORKER}/deployments", "POST", {"strategy": "percentage", "versions": versions})
            receipt["rolled_back"] = True
        else:
            receipt["rollback_skipped_concurrent_change"] = True
        raise RuntimeError("Post-deploy verification failed; inspect private receipt for rollback status") from None
    finally:
        (folder / "receipt.json").write_text(json.dumps(receipt, indent=2), encoding="utf-8")
    print(json.dumps({"worker": WORKER, "version": version, "verified": True, "frontend_preserved": True, "backup_verified": True}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Do not leak private response payloads or credential values in tracebacks.
        print(str(error) if isinstance(error, RuntimeError) else f"Release stopped: {type(error).__name__}", file=sys.stderr)
        sys.exit(1)
