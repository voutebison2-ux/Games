from __future__ import annotations

from collections.abc import Callable
import os
from pathlib import Path

import requests

DEFAULT_MODEL_NAME = "Qwen3-0.6B-Q4_K_M.gguf"
DEFAULT_MODEL_URL = (
    "https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf"
)
DEFAULT_MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
SIBLING_POKER_MODELS_DIR = Path(__file__).resolve().parent.parent.parent / "poker_arena" / "models"
MIN_VALID_MODEL_BYTES = 100 * 1024 * 1024


def resolve_model_path(model_path: Path | None = None) -> Path:
    """Resolve the target GGUF path from explicit arg, env var, local models, or sibling cache."""
    if model_path is not None:
        return model_path
    env_path = os.environ.get("UNO_LLM_MODEL_PATH", "").strip()
    if env_path:
        return Path(env_path)
    primary = DEFAULT_MODELS_DIR / DEFAULT_MODEL_NAME
    if primary.exists() and primary.stat().st_size >= MIN_VALID_MODEL_BYTES:
        return primary
    sibling = SIBLING_POKER_MODELS_DIR / DEFAULT_MODEL_NAME
    if sibling.exists() and sibling.stat().st_size >= MIN_VALID_MODEL_BYTES:
        return sibling
    return primary


def ensure_model(
    model_path: Path | None = None,
    progress_cb: Callable[[int, int], None] | None = None,
) -> Path:
    """Ensure Qwen3-0.6B-Q4_K_M.gguf exists locally, downloading it atomically if absent."""
    target = resolve_model_path(model_path)
    if target.exists() and target.stat().st_size >= MIN_VALID_MODEL_BYTES:
        return target

    target.parent.mkdir(parents=True, exist_ok=True)
    part_path = target.with_suffix(target.suffix + ".part")

    with requests.get(DEFAULT_MODEL_URL, stream=True, timeout=30) as resp:
        resp.raise_for_status()
        total_bytes = int(resp.headers.get("Content-Length", "0") or "0")
        downloaded = 0
        with part_path.open("wb") as handle:
            for chunk in resp.iter_content(chunk_size=1024 * 1024):
                if not chunk:
                    continue
                handle.write(chunk)
                downloaded += len(chunk)
                if progress_cb is not None:
                    progress_cb(downloaded, total_bytes)

    if total_bytes > 0 and downloaded != total_bytes:
        raise IOError(f"Incomplete download: got {downloaded} of {total_bytes} bytes")
    if downloaded < MIN_VALID_MODEL_BYTES:
        raise IOError(f"Downloaded file too small ({downloaded} bytes)")

    os.replace(part_path, target)
    return target
