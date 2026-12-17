"""
Loser Penalty Audio & System Volume Controller (penalty_audio.py)
=================================================================
Zero-dependency cross-platform module that:
  1. Sets the PC's system master volume to 100% (MAX) and unmutes it
     (Windows via ctypes/Win32 API, Linux via pactl/wpctl/amixer, macOS via osascript).
  2. Plays the Scratch Cat "Meow" sound (supports dropping in an official
     `Meow.wav` in `assets/` or `received_assets/`, and automatically synthesizes
     a loud formant-modeled Scratch Cat Meow WAV if none is present).
  3. Provides lightweight UI SFX (revolver click, gunshot, card deal, beep).
"""

import math
import os
import platform
import random
import shutil
import struct
import subprocess
import threading
import time
import wave
from typing import Any, Dict, Optional, Tuple


SAMPLE_RATE = 44100


def _lerp(a: float, b: float, t: float) -> float:
    t = max(0.0, min(1.0, t))
    return a + (b - a) * t


def _piecewise(t: float, points: list) -> float:
    """Linearly interpolate a list of (time, value) keyframes."""
    if t <= points[0][0]:
        return points[0][1]
    for i in range(len(points) - 1):
        t0, v0 = points[i]
        t1, v1 = points[i + 1]
        if t0 <= t <= t1:
            if t1 == t0:
                return v1
            return _lerp(v0, v1, (t - t0) / (t1 - t0))
    return points[-1][1]


def _formant_gain(freq: float, center: float, bandwidth: float) -> float:
    """Bell-shaped vocal tract formant resonance response."""
    diff = (freq - center) / max(1.0, bandwidth)
    return 1.0 / (1.0 + diff * diff)


def generate_scratch_cat_meow_wav(output_path: str) -> str:
    """
    Synthesize a bright, loud, unmistakable Scratch-Cat-style 'Mee-oww!' WAV file
    using formant-shaped additive harmonic synthesis + feline breath rasp.
    Pure Python standard library (zero external dependencies).
    """
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    duration = 0.84
    num_samples = int(SAMPLE_RATE * duration)

    # Pitch contour modeling the classic Scratch Cat Meow (~490 -> 810 -> 430 Hz)
    f0_curve = [
        (0.00, 470.0),
        (0.07, 560.0),
        (0.18, 790.0),
        (0.32, 815.0),
        (0.50, 680.0),
        (0.68, 515.0),
        (0.84, 420.0),
    ]

    # Formant trajectories: nasal "M" -> bright "EE/AE" -> rounded "AO/OW"
    f1_curve = [
        (0.00, 320.0), (0.08, 680.0), (0.24, 860.0), (0.48, 650.0), (0.84, 420.0)
    ]
    f2_curve = [
        (0.00, 1200.0), (0.08, 2150.0), (0.26, 2380.0), (0.50, 1480.0), (0.84, 960.0)
    ]
    f3_curve = [
        (0.00, 2400.0), (0.12, 3150.0), (0.45, 2950.0), (0.84, 2350.0)
    ]

    # Amplitude envelope
    amp_curve = [
        (0.00, 0.00),
        (0.04, 0.35),
        (0.11, 0.95),
        (0.28, 1.00),
        (0.55, 0.85),
        (0.74, 0.42),
        (0.84, 0.00),
    ]

    rng = random.Random(1337)
    raw_samples = []
    phase = 0.0
    prev_noise = 0.0
    max_harmonics = 16

    for i in range(num_samples):
        t = i / SAMPLE_RATE
        # Slight natural vibrato + pitch micro-wobble
        vib = 1.0 + 0.014 * math.sin(2.0 * math.pi * 6.5 * t) * min(1.0, t / 0.15)
        f0 = _piecewise(t, f0_curve) * vib
        phase += 2.0 * math.pi * f0 / SAMPLE_RATE

        f1 = _piecewise(t, f1_curve)
        f2 = _piecewise(t, f2_curve)
        f3 = _piecewise(t, f3_curve)
        env = _piecewise(t, amp_curve)

        # Sum harmonics weighted by vocal tract formants (glottal rolloff 1/h^0.75)
        val = 0.0
        for h in range(1, max_harmonics + 1):
            hf = f0 * h
            if hf > 9500.0:
                break
            g1 = _formant_gain(hf, f1, 160.0)
            g2 = _formant_gain(hf, f2, 260.0) * 1.15
            g3 = _formant_gain(hf, f3, 360.0) * 0.55
            spectral = (0.18 + g1 + g2 + g3) / (h ** 0.72)
            val += spectral * math.sin(phase * h)

        # Subtle feline breath/rasp noise filtered slightly
        white = rng.uniform(-1.0, 1.0)
        hp_noise = white - 0.65 * prev_noise
        prev_noise = white
        rasp = hp_noise * 0.08 * (1.0 if 0.06 < t < 0.55 else 0.35)

        sample = (val + rasp) * env
        # Gentle soft-clipping for loud, punchy character
        sample = math.tanh(sample * 0.95)
        raw_samples.append(sample)

    peak = max((abs(s) for s in raw_samples), default=1.0) or 1.0
    scale = 32000.0 / peak

    with wave.open(output_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in raw_samples:
            pcm = max(-32767, min(32767, int(s * scale)))
            frames.extend(struct.pack("<h", pcm))
        wf.writeframes(bytes(frames))

    return output_path


def generate_sfx_wav(output_path: str, kind: str) -> str:
    """Generate small gameplay SFX WAV files ('click', 'bang', 'win', 'beep')."""
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    rng = random.Random(42)
    samples = []

    if kind == "click":
        n = int(SAMPLE_RATE * 0.08)
        for i in range(n):
            t = i / SAMPLE_RATE
            env = math.exp(-t * 85.0)
            val = (math.sin(2 * math.pi * 1650 * t) + 0.5 * rng.uniform(-1, 1)) * env
            samples.append(val)
    elif kind == "bang":
        n = int(SAMPLE_RATE * 0.45)
        for i in range(n):
            t = i / SAMPLE_RATE
            env = math.exp(-t * 11.0)
            boom = math.sin(2 * math.pi * (140.0 * math.exp(-t * 6.0) + 45.0) * t)
            crack = rng.uniform(-1.0, 1.0) * math.exp(-t * 18.0)
            samples.append(math.tanh((boom * 0.8 + crack * 1.4) * env * 1.5))
    elif kind == "beep":
        n = int(SAMPLE_RATE * 0.14)
        for i in range(n):
            t = i / SAMPLE_RATE
            env = min(1.0, t / 0.01) * math.exp(-t * 16.0)
            samples.append(math.sin(2 * math.pi * 880.0 * t) * env)
    else:  # "win"
        n = int(SAMPLE_RATE * 0.36)
        for i in range(n):
            t = i / SAMPLE_RATE
            freq = 523.25 if t < 0.12 else (659.25 if t < 0.24 else 783.99)
            env = math.exp(-((t % 0.12) * 14.0))
            samples.append(math.sin(2 * math.pi * freq * t) * env)

    peak = max((abs(s) for s in samples), default=1.0) or 1.0
    scale = 26000.0 / peak
    with wave.open(output_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in samples:
            frames.extend(struct.pack("<h", max(-32767, min(32767, int(s * scale)))))
        wf.writeframes(bytes(frames))
    return output_path


def get_assets_dir(base_dir: Optional[str] = None) -> str:
    root = base_dir or os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(root, "assets")
    os.makedirs(path, exist_ok=True)
    return path


def get_meow_wav_path(base_dir: Optional[str] = None) -> str:
    """
    Locate the Scratch Cat Meow sound.
    Priority:
      1. Custom/official Scratch `Meow.wav` placed in `assets/` or `received_assets/`
      2. Auto-generated `assets/scratch_cat_meow.wav`
    """
    root = base_dir or os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.join(root, "assets", "Meow.wav"),
        os.path.join(root, "assets", "meow.wav"),
        os.path.join(root, "received_assets", "Meow.wav"),
        os.path.join(root, "received_assets", "meow.wav"),
        os.path.join(root, "assets", "scratch_cat_meow.wav"),
    ]
    for path in candidates:
        if os.path.isfile(path) and os.path.getsize(path) > 44:
            return path

    default_path = os.path.join(get_assets_dir(root), "scratch_cat_meow.wav")
    return generate_scratch_cat_meow_wav(default_path)


def ensure_all_assets(base_dir: Optional[str] = None) -> Dict[str, str]:
    """Ensure the Scratch Cat Meow and gameplay SFX WAV files exist on disk."""
    assets_dir = get_assets_dir(base_dir)
    paths = {"meow": get_meow_wav_path(base_dir)}
    for kind in ("click", "bang", "beep", "win"):
        p = os.path.join(assets_dir, f"sfx_{kind}.wav")
        if not os.path.isfile(p):
            generate_sfx_wav(p, kind)
        paths[kind] = p
    return paths


def set_system_volume_max() -> Tuple[bool, str]:
    """
    Unmute the PC and set system master audio volume to 100% (MAX).
    Works out-of-the-box on Windows, Linux, and macOS with zero pip dependencies.
    """
    sys_name = platform.system().lower()

    if sys_name == "windows":
        try:
            import ctypes

            # 1. Max waveOut channel volume for this process
            try:
                ctypes.windll.winmm.waveOutSetVolume(0, 0xFFFFFFFF)
            except Exception:
                pass

            # 2. Optional pycaw exact endpoint control if user happens to have it
            try:
                from ctypes import cast, POINTER
                from comtypes import CLSCTX_ALL  # type: ignore
                from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume  # type: ignore

                devices = AudioUtilities.GetSpeakers()
                interface = devices.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
                volume = cast(interface, POINTER(IAudioEndpointVolume))
                volume.SetMute(0, None)
                volume.SetMasterVolumeLevelScalar(1.0, None)
                return True, "Windows CoreAudio (pycaw) set to 100%"
            except Exception:
                pass

            # 3. Universal zero-dependency Win32 method:
            # Pressing VK_VOLUME_UP (0xAF) unmutes Windows and increases master volume
            # by 2% per press -> 55 presses guarantees 100% MAX volume on Win 7/8/10/11.
            VK_VOLUME_UP = 0xAF
            KEYEVENTF_KEYUP = 0x0002
            user32 = ctypes.windll.user32
            for _ in range(55):
                user32.keybd_event(VK_VOLUME_UP, 0, 0, 0)
                user32.keybd_event(VK_VOLUME_UP, 0, KEYEVENTF_KEYUP, 0)
            return True, "Windows Master Volume raised to 100% (Win32 VK_VOLUME_UP)"
        except Exception as exc:
            return False, f"Windows volume error: {exc}"

    elif sys_name == "darwin":
        try:
            subprocess.run(
                [
                    "osascript",
                    "-e",
                    "set volume output muted false",
                    "-e",
                    "set volume output volume 100",
                ],
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=3,
            )
            return True, "macOS volume set to 100% via osascript"
        except Exception as exc:
            return False, f"macOS volume error: {exc}"

    else:
        # Linux: try PulseAudio (pactl), PipeWire (wpctl), then ALSA (amixer)
        if shutil.which("pactl"):
            subprocess.run(
                ["pactl", "set-sink-mute", "@DEFAULT_SINK@", "0"],
                check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            r = subprocess.run(
                ["pactl", "set-sink-volume", "@DEFAULT_SINK@", "100%"],
                check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            if r.returncode == 0:
                return True, "Linux PulseAudio (pactl) set to 100%"

        if shutil.which("wpctl"):
            subprocess.run(
                ["wpctl", "set-mute", "@DEFAULT_AUDIO_SINK@", "0"],
                check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            r = subprocess.run(
                ["wpctl", "set-volume", "@DEFAULT_AUDIO_SINK@", "1.0"],
                check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            if r.returncode == 0:
                return True, "Linux PipeWire (wpctl) set to 100%"

        if shutil.which("amixer"):
            r = subprocess.run(
                ["amixer", "-q", "sset", "Master", "unmute", "100%"],
                check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            if r.returncode == 0:
                return True, "Linux ALSA (amixer) set to 100%"

        return False, "No supported Linux audio mixer found (pactl/wpctl/amixer)"


def play_wav_sync(wav_path: str) -> Tuple[bool, str]:
    """Play a WAV file synchronously using OS-native stdlib/system players."""
    if not os.path.isfile(wav_path):
        return False, f"WAV not found: {wav_path}"

    sys_name = platform.system().lower()
    if sys_name == "windows":
        try:
            import winsound  # type: ignore

            winsound.PlaySound(wav_path, winsound.SND_FILENAME)
            return True, "Played via winsound"
        except Exception as exc:
            return False, f"winsound error: {exc}"

    elif sys_name == "darwin":
        if shutil.which("afplay"):
            subprocess.run(["afplay", wav_path], check=False)
            return True, "Played via afplay"
        return False, "afplay not found"

    else:
        for player, args in (
            ("paplay", [wav_path]),
            ("pw-play", [wav_path]),
            ("aplay", ["-q", wav_path]),
            ("ffplay", ["-nodisp", "-autoexit", "-loglevel", "quiet", wav_path]),
        ):
            if shutil.which(player):
                subprocess.run([player] + args, check=False)
                return True, f"Played via {player}"
        return False, "No Linux audio player found (paplay/pw-play/aplay/ffplay)"


def play_sfx_async(kind: str, base_dir: Optional[str] = None) -> None:
    """Play a short gameplay SFX asynchronously without touching system volume."""
    assets = ensure_all_assets(base_dir)
    wav_path = assets.get(kind)
    if not wav_path:
        return
    threading.Thread(target=play_wav_sync, args=(wav_path,), daemon=True).start()


def trigger_loser_penalty(
    max_volume: bool = True,
    repeat: int = 1,
    base_dir: Optional[str] = None,
    dry_run: bool = False,
    on_complete: Optional[Any] = None,
) -> Dict[str, Any]:
    """
    THE LOSER PENALTY:
      1. Sets the losing PC's volume to 100% MAX (unless max_volume=False or dry_run=True)
      2. Blasts the Scratch Cat 'Meow' sound!
    Runs in a background thread so the game UI stays responsive.
    """
    wav_path = get_meow_wav_path(base_dir)
    result: Dict[str, Any] = {
        "wav_path": wav_path,
        "platform": platform.system(),
        "max_volume_requested": max_volume,
        "dry_run": dry_run,
        "volume_ok": False,
        "volume_detail": "skipped",
        "play_ok": False,
        "play_detail": "skipped",
    }

    if dry_run:
        result["volume_ok"] = True
        result["volume_detail"] = "dry_run"
        result["play_ok"] = True
        result["play_detail"] = "dry_run"
        if on_complete:
            on_complete(result)
        return result

    def _worker() -> None:
        if max_volume:
            v_ok, v_msg = set_system_volume_max()
            result["volume_ok"] = v_ok
            result["volume_detail"] = v_msg
            time.sleep(0.08)  # Let OS mixer apply volume before playback

        for idx in range(max(1, repeat)):
            p_ok, p_msg = play_wav_sync(wav_path)
            result["play_ok"] = p_ok
            result["play_detail"] = p_msg
            if idx + 1 < repeat:
                time.sleep(0.15)

        if on_complete:
            on_complete(result)

    threading.Thread(target=_worker, daemon=True).start()
    return result
