"""
GitHub Auto-Updater (updater.py)
================================
Zero-dependency GitHub release / branch updater:
  1. Parses "owner/repo" or full GitHub URLs.
  2. Checks GitHub Releases API (`/releases/latest`) first, falling back to
     `version.py` on `main` / `master` if no release tag exists.
  3. Compares semantic versions (`1.0.1 > 1.0.0`).
  4. Downloads the ZIP archive, verifies extraction, preserves user `data/`
     (accounts, friends, chats, avatars, settings), backs up old `.py` files,
     and applies the update cleanly.
"""

import json
import os
import re
import shutil
import sys
import tempfile
import threading
import urllib.request
import zipfile
from typing import Any, Callable, Dict, Optional, Tuple

from version import APP_VERSION


USER_AGENT = "COOP-Blox-Updater/1.0"
PRESERVE_DIRS = {"data", "received_assets", "__pycache__", ".git"}


def normalize_github_repo(raw: str) -> str:
    """Convert 'https://github.com/owner/repo.git' or 'owner/repo' -> 'owner/repo'."""
    s = (raw or "").strip().rstrip("/")
    if not s:
        return ""
    s = re.sub(r"^https?://(www\.)?github\.com/", "", s, flags=re.IGNORECASE)
    s = re.sub(r"\.git$", "", s, flags=re.IGNORECASE)
    parts = [p for p in s.split("/") if p]
    if len(parts) >= 2:
        return f"{parts[0]}/{parts[1]}"
    return ""


def parse_version(ver: str) -> Tuple[int, ...]:
    """Parse version strings like 'v1.2.3', '1.2', '2.0.0-beta' -> (1, 2, 3)."""
    nums = re.findall(r"\d+", str(ver or "0"))
    return tuple(int(n) for n in nums) if nums else (0,)


def is_newer_version(remote_ver: str, local_ver: str = APP_VERSION) -> bool:
    rv = list(parse_version(remote_ver))
    lv = list(parse_version(local_ver))
    max_len = max(len(rv), len(lv))
    rv.extend([0] * (max_len - len(rv)))
    lv.extend([0] * (max_len - len(lv)))
    return tuple(rv) > tuple(lv)


def _http_get_bytes(url: str, timeout: float = 8.0) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def check_github_update(
    repo_input: str,
    current_version: str = APP_VERSION,
    fetcher: Optional[Callable[[str], bytes]] = None,
) -> Dict[str, Any]:
    """
    Check GitHub for a newer release or branch version.
    Returns dict:
      {
        "ok": bool,
        "repo": str,
        "current_version": str,
        "latest_version": str,
        "update_available": bool,
        "download_url": str,
        "release_notes": str,
        "error": str,
      }
    """
    repo = normalize_github_repo(repo_input)
    result: Dict[str, Any] = {
        "ok": False,
        "repo": repo,
        "current_version": current_version,
        "latest_version": current_version,
        "update_available": False,
        "download_url": "",
        "release_notes": "",
        "error": "",
    }
    if not repo:
        result["error"] = "No GitHub repository configured."
        return result

    get_bytes = fetcher or _http_get_bytes

    # 1. Try GitHub Releases API (/releases/latest)
    try:
        api_url = f"https://api.github.com/repos/{repo}/releases/latest"
        data = json.loads(get_bytes(api_url).decode("utf-8"))
        tag = str(data.get("tag_name") or "").lstrip("vV")
        if tag:
            dl_url = ""
            for asset in data.get("assets", []):
                if str(asset.get("name", "")).lower().endswith(".zip"):
                    dl_url = asset.get("browser_download_url", "")
                    break
            if not dl_url:
                dl_url = data.get("zipball_url") or f"https://github.com/{repo}/archive/refs/tags/{data.get('tag_name')}.zip"

            result["ok"] = True
            result["latest_version"] = tag
            result["download_url"] = dl_url
            result["release_notes"] = str(data.get("body") or "")[:400]
            result["update_available"] = is_newer_version(tag, current_version)
            return result
    except Exception:
        pass

    # 2. Fallback: Check version.py directly on main or master branch
    for branch in ("main", "master"):
        for subpath in ("version.py", "coop_party/version.py"):
            try:
                raw_url = f"https://raw.githubusercontent.com/{repo}/{branch}/{subpath}"
                content = get_bytes(raw_url).decode("utf-8", errors="replace")
                m = re.search(r'APP_VERSION\s*=\s*["\']([^"\']+)["\']', content)
                if m:
                    remote_ver = m.group(1).lstrip("vV")
                    result["ok"] = True
                    result["latest_version"] = remote_ver
                    result["download_url"] = f"https://github.com/{repo}/archive/refs/heads/{branch}.zip"
                    result["update_available"] = is_newer_version(remote_ver, current_version)
                    return result
            except Exception:
                continue

    result["error"] = f"Could not reach GitHub releases or version.py for '{repo}'."
    return result


def apply_zip_update(
    zip_path: str,
    target_dir: str,
) -> Tuple[bool, str, int]:
    """
    Safely extract a GitHub release/branch ZIP into `target_dir`:
      - Locates the directory containing `coop_party_app.py` or `version.py` inside the zip
      - Backs up existing `.py` files into `data/backup_prev/`
      - Overwrites code & `assets/` while NEVER touching `data/` or `received_assets/`
    Returns (ok, message, files_updated_count).
    """
    if not os.path.isfile(zip_path):
        return False, "Update archive not found.", 0

    with tempfile.TemporaryDirectory() as tmp:
        try:
            with zipfile.ZipFile(zip_path, "r") as zf:
                zf.extractall(tmp)
        except Exception as exc:
            return False, f"Invalid update archive: {exc}", 0

        # Find source root inside extracted archive
        src_root = None
        for root_dir, _dirs, files in os.walk(tmp):
            if "coop_party_app.py" in files or "version.py" in files:
                src_root = root_dir
                break

        if not src_root:
            return False, "Archive does not contain CO-OP application files.", 0

        # Backup current .py files into data/backup_prev
        backup_dir = os.path.join(target_dir, "data", "backup_prev")
        os.makedirs(backup_dir, exist_ok=True)
        for fname in os.listdir(target_dir):
            if fname.endswith(".py"):
                try:
                    shutil.copy2(os.path.join(target_dir, fname), os.path.join(backup_dir, fname))
                except Exception:
                    pass

        updated = 0
        for root_dir, dirs, files in os.walk(src_root):
            rel_dir = os.path.relpath(root_dir, src_root)
            top_segment = rel_dir.split(os.sep)[0] if rel_dir != "." else ""
            if top_segment in PRESERVE_DIRS:
                dirs[:] = []
                continue
            dirs[:] = [d for d in dirs if d not in PRESERVE_DIRS]

            dest_dir = target_dir if rel_dir == "." else os.path.join(target_dir, rel_dir)
            os.makedirs(dest_dir, exist_ok=True)
            for fname in files:
                src_file = os.path.join(root_dir, fname)
                dest_file = os.path.join(dest_dir, fname)
                shutil.copy2(src_file, dest_file)
                updated += 1

        return True, f"Updated {updated} files successfully.", updated


def download_and_install_update(
    download_url: str,
    target_dir: str,
    fetcher: Optional[Callable[[str], bytes]] = None,
) -> Tuple[bool, str, int]:
    """Download a GitHub ZIP archive and apply it to `target_dir`."""
    get_bytes = fetcher or _http_get_bytes
    with tempfile.TemporaryDirectory() as tmp:
        zip_path = os.path.join(tmp, "update.zip")
        try:
            raw = get_bytes(download_url)
            with open(zip_path, "wb") as f:
                f.write(raw)
        except Exception as exc:
            return False, f"Download failed: {exc}", 0
        return apply_zip_update(zip_path, target_dir)


def check_and_auto_update_async(
    repo_input: str,
    target_dir: str,
    auto_install: bool,
    on_status: Callable[[Dict[str, Any]], None],
    current_version: str = APP_VERSION,
) -> None:
    """Run GitHub update check (and optional auto-download/install) in a daemon thread."""

    def _worker() -> None:
        info = check_github_update(repo_input, current_version=current_version)
        if not info["ok"]:
            on_status({"stage": "error", "info": info})
            return

        if not info["update_available"]:
            on_status({"stage": "uptodate", "info": info})
            return

        on_status({"stage": "available", "info": info})
        if auto_install and info.get("download_url"):
            on_status({"stage": "downloading", "info": info})
            ok, msg, count = download_and_install_update(info["download_url"], target_dir)
            if ok:
                on_status({"stage": "installed", "info": info, "message": msg, "count": count})
            else:
                on_status({"stage": "error", "info": info, "message": msg})

    threading.Thread(target=_worker, daemon=True).start()


def restart_current_process() -> None:
    """Relaunch the updated application in place."""
    os.execv(sys.executable, [sys.executable] + sys.argv)
