#!/usr/bin/env python3
"""Standalone desktop app launcher for CO-OP (serves main.html in a native app window)."""

import base64
import ctypes
import hashlib
import hmac
import http.server
import json
import multiprocessing
import os
import re
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import ai_service

IS_FROZEN = bool(getattr(sys, "frozen", False))
BUNDLE_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
BASE_DIR = Path(sys.executable).resolve().parent if IS_FROZEN else Path(__file__).resolve().parent
HTML_PATH = BUNDLE_DIR / "main.html"
VERSION_FILE = BASE_DIR / "VERSION"
APP_VERSION = "1.0.15"
GAME_PORT = 54550
DUPLICATE_LAUNCH_GRACE_SEC = 10.0
SESSION_TOKEN = secrets.token_hex(24)
SHUTDOWN_TOKEN = secrets.token_hex(24)
INSTANCE_STATE_FILE = Path(os.environ.get("LOCALAPPDATA") or tempfile.gettempdir()) / "COOP_Party" / "instance.json"
ALLOWED_GAME_EXTENSIONS = {
    ".html", ".htm", ".js", ".mjs", ".css", ".json",
    ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".ico",
    ".wav", ".mp3", ".ogg", ".woff", ".woff2", ".ttf", ".wasm",
}
MAX_GAME_FILES = 500
MAX_GAME_FILE_BYTES = 15 * 1024 * 1024
MAX_GAME_TOTAL_BYTES = 50 * 1024 * 1024
MAX_API_BODY_BYTES = 64 * 1024
MAX_ACCOUNT_BODY_BYTES = 4 * 1024 * 1024
_APP_PROC = [None]
_MUTEX_HANDLE = [None]
_SERVERS: List[Any] = []


class SingleInstanceHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = False

    def server_bind(self):
        if sys.platform == "win32":
            self.socket.setsockopt(socket.SOL_SOCKET, getattr(socket, "SO_EXCLUSIVEADDRUSE", -5), 1)
        super().server_bind()


def _acquire_mutex():
    if sys.platform != "win32":
        return None, False
    if _MUTEX_HANDLE[0]:
        return _MUTEX_HANDLE[0], False
    kernel32 = ctypes.windll.kernel32
    kernel32.SetLastError(0)
    h = kernel32.CreateMutexW(None, False, "Local\\COOP_PARTY_SINGLE_INSTANCE_MUTEX")
    err = kernel32.GetLastError()
    if err == 183:  # ERROR_ALREADY_EXISTS
        if h:
            kernel32.CloseHandle(h)
        return None, True
    _MUTEX_HANDLE[0] = h
    return h, False


def _write_instance_state(started_at: Optional[float] = None) -> None:
    """Persist runtime PID, shutdown token, launch time, and version in user-local IPC state."""
    try:
        INSTANCE_STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
        INSTANCE_STATE_FILE.write_text(
            json.dumps({
                "pid": os.getpid(),
                "shutdown_token": SHUTDOWN_TOKEN,
                "started_at": float(started_at if started_at is not None else time.time()),
                "version": _get_local_version(),
            }),
            encoding="utf-8",
        )
    except Exception:
        pass


def _read_instance_state() -> Dict[str, Any]:
    """Read cross-folder runtime IPC state (returns empty dict on error)."""
    try:
        if INSTANCE_STATE_FILE.exists():
            data = json.loads(INSTANCE_STATE_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return data
    except Exception:
        pass
    return {}


def _terminate_pid_win32(pid: int) -> bool:
    """Terminate an external Windows process ID safely, never killing self or parent bootloader."""
    if sys.platform != "win32":
        return False
    try:
        pid_int = int(pid)
    except Exception:
        return False
    if pid_int <= 0 or pid_int in (os.getpid(), os.getppid()):
        return False
    kernel32 = ctypes.windll.kernel32
    handle = kernel32.OpenProcess(0x0001, False, pid_int)
    if not handle:
        return False
    try:
        return bool(kernel32.TerminateProcess(handle, 0))
    finally:
        kernel32.CloseHandle(handle)


def _find_listening_pids_win32(ports: Tuple[int, ...]) -> List[int]:
    """Return unique external PIDs listening on any of the given TCP ports via Win32 iphlpapi."""
    if sys.platform != "win32":
        return []
    try:
        iphlpapi = ctypes.windll.iphlpapi
        size = ctypes.c_uint32(0)
        iphlpapi.GetExtendedTcpTable(None, ctypes.byref(size), False, 2, 3, 0)
        if size.value <= 0:
            return []
        buf = (ctypes.c_ubyte * size.value)()
        res = iphlpapi.GetExtendedTcpTable(ctypes.byref(buf), ctypes.byref(size), False, 2, 3, 0)
        if res != 0:
            return []

        class MIB_TCPROW_OWNER_PID(ctypes.Structure):
            _fields_ = [
                ("dwState", ctypes.c_uint32),
                ("dwLocalAddr", ctypes.c_uint32),
                ("dwLocalPort", ctypes.c_uint32),
                ("dwRemoteAddr", ctypes.c_uint32),
                ("dwRemotePort", ctypes.c_uint32),
                ("dwOwningPid", ctypes.c_uint32),
            ]

        num_entries = ctypes.c_uint32.from_buffer(buf).value
        row_size = ctypes.sizeof(MIB_TCPROW_OWNER_PID)
        offset = ctypes.sizeof(ctypes.c_uint32)
        target_ports = set(int(p) for p in ports)
        skip_pids = {os.getpid(), os.getppid()}
        found: List[int] = []
        for idx in range(num_entries):
            pos = offset + idx * row_size
            if pos + row_size > size.value:
                break
            row = MIB_TCPROW_OWNER_PID.from_buffer(buf, pos)
            local_port = socket.ntohs(row.dwLocalPort & 0xFFFF)
            pid_val = int(row.dwOwningPid)
            if local_port in target_ports and pid_val > 0 and pid_val not in skip_pids and pid_val not in found:
                found.append(pid_val)
        return found
    except Exception:
        return []


def _close_servers_and_mutex() -> None:
    """Release single-instance mutex and close bound HTTP servers cleanly."""
    if sys.platform == "win32" and _MUTEX_HANDLE[0]:
        try:
            ctypes.windll.kernel32.CloseHandle(_MUTEX_HANDLE[0])
        except Exception:
            pass
        _MUTEX_HANDLE[0] = None
    for srv in list(_SERVERS):
        try:
            srv.server_close()
        except Exception:
            pass
    _SERVERS.clear()


def _bind_server_with_retry(port: int, handler_cls: Any, retries: int = 25, delay: float = 0.15) -> SingleInstanceHTTPServer:
    """Bind SingleInstanceHTTPServer with transient port-release retries."""
    last_exc: Optional[OSError] = None
    for _ in range(max(1, retries)):
        try:
            return SingleInstanceHTTPServer(("127.0.0.1", port), handler_cls)
        except OSError as exc:
            last_exc = exc
            time.sleep(delay)
    if last_exc is not None:
        raise last_exc
    return SingleInstanceHTTPServer(("127.0.0.1", port), handler_cls)


def _close_coop_windows() -> None:
    if sys.platform == "win32":
        user32 = ctypes.windll.user32
        my_pid = os.getpid()

        @ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
        def _cb(hwnd, _lparam):
            pid = ctypes.c_ulong(0)
            user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
            if pid.value == my_pid:
                return True
            length = user32.GetWindowTextLengthW(hwnd)
            if length > 0:
                buf = ctypes.create_unicode_buffer(length + 1)
                user32.GetWindowTextW(hwnd, buf, length + 1)
                title = buf.value
                if title == "CO-OP" or title.startswith("CO-OP "):
                    user32.PostMessageW(hwnd, 0x0010, 0, 0)
            return True

        user32.EnumWindows(_cb, 0)
    proc = _APP_PROC[0]
    if proc is not None and proc.poll() is None:
        try:
            proc.terminate()
        except Exception:
            pass
        _APP_PROC[0] = None


def _get_local_version() -> str:
    if IS_FROZEN:
        return APP_VERSION
    for vf in (VERSION_FILE, BUNDLE_DIR / "VERSION"):
        try:
            if vf.exists():
                txt = vf.read_text(encoding="utf-8").strip()
                if txt:
                    return txt
        except Exception:
            pass
    return APP_VERSION
DATA_DIR = BASE_DIR / "data"
GAME_DATA_DIR = DATA_DIR / "games"
MODELS_DIR = DATA_DIR / "models"
DOWNLOADS_DIR = BASE_DIR / "downloads"
REPOS_FILE = BASE_DIR / "repos.json"
ACCOUNT_FILE = DATA_DIR / "account.json"
USED_NAMES_FILE = DATA_DIR / "used_names.json"
SETTINGS_FILE = DATA_DIR / "settings.json"
DOWNLOADED_FILE = DATA_DIR / "downloaded.json"
GAME_SETTINGS_FILE = DATA_DIR / "game_settings.json"
HIGHSCORES_FILE = DATA_DIR / "highscores.json"
ECONOMY_FILE = DATA_DIR / "economy.json"
SERVERS_FILE = DATA_DIR / "servers.json"
SHUTDOWN_TOKEN_FILE = DATA_DIR / ".shutdown_token"
ALLOWED_LANGUAGES = ("en", "fr", "de")
DEFAULT_SETTINGS = {"language": "en", "dark_mode": False, "window_mode": "windowed", "hide_taskbar": False, "tos_accepted": False, "tos_version": "", "hide_key": "F9", "max_downloaded_games": 5}
ACTIVE_GAME_PLAYERS = {"poker": 0, "roulette": 0, "quickdraw": 0, "bombpass": 0, "snake": 0}
COOP_BUS_MESSAGES = []
CHAT_CHANNELS: Dict[str, List[Dict[str, Any]]] = {}
_CHAT_SEQ = [0]
_CHAT_LOCK = threading.Lock()
_ENC_KEY = b"COOP_PARTY_2026_SECRET_KEY"


def _sanitize_game_id(gid: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", str(gid or "").strip())
    return cleaned or "default"


def _chat_channel_key(game_id: str, session_id: str, channel: str = "default") -> str:
    return f"{_sanitize_game_id(game_id)}::{_sanitize_game_id(session_id)}::{_sanitize_game_id(channel)}"


def _append_chat_message(key: str, sender: str, text: str, is_ai: bool = False) -> Dict[str, Any]:
    with _CHAT_LOCK:
        _CHAT_SEQ[0] += 1
        msg = {
            "id": _CHAT_SEQ[0],
            "sender": str(sender or "Player")[:40],
            "is_ai": bool(is_ai),
            "text": str(text or "")[:500],
            "timestamp": int(time.time()),
        }
        lst = CHAT_CHANNELS.setdefault(key, [])
        lst.append(msg)
        if len(lst) > 200:
            del lst[:-200]
        return msg


def _save_game_data(gid: str, store: Dict[str, Any]) -> None:
    safe_gid = _sanitize_game_id(gid)
    GAME_DATA_DIR.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(store, separators=(",", ":")).encode("utf-8")
    cipher = _xor_crypt(raw)
    sig = hmac.new(_ENC_KEY, cipher, hashlib.sha256).hexdigest()
    envelope = json.dumps({"sig": sig, "blob": base64.b64encode(cipher).decode("ascii")}).encode("utf-8")
    (GAME_DATA_DIR / f"{safe_gid}.dat").write_bytes(envelope)


def _load_game_data(gid: str) -> Tuple[Dict[str, Any], bool]:
    safe_gid = _sanitize_game_id(gid)
    path = GAME_DATA_DIR / f"{safe_gid}.dat"
    if not path.exists():
        return {}, False
    try:
        envelope = json.loads(path.read_text(encoding="utf-8"))
        sig = str(envelope.get("sig", ""))
        cipher = base64.b64decode(str(envelope.get("blob", "")))
        expected = hmac.new(_ENC_KEY, cipher, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return {}, True
        data = json.loads(_xor_crypt(cipher).decode("utf-8"))
        return (data if isinstance(data, dict) else {}), False
    except Exception:
        return {}, True


def _get_theme_palette(dark_mode: bool) -> Dict[str, str]:
    if dark_mode:
        return {
            "mode": "dark",
            "bg": "#121215",
            "surface": "#2b2b33",
            "card": "#25252b",
            "border": "#34343c",
            "text": "#f4f4f6",
            "muted": "#9898a2",
            "accent": "#0088ff",
        }
    return {
        "mode": "light",
        "bg": "#ffffff",
        "surface": "#ffffff",
        "card": "#efefef",
        "border": "#dcdce0",
        "text": "#111111",
        "muted": "#77777e",
        "accent": "#0088ff",
    }


def _load_lobbies() -> List[Dict[str, Any]]:
    data = _load_json(SERVERS_FILE, None)
    if isinstance(data, list) and data:
        return data
    defaults = [
        {"id": "COOP-1001", "game": "", "name": "Main Hub", "host": "CO-OP", "members": [], "players": 0, "max": 8},
        {"id": "COOP-2042", "game": "", "name": "Chill Lobby", "host": "CO-OP", "members": [], "players": 0, "max": 8},
    ]
    _save_json(SERVERS_FILE, defaults)
    return defaults


def _save_lobbies(lobbies: List[Dict[str, Any]]) -> None:
    _save_json(SERVERS_FILE, lobbies)


def _fetch_remote_version(fallback: str) -> str:
    import urllib.request
    try:
        req = urllib.request.Request(
            "https://api.github.com/repos/voutebison2-ux/Games/contents/Latest%20Version",
            headers={"User-Agent": "CO-OP-Platform"},
        )
        with urllib.request.urlopen(req, timeout=2.5) as r:
            info = json.loads(r.read().decode("utf-8"))
            txt = base64.b64decode(info.get("content", "")).decode("utf-8").strip()
            if txt:
                return txt
    except Exception:
        pass
    try:
        with urllib.request.urlopen("https://raw.githubusercontent.com/voutebison2-ux/Games/main/Latest%20Version", timeout=2.0) as vr:
            v_txt = vr.read().decode("utf-8").strip()
            if v_txt:
                return v_txt
    except Exception:
        pass
    return fallback


def _xor_crypt(raw: bytes) -> bytes:
    return bytes(b ^ _ENC_KEY[i % len(_ENC_KEY)] for i, b in enumerate(raw))


def _load_json(path: Path, default):
    try:
        if path.exists():
            import base64
            raw = path.read_bytes()
            try:
                dec = _xor_crypt(base64.b64decode(raw)).decode("utf-8")
                return json.loads(dec)
            except Exception:
                return json.loads(raw.decode("utf-8"))
    except Exception:
        pass
    return default


def _save_json(path: Path, data) -> None:
    import base64
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(data, indent=2).encode("utf-8")
    enc = base64.b64encode(_xor_crypt(raw))
    path.write_bytes(enc)

GAMES_DATA = []


def _scan_repos():
    repos = _load_json(REPOS_FILE, None)
    if not isinstance(repos, list) or not repos:
        repos = _load_json(BUNDLE_DIR / "repos.json", None)
    if not isinstance(repos, list) or not repos:
        repos = ["voutebison2-ux/Games"]
    results = []
    import urllib.request
    for repo in repos:
        api_url = f"https://api.github.com/repos/{repo}/contents/Games"
        try:
            req = urllib.request.Request(api_url, headers={"User-Agent": "CO-OP-Platform"})
            with urllib.request.urlopen(req, timeout=6.0) as r:
                items = json.loads(r.read().decode("utf-8"))
        except Exception:
            continue
        if not isinstance(items, list):
            continue
        for item in items:
            if item.get("type") != "dir":
                continue
            folder_name = item.get("name", "")
            if not folder_name:
                continue
            g_dir = DOWNLOADS_DIR / folder_name
            g_dir.mkdir(parents=True, exist_ok=True)
            base_raw = f"https://raw.githubusercontent.com/{repo}/main/Games/{folder_name}"
            try:
                with urllib.request.urlopen(f"{base_raw}/config.json", timeout=3.0) as cr:
                    (g_dir / "config.json").write_bytes(cr.read())
            except Exception:
                pass
            for asset in ("banner.png", "icon.png"):
                if not (g_dir / asset).exists():
                    try:
                        with urllib.request.urlopen(f"{base_raw}/{asset}", timeout=3.0) as ar:
                            (g_dir / asset).write_bytes(ar.read())
                    except Exception:
                        pass
            cfg = {}
            cfg_path = g_dir / "config.json"
            if cfg_path.exists():
                try:
                    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
                except Exception:
                    cfg = {}
            results.append({
                "id": cfg.get("id", folder_name),
                "folder": folder_name,
                "repo": repo,
                "title": cfg.get("title", folder_name),
                "description": cfg.get("description", ""),
                "desc": cfg.get("description", ""),
                "max_players_per_server": cfg.get("max_players_per_server", 8),
                "creator": cfg.get("creator", "Community"),
                "tags": cfg.get("tags", []),
                "settings": cfg.get("settings", []),
                "icon": f"/downloads/{folder_name}/icon.png" if (g_dir / "icon.png").exists() else "",
                "banner": f"/downloads/{folder_name}/banner.png" if (g_dir / "banner.png").exists() else "",
                "sub": f"Max {cfg.get('max_players_per_server', 8)} · {cfg.get('creator', 'Community')}",
            })
    return results


def _is_game_downloaded(folder: str) -> bool:
    if not folder:
        return False
    g_dir = DOWNLOADS_DIR / folder
    return (g_dir / "game" / "index.html").exists() or (g_dir / "index.html").exists()


def _cleanup_blocked_files(root: Path) -> None:
    if not root.exists():
        return
    for p in list(root.rglob("*")):
        if p.is_file() and p.suffix.lower() not in ALLOWED_GAME_EXTENSIONS:
            try:
                p.unlink()
            except Exception:
                pass


def _safe_extract_game_zip(zf, prefix: str, g_dir: Path) -> Tuple[int, List[str]]:
    g_root = g_dir.resolve()
    count = 0
    total_bytes = 0
    blocked: List[str] = []
    for member in zf.infolist():
        if member.is_dir() or not member.filename.startswith(prefix):
            continue
        rel = member.filename[len(prefix):].replace("\\", "/")
        if not rel or rel.startswith("/") or ":" in rel:
            blocked.append(member.filename)
            continue
        parts = [pt for pt in rel.split("/") if pt]
        if any(pt in (".", "..") for pt in parts):
            blocked.append(rel)
            continue
        ext = Path(rel).suffix.lower()
        if ext not in ALLOWED_GAME_EXTENSIONS:
            blocked.append(rel)
            continue
        if member.file_size > MAX_GAME_FILE_BYTES:
            blocked.append(rel)
            continue
        count += 1
        total_bytes += member.file_size
        if count > MAX_GAME_FILES or total_bytes > MAX_GAME_TOTAL_BYTES:
            raise ValueError("Game archive exceeds safety limits")
        dest = (g_root / Path(*parts)).resolve()
        if not dest.is_relative_to(g_root):
            blocked.append(rel)
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(zf.read(member.filename))
    return count, blocked

GWL_EXSTYLE = -20
WS_EX_APPWINDOW = 0x00040000
WS_EX_TOOLWINDOW = 0x00000080
SW_HIDE = 0
SW_SHOW = 5
SW_MAXIMIZE = 3
SW_RESTORE = 9


def _find_app_browser() -> Optional[str]:
    candidates = [
        shutil.which("msedge"),
        shutil.which("chrome"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    return None


def _find_coop_hwnd() -> int:
    if sys.platform != "win32":
        return 0
    user32 = ctypes.windll.user32
    found = [0]
    my_pid = os.getpid()

    @ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
    def _enum_cb(hwnd, _lparam):
        pid = ctypes.c_ulong(0)
        user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        if pid.value == my_pid:
            return True
        if not user32.IsWindowVisible(hwnd):
            return True
        length = user32.GetWindowTextLengthW(hwnd)
        if length > 0:
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            title = buf.value
            if title == "CO-OP" or title.startswith("CO-OP "):
                found[0] = hwnd
                return False
        return True

    user32.EnumWindows(_enum_cb, 0)
    return found[0]


def _focus_existing_coop_window() -> bool:
    """Bring an already open CO-OP window to the foreground if visible."""
    if sys.platform != "win32":
        return False
    hwnd = _find_coop_hwnd()
    if not hwnd:
        return False
    user32 = ctypes.windll.user32
    if user32.IsIconic(hwnd):
        user32.ShowWindow(hwnd, SW_RESTORE)
    user32.ShowWindow(hwnd, SW_SHOW)
    user32.SetForegroundWindow(hwnd)
    return True


_VK_MAP = {
    **{f"F{i}": 0x6F + i for i in range(1, 13)},
    **{chr(c): c for c in range(ord("A"), ord("Z") + 1)},
    **{str(d): ord(str(d)) for d in range(10)},
}
_HIDDEN_HWND = [0]


def _set_boss_hidden(hide: bool) -> None:
    if sys.platform != "win32":
        return
    user32 = ctypes.windll.user32
    hwnd = _find_coop_hwnd() or _HIDDEN_HWND[0]
    if not hwnd:
        return
    _HIDDEN_HWND[0] = hwnd
    style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
    if hide:
        style = (style & ~WS_EX_APPWINDOW) | WS_EX_TOOLWINDOW
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style)
        user32.ShowWindow(hwnd, SW_HIDE)
    else:
        style = (style & ~WS_EX_TOOLWINDOW) | WS_EX_APPWINDOW
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style)
        user32.ShowWindow(hwnd, SW_SHOW)
        user32.SetForegroundWindow(hwnd)


def _hotkey_listener() -> None:
    if sys.platform != "win32":
        return
    import time
    user32 = ctypes.windll.user32
    was_down = False
    while True:
        time.sleep(0.05)
        cfg = _load_json(SETTINGS_FILE, {})
        key_name = str(cfg.get("hide_key", "F9")).upper()
        vk = _VK_MAP.get(key_name, 0x78)
        down = bool(user32.GetAsyncKeyState(vk) & 0x8000)
        ctrl = bool(user32.GetAsyncKeyState(0x11) & 0x8000)
        if down and not was_down:
            if ctrl:
                _set_boss_hidden(False)
            else:
                coop_hwnd = _find_coop_hwnd()
                fg_hwnd = user32.GetForegroundWindow()
                if coop_hwnd and fg_hwnd and (fg_hwnd == coop_hwnd or user32.GetAncestor(fg_hwnd, 2) == coop_hwnd):
                    _set_boss_hidden(True)
        was_down = down


def _apply_window_mode(mode: Optional[str] = None, hide_taskbar: Optional[bool] = None) -> None:
    if sys.platform != "win32":
        return
    hwnd = _find_coop_hwnd()
    if not hwnd:
        return
    user32 = ctypes.windll.user32
    if mode == "fullscreen":
        user32.ShowWindow(hwnd, SW_MAXIMIZE)
    elif mode == "windowed":
        user32.ShowWindow(hwnd, SW_RESTORE)
    if hide_taskbar is not None:
        style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        if hide_taskbar:
            style = (style & ~WS_EX_APPWINDOW) | WS_EX_TOOLWINDOW
        else:
            style = (style & ~WS_EX_TOOLWINDOW) | WS_EX_APPWINDOW
        user32.ShowWindow(hwnd, SW_HIDE)
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style)
        user32.ShowWindow(hwnd, SW_SHOW)


_SANDBOX_SHIM = (
    "<script>"
    "(function(){"
    "var p=new URLSearchParams(location.search).get('player')||'Player';"
    "function lock(){document.querySelectorAll('input').forEach(function(i){"
    "var id=(i.id||'').toLowerCase(),ph=(i.placeholder||'').toLowerCase();"
    "var skip=id.indexOf('lobby')>=0||id.indexOf('room')>=0||id.indexOf('server')>=0||id.indexOf('chat')>=0||ph.indexOf('lobby')>=0||ph.indexOf('room')>=0||ph.indexOf('server')>=0||ph.indexOf('chat')>=0;"
    "var match=id.indexOf('nick')>=0||id.indexOf('pseudo')>=0||id.indexOf('playername')>=0||ph.indexOf('nick')>=0||ph.indexOf('pseudo')>=0||ph.indexOf('username')>=0||ph.indexOf('player name')>=0;"
    "if(!skip&&match){"
    "i.value=p;i.readOnly=true;i.dispatchEvent(new Event('input',{bubbles:true}));}});}"
    "document.addEventListener('DOMContentLoaded',lock);setTimeout(lock,250);"
    "window.addEventListener('keydown',function(e){"
    "if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();"
    "window.parent.postMessage({type:'coop_key',key:e.key,down:true},'http://127.0.0.1:54549');}});"
    "window.addEventListener('keyup',function(e){"
    "if(e.key==='Tab'){e.preventDefault();"
    "window.parent.postMessage({type:'coop_key',key:e.key,down:false},'http://127.0.0.1:54549');}});"
    "})();"
    "</script>"
)


class GameSandboxHandler(http.server.SimpleHTTPRequestHandler):
    """Isolated read-only static origin (127.0.0.1:54550) for sandboxed HTML5 games."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DOWNLOADS_DIR), **kwargs)

    def log_message(self, format, *args):
        pass

    def end_headers(self):
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self' 'unsafe-inline' blob: data:; connect-src 'none'; "
            "frame-ancestors http://127.0.0.1:54549; object-src 'none'; base-uri 'self'; form-action 'none';",
        )
        self.send_header(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=(), clipboard-read=(), clipboard-write=(), "
            "usb=(), serial=(), hid=(), bluetooth=(), payment=()",
        )
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def _reject(self, code: int, msg: str) -> None:
        self.send_error(code, msg)

    def _resolve_safe_path(self) -> Optional[Path]:
        raw_path = urllib.parse.urlparse(self.path).path
        rel = urllib.parse.unquote(raw_path).lstrip("/")
        if ".." in rel.split("/") or "\\" in rel:
            return None
        root = DOWNLOADS_DIR.resolve()
        target = (root / rel).resolve()
        if not target.is_relative_to(root):
            return None
        return target

    def do_GET(self):
        target = self._resolve_safe_path()
        if target is None:
            self._reject(403, "Forbidden")
            return
        if target.is_dir():
            target = target / "index.html"
        if target.suffix.lower() not in ALLOWED_GAME_EXTENSIONS:
            self._reject(403, "Forbidden file type")
            return
        if not target.exists() or not target.is_file():
            self._reject(404, "Not found")
            return
        if target.suffix.lower() in (".html", ".htm"):
            raw_html = target.read_bytes()
            text = raw_html.decode("utf-8", errors="replace")
            if "</body>" in text.lower():
                idx = text.lower().rfind("</body>")
                text = text[:idx] + _SANDBOX_SHIM + text[idx:]
            else:
                text = text + _SANDBOX_SHIM
            body = text.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def do_POST(self):
        self._reject(405, "Method Not Allowed")

    def do_PUT(self):
        self._reject(405, "Method Not Allowed")

    def do_DELETE(self):
        self._reject(405, "Method Not Allowed")


class AppHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def log_message(self, format, *args):
        pass

    def _has_valid_token(self, qs: Optional[Dict[str, List[str]]] = None, allow_query: bool = False) -> bool:
        hdr = self.headers.get("X-COOP-Token", "")
        if hdr and hmac.compare_digest(hdr, SESSION_TOKEN):
            return True
        if allow_query and qs:
            qt = (qs.get("token") or [""])[0]
            if qt and hmac.compare_digest(qt, SESSION_TOKEN):
                return True
        return False

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)
        if path.startswith("/api/"):
            if not self._has_valid_token():
                self.send_error(403, "Forbidden")
                return
        else:
            if path in ("/", "/main.html"):
                body = HTML_PATH.read_text(encoding="utf-8").replace("__COOP_SESSION_TOKEN__", SESSION_TOKEN).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.send_header("X-Content-Type-Options", "nosniff")
                self.end_headers()
                self.wfile.write(body)
                return
            m = re.fullmatch(r"/downloads/([a-zA-Z0-9_-]+)/(banner|icon)\.png", path)
            if m:
                asset = (DOWNLOADS_DIR / m.group(1) / f"{m.group(2)}.png").resolve()
                if asset.is_relative_to(DOWNLOADS_DIR.resolve()) and asset.is_file():
                    data_bytes = asset.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "image/png")
                    self.send_header("Content-Length", str(len(data_bytes)))
                    self.send_header("X-Content-Type-Options", "nosniff")
                    self.end_headers()
                    self.wfile.write(data_bytes)
                    return
                self.send_error(404, "Not Found")
                return
            self.send_error(403, "Forbidden")
            return
        if path == "/api/coop/context":
            acc = _load_json(ACCOUNT_FILE, None)
            settings = {**DEFAULT_SETTINGS, **_load_json(SETTINGS_FILE, {})}
            lang = settings.get("language", "en")
            if lang not in ALLOWED_LANGUAGES:
                lang = "en"
            gs = _load_json(GAME_SETTINGS_FILE, {})
            payload = {
                "ok": True,
                "account": acc,
                "player": acc,
                "language": lang,
                "theme": _get_theme_palette(bool(settings.get("dark_mode", False))),
                "game_settings": gs,
                "api_version": _get_local_version(),
            }
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode("utf-8"))
            return
        if path == "/api/coop/lobbies":
            gid = (qs.get("game") or [""])[0].strip()
            lobbies = _load_lobbies()
            if gid:
                lobbies = [l for l in lobbies if not l.get("game") or l.get("game") == gid]
            payload = {"ok": True, "lobbies": lobbies}
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode("utf-8"))
            return
        if path == "/api/coop/ai/models":
            payload = ai_service.list_models(MODELS_DIR)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode("utf-8"))
            return
        if path == "/api/coop/messages":
            payload = {"ok": True, "messages": COOP_BUS_MESSAGES[-50:]}
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode("utf-8"))
            return
        if path == "/api/state":
            acc = _load_json(ACCOUNT_FILE, None)
            settings = {**DEFAULT_SETTINGS, **_load_json(SETTINGS_FILE, {})}
            if settings.get("language") not in ALLOWED_LANGUAGES:
                settings["language"] = "en"
            games = _scan_repos()
            downloaded_folders = [g.get("folder") or g["id"] for g in games if _is_game_downloaded(g.get("folder") or g["id"])]
            _save_json(DOWNLOADED_FILE, downloaded_folders)
            downloaded = [g["id"] for g in games if _is_game_downloaded(g.get("folder") or g["id"])]
            local_ver = _get_local_version()
            remote_ver = _fetch_remote_version(local_ver)
            online = [acc["name"]] if acc and acc.get("name") else []
            payload = {
                "account": acc,
                "settings": settings,
                "games": games,
                "online": online,
                "lobbies": _load_lobbies(),
                "game_counts": ACTIVE_GAME_PLAYERS,
                "downloaded": downloaded,
                "game_settings": _load_json(GAME_SETTINGS_FILE, {}),
                "highscores": _load_json(HIGHSCORES_FILE, {}),
                "economy": _load_json(ECONOMY_FILE, {"balance": 100, "currency": "CO-OP Coins"}),
                "local_version": local_ver,
                "remote_version": remote_ver,
                "update_required": remote_ver != local_ver,
            }
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode("utf-8"))
            return
        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        if path in ("/api/shutdown", "/api/reopen"):
            sd_hdr = self.headers.get("X-COOP-Shutdown", "")
            if not (self._has_valid_token() or (sd_hdr and hmac.compare_digest(sd_hdr, SHUTDOWN_TOKEN))):
                self.send_error(403, "Forbidden")
                return
        elif path == "/api/leave":
            if not self._has_valid_token(qs=qs, allow_query=True):
                self.send_error(403, "Forbidden")
                return
        else:
            if not self._has_valid_token():
                self.send_error(403, "Forbidden")
                return

        length = int(self.headers.get("Content-Length", "0"))
        max_len = MAX_ACCOUNT_BODY_BYTES if path == "/api/account" else MAX_API_BODY_BYTES
        if length > max_len:
            self.send_error(413, "Payload Too Large")
            return
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception:
            data = {}

        resp = {"ok": True}
        if path == "/api/coop/send":
            COOP_BUS_MESSAGES.append(data)
            if len(COOP_BUS_MESSAGES) > 200:
                del COOP_BUS_MESSAGES[:-200]
            resp = {"ok": True}
        elif path == "/api/coop/chat/send":
            gid = str(data.get("game", "")).strip()
            sid = str(data.get("session_id", "")).strip()
            ch = str(data.get("channel") or "default").strip()
            text = str(data.get("text", "")).strip()
            if not gid or not sid or not text:
                resp = {"ok": False, "error": "Missing game, session_id, or text"}
            else:
                acc = _load_json(ACCOUNT_FILE, {}) or {}
                sender = str(acc.get("name") or "Player")
                key = _chat_channel_key(gid, sid, ch)
                msg = _append_chat_message(key, sender, text, is_ai=False)
                resp = {"ok": True, "message": msg, "session_id": sid}
        elif path == "/api/coop/chat/history":
            gid = str(data.get("game", "")).strip()
            sid = str(data.get("session_id", "")).strip()
            ch = str(data.get("channel") or "default").strip()
            since_id = int(data.get("since_id") or 0)
            if not gid or not sid:
                resp = {"ok": False, "error": "Missing game or session_id", "messages": []}
            else:
                key = _chat_channel_key(gid, sid, ch)
                with _CHAT_LOCK:
                    msgs = [dict(m) for m in CHAT_CHANNELS.get(key, []) if m["id"] > since_id]
                resp = {"ok": True, "messages": msgs, "session_id": sid}
        elif path == "/api/coop/chat/ai":
            gid = str(data.get("game", "")).strip()
            sid = str(data.get("session_id", "")).strip()
            ch = str(data.get("channel") or "default").strip()
            prompt = str(data.get("prompt", "")).strip()
            if not gid or not sid or not prompt:
                resp = {"ok": False, "error": "Missing game, session_id, or prompt"}
            else:
                key = _chat_channel_key(gid, sid, ch)
                acc = _load_json(ACCOUNT_FILE, {}) or {}
                player_name = str(acc.get("name") or "Player")
                with _CHAT_LOCK:
                    prior = list(CHAT_CHANNELS.get(key, []))[-12:]
                history = [
                    {"role": "assistant" if m.get("is_ai") else "user", "content": m.get("text", "")}
                    for m in prior if m.get("text")
                ]
                if data.get("record_user", True):
                    _append_chat_message(key, player_name, prompt, is_ai=False)
                settings = {**DEFAULT_SETTINGS, **_load_json(SETTINGS_FILE, {})}
                lang = settings.get("language", "en")
                if lang not in ALLOWED_LANGUAGES:
                    lang = "en"
                restr = dict(data.get("restrictions") or {})
                if "language" not in restr:
                    restr["language"] = lang
                ai_res = ai_service.chat(
                    model_id=str(data.get("model", "0.6B")),
                    prompt=prompt,
                    system_prompt=str(data.get("system_prompt", "")),
                    prompt_prefix=str(data.get("prompt_prefix", "")),
                    history=history,
                    restrictions=restr,
                    models_dir=MODELS_DIR,
                )
                ai_msg = _append_chat_message(key, "AI", ai_res.get("reply", ""), is_ai=True)
                resp = {
                    "ok": True,
                    "label": "AI",
                    "reply": ai_res.get("reply", ""),
                    "message": ai_msg,
                    "session_id": sid,
                }
        elif path == "/api/coop/chat/clear":
            gid = str(data.get("game", "")).strip()
            sid = str(data.get("session_id", "")).strip()
            ch = str(data.get("channel") or "default").strip()
            if gid and sid:
                key = _chat_channel_key(gid, sid, ch)
                with _CHAT_LOCK:
                    CHAT_CHANNELS.pop(key, None)
            resp = {"ok": True}
        elif self.path == "/api/coop/data/get":
            gid = str(data.get("game", ""))
            key = str(data.get("key", "")).strip()
            store, tampered = _load_game_data(gid)
            val = store.get(key) if key else store
            resp = {"ok": True, "data": val, "tampered": tampered}
        elif self.path == "/api/coop/data/set":
            gid = str(data.get("game", ""))
            key = str(data.get("key", "")).strip()
            if not key:
                resp = {"ok": False, "error": "Missing key"}
            else:
                store, _ = _load_game_data(gid)
                store[key] = data.get("value")
                _save_game_data(gid, store)
                resp = {"ok": True}
        elif self.path == "/api/coop/data/delete":
            gid = str(data.get("game", ""))
            key = str(data.get("key", "")).strip()
            store, _ = _load_game_data(gid)
            if key in store:
                del store[key]
                _save_game_data(gid, store)
            resp = {"ok": True}
        elif self.path == "/api/coop/lobby/create":
            import random
            acc = _load_json(ACCOUNT_FILE, {}) or {}
            player_name = str(acc.get("name") or "Player")
            lobbies = _load_lobbies()
            lid = f"COOP-{random.randint(1000, 9999)}"
            lobby = {
                "id": lid,
                "game": str(data.get("game", "")).strip(),
                "name": str(data.get("name") or f"{player_name}'s Lobby").strip()[:40],
                "host": player_name,
                "members": [player_name],
                "players": 1,
                "max": max(2, min(32, int(data.get("max") or 8))),
            }
            lobbies.append(lobby)
            _save_lobbies(lobbies)
            resp = {"ok": True, "lobby": lobby, "lobbies": lobbies}
        elif self.path == "/api/coop/lobby/join":
            acc = _load_json(ACCOUNT_FILE, {}) or {}
            player_name = str(acc.get("name") or "Player")
            lid = str(data.get("lobby_id", "")).strip()
            lobbies = _load_lobbies()
            target = next((l for l in lobbies if l.get("id") == lid), None)
            if not target:
                resp = {"ok": False, "error": "Lobby not found"}
            else:
                members = list(target.get("members") or [])
                if player_name not in members:
                    if len(members) >= int(target.get("max", 8)):
                        resp = {"ok": False, "error": "Lobby is full"}
                    else:
                        members.append(player_name)
                        target["members"] = members
                        target["players"] = len(members)
                        _save_lobbies(lobbies)
                        resp = {"ok": True, "lobby": target, "lobbies": lobbies}
                else:
                    resp = {"ok": True, "lobby": target, "lobbies": lobbies}
        elif self.path == "/api/coop/lobby/rename":
            lid = str(data.get("lobby_id", "")).strip()
            new_name = str(data.get("name", "")).strip()[:40]
            lobbies = _load_lobbies()
            target = next((l for l in lobbies if l.get("id") == lid), None)
            if not target or not new_name:
                resp = {"ok": False, "error": "Invalid lobby or name"}
            else:
                target["name"] = new_name
                _save_lobbies(lobbies)
                resp = {"ok": True, "lobby": target, "lobbies": lobbies}
        elif self.path == "/api/coop/lobby/leave":
            acc = _load_json(ACCOUNT_FILE, {}) or {}
            player_name = str(acc.get("name") or "Player")
            lid = str(data.get("lobby_id", "")).strip()
            lobbies = _load_lobbies()
            new_lobbies = []
            for l in lobbies:
                if lid and l.get("id") != lid:
                    new_lobbies.append(l)
                    continue
                members = [m for m in (l.get("members") or []) if m != player_name]
                l["members"] = members
                l["players"] = len(members)
                if members or l.get("host") == "CO-OP":
                    if members and l.get("host") == player_name:
                        l["host"] = members[0]
                    new_lobbies.append(l)
            _save_lobbies(new_lobbies)
            resp = {"ok": True, "lobbies": new_lobbies}
        elif self.path == "/api/coop/ai/chat":
            settings = {**DEFAULT_SETTINGS, **_load_json(SETTINGS_FILE, {})}
            lang = settings.get("language", "en")
            if lang not in ALLOWED_LANGUAGES:
                lang = "en"
            restr = dict(data.get("restrictions") or {})
            if "language" not in restr:
                restr["language"] = lang
            resp = ai_service.chat(
                model_id=str(data.get("model", "0.6B")),
                prompt=str(data.get("prompt", "")),
                system_prompt=str(data.get("system_prompt", "")),
                prompt_prefix=str(data.get("prompt_prefix", "")),
                history=data.get("history"),
                restrictions=restr,
                models_dir=MODELS_DIR,
            )
        elif self.path == "/api/economy":
            econ = _load_json(ECONOMY_FILE, {"balance": 100, "currency": "CO-OP Coins"})
            amt = int(data.get("amount", 0))
            action = data.get("action", "grant")
            if action == "spend":
                if econ["balance"] >= amt:
                    econ["balance"] -= amt
                    _save_json(ECONOMY_FILE, econ)
                    resp = {"ok": True, "economy": econ}
                else:
                    resp = {"ok": False, "error": "Insufficient balance", "economy": econ}
            else:
                econ["balance"] += amt
                _save_json(ECONOMY_FILE, econ)
                resp = {"ok": True, "economy": econ}
        elif self.path == "/api/ads/event":
            ad_file = DATA_DIR / "ad_stats.json"
            stats = _load_json(ad_file, {"impressions": 0, "clicks": 0})
            ev = data.get("type", "impression")
            if ev == "click":
                stats["clicks"] = stats.get("clicks", 0) + 1
            else:
                stats["impressions"] = stats.get("impressions", 0) + 1
            _save_json(ad_file, stats)
            resp = {"ok": True, "stats": stats}
        elif self.path == "/api/shutdown":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"ok":true}')

            def _do_exit():
                _close_servers_and_mutex()
                _close_coop_windows()
                os._exit(0)

            threading.Thread(target=_do_exit, daemon=True).start()
            return
        elif path == "/api/reopen":
            if _HIDDEN_HWND[0]:
                _set_boss_hidden(False)
            elif not _focus_existing_coop_window():
                _open_app_window(54549)
            resp = {"ok": True, "reopened": True}
        elif path == "/api/update":
            try:
                remote_ver = _fetch_remote_version(_get_local_version())
                exe_bytes = _download_latest_exe()

                target_exe = Path(sys.executable).resolve() if IS_FROZEN else (BASE_DIR.parent / "dist" / "CO-OP.exe")
                target_exe.parent.mkdir(parents=True, exist_ok=True)
                if IS_FROZEN:
                    new_exe = target_exe.with_suffix(".exe.new")
                    new_exe.write_bytes(exe_bytes)
                    VERSION_FILE.unlink(missing_ok=True)
                    body = json.dumps({"ok": True, "version": remote_ver, "restarting": True}).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    self.wfile.flush()

                    def _swap_and_restart():
                        time.sleep(0.35)
                        old_pid = os.getpid()
                        _close_servers_and_mutex()
                        _close_coop_windows()
                        ps_new = str(new_exe).replace("'", "''")
                        ps_tgt = str(target_exe).replace("'", "''")
                        ps_cmd = (
                            f"$src='{ps_new}'; $dst='{ps_tgt}'; $oldPid={old_pid}; "
                            "for($i=0;$i -lt 30;$i++){ if(-not (Get-Process -Id $oldPid -ErrorAction SilentlyContinue)){ break }; Start-Sleep -Milliseconds 150 }; "
                            "$moved=$false; "
                            "for($i=0;$i -lt 30;$i++){ "
                            "try{ Move-Item -LiteralPath $src -Destination $dst -Force -ErrorAction Stop; $moved=$true; break }catch{ Start-Sleep -Milliseconds 250 } "
                            "}; "
                            "if($moved -and -not (Get-Process -Name 'CO-OP' -ErrorAction SilentlyContinue)){ Start-Process -FilePath $dst }"
                        )
                        subprocess.Popen(
                            ["powershell.exe", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps_cmd],
                            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000),
                        )
                        os._exit(0)

                    threading.Thread(target=_swap_and_restart, daemon=True).start()
                    return
                else:
                    target_exe.write_bytes(exe_bytes)
                    VERSION_FILE.write_text(remote_ver + "\n", encoding="utf-8")
                    resp = {"ok": True, "version": remote_ver, "exe_path": str(target_exe)}
            except Exception as exc:
                resp = {"ok": False, "error": str(exc)}
        elif self.path == "/api/game_settings":
            cur = _load_json(GAME_SETTINGS_FILE, {})
            gid = str(data.get("game", "snake"))
            cur[gid] = {
                "bots_enabled": bool(data.get("bots_enabled", True)),
                "bot_count": int(data.get("bot_count", 2)),
                "bot_difficulty": str(data.get("bot_difficulty", "medium")),
            }
            _save_json(GAME_SETTINGS_FILE, cur)
            resp = {"ok": True, "game_settings": cur}
        elif self.path == "/api/highscore":
            cur = _load_json(HIGHSCORES_FILE, {})
            gid = str(data.get("game", "snake"))
            score = int(data.get("score", 0))
            if score > cur.get(gid, 0):
                cur[gid] = score
                _save_json(HIGHSCORES_FILE, cur)
            resp = {"ok": True, "highscores": cur}
        elif self.path == "/api/download":
            import io
            import zipfile
            game_id = str(data.get("game", ""))
            folder = str(data.get("folder") or game_id)
            settings = {**DEFAULT_SETTINGS, **_load_json(SETTINGS_FILE, {})}
            max_dl = max(1, int(settings.get("max_downloaded_games", 5)))
            dl_folders = [f for f in _load_json(DOWNLOADED_FILE, []) if _is_game_downloaded(f)]
            g_dir = DOWNLOADS_DIR / folder
            if not _is_game_downloaded(folder):
                while len(dl_folders) >= max_dl:
                    oldest = dl_folders.pop(0)
                    old_dir = DOWNLOADS_DIR / oldest
                    if old_dir.exists():
                        shutil.rmtree(old_dir, ignore_errors=True)
                g_dir.mkdir(parents=True, exist_ok=True)
                repo = str(data.get("repo", "voutebison2-ux/Games"))
                extracted = False
                for branch in ("main", "master"):
                    zip_url = f"https://github.com/{repo}/archive/refs/heads/{branch}.zip"
                    try:
                        req = urllib.request.Request(zip_url, headers={"User-Agent": "CO-OP-Platform"})
                        with urllib.request.urlopen(req, timeout=20.0) as zr:
                            zbytes = zr.read()
                        with zipfile.ZipFile(io.BytesIO(zbytes)) as zf:
                            names = zf.namelist()
                            top = names[0].split("/")[0] if names else ""
                            prefix = f"{top}/Games/{folder}/" if top else f"Games/{folder}/"
                            _safe_extract_game_zip(zf, prefix, g_dir)
                        if _is_game_downloaded(folder):
                            extracted = True
                            break
                    except Exception:
                        continue
                if not extracted or not _is_game_downloaded(folder):
                    resp = {"ok": False, "error": "Failed to download game files."}
                else:
                    if folder not in dl_folders:
                        dl_folders.append(folder)
                    _save_json(DOWNLOADED_FILE, dl_folders)
                    resp = {"ok": True, "downloaded": [game_id], "folder": folder}
            else:
                if folder not in dl_folders:
                    dl_folders.append(folder)
                _save_json(DOWNLOADED_FILE, dl_folders)
                resp = {"ok": True, "downloaded": [game_id], "folder": folder}
        elif self.path == "/api/launch":
            game_id = str(data.get("game", ""))
            folder = str(data.get("folder") or game_id)
            for k in ACTIVE_GAME_PLAYERS:
                ACTIVE_GAME_PLAYERS[k] = 0
            ACTIVE_GAME_PLAYERS[game_id] = 1
            friends = set(f.lower() for f in _load_json(DATA_DIR / "friends.json", []))
            servers = _load_json(DATA_DIR / "servers.json", [])
            game_servers = [s for s in servers if s.get("game") == game_id and s.get("players", 0) < s.get("max", 8)]
            friend_srv = next((s for s in game_servers if any(p.lower() in friends for p in s.get("members", []))), None)
            if friend_srv:
                chosen = friend_srv
                reason = "Joined friend's server"
            elif game_servers:
                chosen = max(game_servers, key=lambda s: s.get("players", 0))
                reason = "Joined fullest server"
            else:
                import random
                chosen = {"id": f"COOP-{random.randint(1000, 9999)}", "game": game_id, "players": 1, "max": 8}
                reason = "Created new server"

            acc = _load_json(ACCOUNT_FILE, {}) or {}
            player_name = str(acc.get("name") or "Player")
            settings = {**DEFAULT_SETTINGS, **_load_json(SETTINGS_FILE, {})}
            lang = settings.get("language", "en")
            if lang not in ALLOWED_LANGUAGES:
                lang = "en"
            theme_pal = _get_theme_palette(bool(settings.get("dark_mode", False)))
            g_dir = DOWNLOADS_DIR / folder
            launch_url = ""
            if (g_dir / "game" / "index.html").exists():
                launch_url = f"http://127.0.0.1:{GAME_PORT}/{folder}/game/index.html"
            elif (g_dir / "index.html").exists():
                launch_url = f"http://127.0.0.1:{GAME_PORT}/{folder}/index.html"

            session_id = str(data.get("session_id") or f"{chosen['id']}-{secrets.token_hex(4)}")
            if not launch_url:
                ACTIVE_GAME_PLAYERS[game_id] = 0
                resp = {"ok": False, "error": "Game has no safe HTML5 entry point."}
            else:
                resp = {
                    "ok": True,
                    "game": game_id,
                    "folder": folder,
                    "lobby": chosen["id"],
                    "session_id": session_id,
                    "reason": reason,
                    "launch_url": launch_url,
                    "language": lang,
                    "theme": theme_pal,
                    "player": {"name": player_name, "image": acc.get("image", ""), "description": acc.get("description", "")},
                }
        elif path == "/api/leave":
            game_id = str(data.get("game", "")).strip()
            if game_id:
                ACTIVE_GAME_PLAYERS[game_id] = max(0, ACTIVE_GAME_PLAYERS.get(game_id, 0) - 1)
            else:
                for k in ACTIVE_GAME_PLAYERS:
                    ACTIVE_GAME_PLAYERS[k] = 0
            resp = {"ok": True, "game_counts": ACTIVE_GAME_PLAYERS}
        elif self.path == "/api/settings":
            cur = {**DEFAULT_SETTINGS, **_load_json(SETTINGS_FILE, {})}
            cur.update({k: v for k, v in data.items() if k in DEFAULT_SETTINGS})
            if cur.get("language") not in ALLOWED_LANGUAGES:
                cur["language"] = "en"
            _save_json(SETTINGS_FILE, cur)
            if "window_mode" in data or "hide_taskbar" in data:
                _apply_window_mode(mode=data.get("window_mode"), hide_taskbar=data.get("hide_taskbar"))
            resp = {"ok": True, "settings": cur}
        elif self.path == "/api/window":
            _apply_window_mode(mode=data.get("mode"), hide_taskbar=data.get("hide_taskbar"))
        elif self.path == "/api/account":
            name = str(data.get("name", "")).strip()
            desc = str(data.get("description", "")).strip()
            img = str(data.get("image", "😎")).strip() or "😎"
            cur = _load_json(ACCOUNT_FILE, None)
            used = _load_json(USED_NAMES_FILE, [])
            cur_name = (cur.get("name") or "").lower() if cur else ""
            if not name:
                resp = {"ok": False, "error": "Name cannot be empty."}
            elif name.lower() != cur_name and any(u.lower() == name.lower() for u in used):
                resp = {"ok": False, "error": "That name is already taken."}
            else:
                if cur_name and cur_name != name.lower():
                    used = [u for u in used if u.lower() != cur_name]
                if not any(u.lower() == name.lower() for u in used):
                    used.append(name)
                _save_json(USED_NAMES_FILE, used)
                acc = {"name": name, "description": desc, "image": img}
                _save_json(ACCOUNT_FILE, acc)
                resp = {"ok": True, "account": acc}

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(resp).encode("utf-8"))


def _open_app_window(port: int) -> None:
    url = f"http://127.0.0.1:{port}/main.html"
    browser = _find_app_browser()
    if browser:
        profile_dir = str(DATA_DIR / "browser_profile")
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        _APP_PROC[0] = subprocess.Popen([
            browser,
            f"--app={url}",
            f"--user-data-dir={profile_dir}",
            "--window-size=1120,680",
        ])
    else:
        import webbrowser
        webbrowser.open(url)


def _show_splash():
    try:
        import tkinter as tk
        sp = tk.Tk()
        sp.overrideredirect(True)
        sp.attributes("-topmost", True)
        w, h = 240, 100
        sw, sh = sp.winfo_screenwidth(), sp.winfo_screenheight()
        sp.geometry(f"{w}x{h}+{(sw-w)//2}+{(sh-h)//2}")
        sp.configure(bg="#121215")
        tk.Label(sp, text="CO-OP", fg="#ffffff", bg="#121215", font=("Segoe UI", 16, "bold")).pack(pady=(18, 2))
        tk.Label(sp, text="Loading...", fg="#9898a2", bg="#121215", font=("Segoe UI", 10)).pack()
        sp.update()
        return sp
    except Exception:
        return None


def _download_latest_exe() -> bytes:
    """Fetch the latest CO-OP.exe binary from GitHub, trying raw URLs and Contents API fallback."""
    direct_urls = (
        "https://github.com/voutebison2-ux/Games/raw/main/release/CO-OP.exe",
        "https://raw.githubusercontent.com/voutebison2-ux/Games/main/release/CO-OP.exe",
    )
    last_err: Optional[Exception] = None
    for url in direct_urls:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "CO-OP-Platform"})
            with urllib.request.urlopen(req, timeout=60.0) as xr:
                exe_bytes = xr.read()
            if len(exe_bytes) >= 65536 and exe_bytes.startswith(b"MZ"):
                return exe_bytes
            last_err = ValueError("Downloaded update is not a valid CO-OP.exe binary")
        except Exception as exc:
            last_err = exc

    api_url = "https://api.github.com/repos/voutebison2-ux/Games/contents/release/CO-OP.exe"
    try:
        req = urllib.request.Request(api_url, headers={"User-Agent": "CO-OP-Platform"})
        with urllib.request.urlopen(req, timeout=20.0) as ar:
            meta = json.loads(ar.read().decode("utf-8"))
        dl_url = meta.get("download_url") if isinstance(meta, dict) else None
        if dl_url:
            req2 = urllib.request.Request(str(dl_url), headers={"User-Agent": "CO-OP-Platform"})
            with urllib.request.urlopen(req2, timeout=60.0) as xr:
                exe_bytes = xr.read()
            if len(exe_bytes) >= 65536 and exe_bytes.startswith(b"MZ"):
                return exe_bytes
            last_err = ValueError("Downloaded update is not a valid CO-OP.exe binary")
    except Exception as exc:
        last_err = exc

    if last_err is not None:
        raise last_err
    raise RuntimeError("Failed to download CO-OP.exe")


def _collect_shutdown_tokens() -> List[str]:
    tokens: List[str] = []
    state = _read_instance_state()
    st_tok = str(state.get("shutdown_token") or "").strip()
    if st_tok:
        tokens.append(st_tok)
    try:
        if SHUTDOWN_TOKEN_FILE.exists():
            ft = SHUTDOWN_TOKEN_FILE.read_text(encoding="utf-8").strip()
            if ft and ft not in tokens:
                tokens.append(ft)
    except Exception:
        pass
    if not tokens:
        tokens.append("")
    return tokens


def _post_local_control(port: int, endpoint: str) -> bool:
    for tok in _collect_shutdown_tokens():
        try:
            req = urllib.request.Request(
                f"http://127.0.0.1:{port}{endpoint}",
                data=b"{}",
                headers={"X-COOP-Shutdown": tok},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=1.5) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            continue
    return False


def _send_local_shutdown(port: int) -> None:
    _post_local_control(port, "/api/shutdown")


def _send_local_reopen(port: int) -> bool:
    """Ask an already running background CO-OP service to focus or reopen its window."""
    return _post_local_control(port, "/api/reopen")


def _terminate_existing_instance(port: int) -> None:
    """Gracefully shut down any running CO-OP instance and fall back to terminating its PID if needed."""
    _close_coop_windows()
    _send_local_shutdown(port)
    for _ in range(12):
        time.sleep(0.1)
        _m, still_held = _acquire_mutex()
        if not still_held and not _find_listening_pids_win32((port, GAME_PORT)):
            return

    pids: List[int] = []
    state_pid = _read_instance_state().get("pid")
    if isinstance(state_pid, int) and state_pid > 0:
        pids.append(state_pid)
    for lpid in _find_listening_pids_win32((port, GAME_PORT)):
        if lpid not in pids:
            pids.append(lpid)
    for pid in pids:
        _terminate_pid_win32(pid)

    for _ in range(25):
        time.sleep(0.1)
        _m, still_held = _acquire_mutex()
        if not still_held and not _find_listening_pids_win32((port, GAME_PORT)):
            return


def main() -> None:
    PORT = 54549
    startup_ts = time.time()
    user_confirmed = False
    _mutex, already_exists = _acquire_mutex()
    if already_exists:
        state = _read_instance_state()
        started_at = float(state.get("started_at") or 0.0)
        if started_at > 0 and (time.time() - started_at) < DUPLICATE_LAUNCH_GRACE_SEC:
            if not _focus_existing_coop_window():
                _send_local_reopen(PORT)
            return
        if not _find_coop_hwnd() and state.get("version") == _get_local_version():
            if _send_local_reopen(PORT):
                return
        if sys.platform == "win32":
            res = ctypes.windll.user32.MessageBoxW(
                0,
                "Another instance of CO-OP is already open.\nDo you want to terminate it and open a new instance?",
                "CO-OP",
                0x04 | 0x20 | 0x40000,  # MB_YESNO | MB_ICONQUESTION | MB_TOPMOST
            )
            if res != 6:  # IDYES
                _focus_existing_coop_window()
                return
            user_confirmed = True
        _terminate_existing_instance(PORT)

    _write_instance_state(started_at=startup_ts)
    splash = _show_splash()
    try:
        server = _bind_server_with_retry(PORT, AppHandler, retries=15, delay=0.15)
    except OSError:
        if splash:
            splash.destroy()
            splash = None
        state = _read_instance_state()
        started_at = float(state.get("started_at") or 0.0)
        if not user_confirmed and started_at > 0 and (time.time() - started_at) < DUPLICATE_LAUNCH_GRACE_SEC:
            if not _focus_existing_coop_window():
                _send_local_reopen(PORT)
            return
        if sys.platform == "win32" and not user_confirmed:
            res = ctypes.windll.user32.MessageBoxW(
                0,
                "Another instance of CO-OP is already open.\nDo you want to terminate it and open a new instance?",
                "CO-OP",
                0x04 | 0x20 | 0x40000,
            )
            if res != 6:
                _focus_existing_coop_window()
                return
        _terminate_existing_instance(PORT)
        splash = _show_splash()
        server = _bind_server_with_retry(PORT, AppHandler, retries=25, delay=0.15)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    SHUTDOWN_TOKEN_FILE.write_text(SHUTDOWN_TOKEN, encoding="utf-8")
    _write_instance_state(started_at=startup_ts)
    _cleanup_blocked_files(DOWNLOADS_DIR)
    sandbox_server = _bind_server_with_retry(GAME_PORT, GameSandboxHandler, retries=25, delay=0.15)
    _SERVERS[:] = [server, sandbox_server]

    threading.Thread(target=server.serve_forever, daemon=True).start()
    threading.Thread(target=sandbox_server.serve_forever, daemon=True).start()
    threading.Thread(target=_hotkey_listener, daemon=True).start()
    _open_app_window(PORT)
    if splash:
        splash.after(1200, splash.destroy)
        splash.mainloop()
    # Keep background service alive after window closes for fast restart & data persistence
    threading.Event().wait()


if __name__ == "__main__":
    multiprocessing.freeze_support()
    main()
