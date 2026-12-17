from __future__ import annotations

import argparse
import ctypes
from ctypes import wintypes
import json
import math
import os
from pathlib import Path
import sys
import threading
import time
import tkinter as tk

from PIL import Image, ImageTk

MIN_LOCK_SECONDS = 1.0
MAX_LOCK_SECONDS = 10.0
DEFAULT_LOCK_SECONDS = 5.0

WH_KEYBOARD_LL = 13
WM_KEYDOWN = 0x0100
WM_KEYUP = 0x0101
WM_SYSKEYDOWN = 0x0104
WM_SYSKEYUP = 0x0105
LLKHF_ALTDOWN = 0x20

VK_TAB = 0x09
VK_ESCAPE = 0x1B
VK_SPACE = 0x20
VK_LWIN = 0x5B
VK_RWIN = 0x5C
VK_F4 = 0x73
VK_MENU = 0x12
VK_LMENU = 0xA4
VK_RMENU = 0xA5
VK_CONTROL = 0x11
VK_LCONTROL = 0xA2
VK_RCONTROL = 0xA3

BLOCKED_ALWAYS_VKS = frozenset({
    VK_TAB,
    VK_F4,
    VK_ESCAPE,
    VK_LWIN,
    VK_RWIN,
    VK_MENU,
    VK_LMENU,
    VK_RMENU,
})

SM_CXSCREEN = 0
SM_CYSCREEN = 1
SM_XVIRTUALSCREEN = 76
SM_YVIRTUALSCREEN = 77
SM_CXVIRTUALSCREEN = 78
SM_CYVIRTUALSCREEN = 79
HWND_TOPMOST = -1
SWP_NOMOVE = 0x0002
SWP_NOSIZE = 0x0001
SWP_SHOWWINDOW = 0x0040


def clamp_duration(seconds: float) -> float:
    """Strictly clamp punishment duration into [1.0, 10.0] seconds."""
    try:
        val = float(seconds)
    except (TypeError, ValueError):
        return DEFAULT_LOCK_SECONDS
    if not math.isfinite(val):
        return DEFAULT_LOCK_SECONDS
    return max(MIN_LOCK_SECONDS, min(MAX_LOCK_SECONDS, val))


def should_block_key(vk_code: int, flags: int, ctrl_down: bool = False) -> bool:
    """Return True if a low-level keyboard hook event should be swallowed while locked."""
    if vk_code in BLOCKED_ALWAYS_VKS:
        return True
    if vk_code == VK_SPACE and (flags & LLKHF_ALTDOWN):
        return True
    if ctrl_down and vk_code in (VK_ESCAPE, VK_TAB, VK_F4):
        return True
    return False


if sys.platform == "win32":
    LRESULT = ctypes.c_ssize_t
    WPARAM = ctypes.c_size_t
    LPARAM = ctypes.c_ssize_t
    HHOOK = ctypes.c_void_p
    HINSTANCE = ctypes.c_void_p
    HWND = ctypes.c_void_p
    HOOKPROC = ctypes.WINFUNCTYPE(LRESULT, ctypes.c_int, WPARAM, LPARAM)

    class KBDLLHOOKSTRUCT(ctypes.Structure):
        _fields_ = [
            ("vkCode", wintypes.DWORD),
            ("scanCode", wintypes.DWORD),
            ("flags", wintypes.DWORD),
            ("time", wintypes.DWORD),
            ("dwExtraInfo", ctypes.c_size_t),
        ]


def _set_dpi_aware() -> None:
    if sys.platform != "win32":
        return
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)
    except Exception:
        try:
            ctypes.windll.user32.SetProcessDPIAware()
        except Exception:
            pass


def run_lock_overlay(image_path: Path, duration_sec: float, *, delete_after: bool = False) -> None:
    """Display an undecorated topmost fullscreen image locked against Alt+Tab/Alt+F4 for up to 10s."""
    if sys.platform != "win32":
        raise RuntimeError("Native lock overlay requires Windows")

    clamped = clamp_duration(duration_sec)
    _set_dpi_aware()

    user32 = ctypes.windll.user32
    kernel32 = ctypes.windll.kernel32

    user32.SetWindowsHookExW.argtypes = [ctypes.c_int, HOOKPROC, HINSTANCE, wintypes.DWORD]
    user32.SetWindowsHookExW.restype = HHOOK
    user32.CallNextHookEx.argtypes = [HHOOK, ctypes.c_int, WPARAM, LPARAM]
    user32.CallNextHookEx.restype = LRESULT
    user32.UnhookWindowsHookEx.argtypes = [HHOOK]
    user32.UnhookWindowsHookEx.restype = wintypes.BOOL
    user32.GetAsyncKeyState.argtypes = [ctypes.c_int]
    user32.GetAsyncKeyState.restype = ctypes.c_short
    user32.SetWindowPos.argtypes = [HWND, HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_uint]
    user32.SetWindowPos.restype = wintypes.BOOL
    user32.SetForegroundWindow.argtypes = [HWND]
    user32.SetForegroundWindow.restype = wintypes.BOOL
    kernel32.GetModuleHandleW.argtypes = [wintypes.LPCWSTR]
    kernel32.GetModuleHandleW.restype = HINSTANCE

    vx = int(user32.GetSystemMetrics(SM_XVIRTUALSCREEN))
    vy = int(user32.GetSystemMetrics(SM_YVIRTUALSCREEN))
    vw = max(640, int(user32.GetSystemMetrics(SM_CXVIRTUALSCREEN)))
    vh = max(480, int(user32.GetSystemMetrics(SM_CYVIRTUALSCREEN)))
    pw = max(640, int(user32.GetSystemMetrics(SM_CXSCREEN)))
    ph = max(480, int(user32.GetSystemMetrics(SM_CYSCREEN)))

    hook_id: HHOOK | None = None
    hook_proc_ref: HOOKPROC | None = None

    def _cleanup_hook_and_file() -> None:
        nonlocal hook_id
        if hook_id is not None:
            try:
                user32.UnhookWindowsHookEx(hook_id)
            except Exception:
                pass
            hook_id = None
        if delete_after:
            try:
                image_path.unlink(missing_ok=True)
            except Exception:
                pass

    def _low_level_kb_proc(n_code: int, w_param: int, l_param: int) -> int:
        if n_code >= 0 and w_param in (WM_KEYDOWN, WM_SYSKEYDOWN, WM_KEYUP, WM_SYSKEYUP):
            kb = ctypes.cast(l_param, ctypes.POINTER(KBDLLHOOKSTRUCT)).contents
            ctrl_down = bool(
                (user32.GetAsyncKeyState(VK_CONTROL) & 0x8000)
                or (user32.GetAsyncKeyState(VK_LCONTROL) & 0x8000)
                or (user32.GetAsyncKeyState(VK_RCONTROL) & 0x8000)
            )
            if should_block_key(int(kb.vkCode), int(kb.flags), ctrl_down):
                return 1
        return int(user32.CallNextHookEx(hook_id, n_code, w_param, l_param))

    root = tk.Tk()
    root.title("Picture Roulette")
    root.configure(bg="#000000")
    root.overrideredirect(True)
    root.attributes("-topmost", True)
    root.geometry(f"{vw}x{vh}+{vx}+{vy}")
    root.protocol("WM_DELETE_WINDOW", lambda: None)

    pil_img = Image.open(image_path).convert("RGB")
    src_w, src_h = pil_img.size
    scale = min(pw / max(1, src_w), ph / max(1, src_h))
    fit_w = max(1, int(src_w * scale))
    fit_h = max(1, int(src_h * scale))
    resized = pil_img.resize((fit_w, fit_h), Image.Resampling.LANCZOS)
    tk_img = ImageTk.PhotoImage(resized, master=root)

    primary_offset_x = max(0, -vx)
    primary_offset_y = max(0, -vy)
    canvas = tk.Canvas(root, width=vw, height=vh, bg="#000000", highlightthickness=0, bd=0)
    canvas.pack(fill="both", expand=True)
    canvas.create_image(
        primary_offset_x + pw // 2,
        primary_offset_y + ph // 2,
        image=tk_img,
        anchor="center",
    )

    pill_x = primary_offset_x + pw - 24
    pill_y = primary_offset_y + 24
    badge_bg = canvas.create_rectangle(
        pill_x - 210,
        pill_y,
        pill_x,
        pill_y + 42,
        fill="#111118",
        outline="#ef4444",
        width=2,
    )
    badge_txt = canvas.create_text(
        pill_x - 105,
        pill_y + 21,
        text=f"LOCKED • {clamped:.1f}s",
        fill="#ffffff",
        font=("Segoe UI", 13, "bold"),
    )

    def _force_exit() -> None:
        _cleanup_hook_and_file()
        os._exit(0)

    watchdog = threading.Timer(clamped + 0.5, _force_exit)
    watchdog.daemon = True

    try:
        hook_proc_ref = HOOKPROC(_low_level_kb_proc)
        hmod = kernel32.GetModuleHandleW(None)
        hook_id = user32.SetWindowsHookExW(WH_KEYBOARD_LL, hook_proc_ref, hmod, 0)
        watchdog.start()

        root.update_idletasks()
        hwnd = HWND(root.winfo_id())
        end_time = time.monotonic() + clamped

        def _tick() -> None:
            remaining = end_time - time.monotonic()
            if remaining <= 0:
                root.destroy()
                return
            canvas.itemconfigure(badge_txt, text=f"LOCKED • {remaining:.1f}s")
            canvas.tag_raise(badge_bg)
            canvas.tag_raise(badge_txt)
            root.lift()
            user32.SetWindowPos(hwnd, HWND(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW)
            user32.SetForegroundWindow(hwnd)
            root.after(50, _tick)

        root.after(25, _tick)
        root.mainloop()
    finally:
        watchdog.cancel()
        _cleanup_hook_and_file()
        hook_proc_ref = None


def main() -> None:
    parser = argparse.ArgumentParser(description="Picture Roulette Windows Hard-Lock Fullscreen Overlay")
    parser.add_argument("--image", required=True, help="Path to image file to display")
    parser.add_argument("--duration", type=float, default=DEFAULT_LOCK_SECONDS, help="Duration in seconds (1-10)")
    parser.add_argument("--delete-after", action="store_true", help="Delete image file after overlay exits")
    parser.add_argument("--dry-run", action="store_true", help="Validate args and output clamped JSON without UI")
    args = parser.parse_args()

    clamped = clamp_duration(args.duration)
    img_path = Path(args.image)
    if args.dry_run:
        print(json.dumps({"ok": True, "clamped_duration": clamped, "image": str(img_path)}))
        return

    if not img_path.is_file():
        raise FileNotFoundError(f"Image not found: {img_path}")
    run_lock_overlay(img_path, clamped, delete_after=args.delete_after)


if __name__ == "__main__":
    main()
