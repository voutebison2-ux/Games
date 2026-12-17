#!/usr/bin/env python3
"""Local AI chatbot service for CO-OP games (0.5B and 0.6B models)."""

import json
import re
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional

AI_MODELS: Dict[str, Dict[str, str]] = {
    "0.5B": {
        "id": "0.5B",
        "hf_repo": "Qwen/Qwen2.5-0.5B-Instruct",
        "ollama": "qwen2.5:0.5b",
        "gguf": "qwen2.5-0.5b-instruct.gguf",
        "params": "0.5B",
    },
    "0.6B": {
        "id": "0.6B",
        "hf_repo": "Qwen/Qwen3-0.6B",
        "ollama": "qwen3:0.6b",
        "gguf": "qwen3-0.6b.gguf",
        "params": "0.6B",
    },
}

_LANG_NAMES = {"en": "English", "fr": "French", "de": "German"}


def _normalize_model(model_id: str) -> str:
    m = str(model_id or "0.6B").strip().upper()
    return "0.5B" if "0.5" in m else "0.6B"


def detect_backend(models_dir: Optional[Path], model_id: str) -> str:
    """Detect the fastest available local LLM runtime for the requested model."""
    mid = _normalize_model(model_id)
    spec = AI_MODELS[mid]
    try:
        with urllib.request.urlopen("http://127.0.0.1:11434/api/tags", timeout=0.4) as r:
            if r.status == 200:
                return "ollama"
    except Exception:
        pass
    if models_dir is not None and (models_dir / spec["gguf"]).exists():
        try:
            import llama_cpp  # noqa: F401
            return "llama_cpp"
        except Exception:
            pass
    try:
        import transformers  # noqa: F401
        return "transformers"
    except Exception:
        pass
    return "fallback"


def list_models(models_dir: Optional[Path] = None) -> Dict[str, Any]:
    """Return supported 0.5B and 0.6B model descriptors and their active backends."""
    items = []
    for mid, spec in AI_MODELS.items():
        items.append({**spec, "backend": detect_backend(models_dir, mid)})
    return {"ok": True, "models": items}


def _build_system_prompt(system_prompt: str, restrictions: Dict[str, Any]) -> str:
    parts: List[str] = []
    if system_prompt.strip():
        parts.append(system_prompt.strip())
    lang = str(restrictions.get("language", "")).strip().lower()
    if lang in _LANG_NAMES:
        parts.append(f"Respond strictly in {_LANG_NAMES[lang]}.")
    if restrictions.get("json_only"):
        parts.append("Respond with valid JSON only, no markdown or extra prose.")
    forbidden = [str(w).strip() for w in (restrictions.get("forbidden_words") or []) if str(w).strip()]
    if forbidden:
        parts.append("Never use these words: " + ", ".join(forbidden) + ".")
    max_chars = restrictions.get("max_chars")
    if max_chars:
        parts.append(f"Keep your response under {int(max_chars)} characters.")
    return "\n".join(parts)


def _apply_post_restrictions(text: str, restrictions: Dict[str, Any]) -> tuple[str, bool]:
    out = str(text or "").strip()
    forbidden = [str(w).strip() for w in (restrictions.get("forbidden_words") or []) if str(w).strip()]
    for word in forbidden:
        out = re.sub(re.escape(word), "[blocked]", out, flags=re.IGNORECASE)
    max_chars = max(32, min(2000, int(restrictions.get("max_chars") or 400)))
    truncated = len(out) > max_chars
    if truncated:
        out = out[: max_chars - 3].rstrip() + "..."
    return out, truncated


def _run_ollama(spec: Dict[str, str], messages: List[Dict[str, str]], max_tokens: int, temperature: float) -> Optional[str]:
    try:
        payload = json.dumps({
            "model": spec["ollama"],
            "messages": messages,
            "stream": False,
            "options": {"num_predict": max_tokens, "temperature": temperature},
        }).encode("utf-8")
        req = urllib.request.Request(
            "http://127.0.0.1:11434/api/chat",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15.0) as r:
            res = json.loads(r.read().decode("utf-8"))
            content = ((res.get("message") or {}).get("content") or "").strip()
            return content or None
    except Exception:
        return None


def _run_llama_cpp(models_dir: Optional[Path], spec: Dict[str, str], messages: List[Dict[str, str]], max_tokens: int, temperature: float) -> Optional[str]:
    if models_dir is None:
        return None
    gguf_path = models_dir / spec["gguf"]
    if not gguf_path.exists():
        return None
    try:
        from llama_cpp import Llama
        llm = Llama(model_path=str(gguf_path), n_ctx=2048, verbose=False)
        res = llm.create_chat_completion(messages=messages, max_tokens=max_tokens, temperature=temperature)
        return (res["choices"][0]["message"]["content"] or "").strip() or None
    except Exception:
        return None


def _run_transformers(spec: Dict[str, str], messages: List[Dict[str, str]], max_tokens: int, temperature: float) -> Optional[str]:
    try:
        from transformers import pipeline
        pipe = pipeline("text-generation", model=spec["hf_repo"])
        prompt_text = "\n".join(f"{m['role']}: {m['content']}" for m in messages) + "\nassistant:"
        res = pipe(prompt_text, max_new_tokens=max_tokens, do_sample=temperature > 0, temperature=max(0.01, temperature))
        gen = res[0]["generated_text"]
        return gen[len(prompt_text):].strip() or None
    except Exception:
        return None


def _fallback_reply(model_id: str, user_prompt: str, system_prompt: str, restrictions: Dict[str, Any]) -> str:
    lang = str(restrictions.get("language", "en")).strip().lower()
    if restrictions.get("json_only"):
        return json.dumps({"model": model_id, "language": lang if lang in _LANG_NAMES else "en", "reply": user_prompt[:120]})
    templates = {
        "fr": f"[{model_id}] Réponse locale : {user_prompt[:160]}",
        "de": f"[{model_id}] Lokale Antwort: {user_prompt[:160]}",
        "en": f"[{model_id}] Local response: {user_prompt[:160]}",
    }
    return templates.get(lang, templates["en"])


def chat(
    model_id: str,
    prompt: str,
    system_prompt: str = "",
    prompt_prefix: str = "",
    history: Optional[List[Dict[str, str]]] = None,
    restrictions: Optional[Dict[str, Any]] = None,
    models_dir: Optional[Path] = None,
) -> Dict[str, Any]:
    """Run a constrained local AI chat completion for CO-OP games."""
    mid = _normalize_model(model_id)
    spec = AI_MODELS[mid]
    restr = dict(restrictions or {})
    max_tokens = max(16, min(512, int(restr.get("max_tokens") or 128)))
    temperature = max(0.0, min(1.5, float(restr.get("temperature") if restr.get("temperature") is not None else 0.7)))

    full_sys = _build_system_prompt(str(system_prompt or ""), restr)
    full_user = f"{str(prompt_prefix or '')}{str(prompt or '')}".strip()

    messages: List[Dict[str, str]] = []
    if full_sys:
        messages.append({"role": "system", "content": full_sys})
    for h in (history or [])[-12:]:
        if isinstance(h, dict) and h.get("role") in ("user", "assistant") and h.get("content"):
            messages.append({"role": str(h["role"]), "content": str(h["content"])})
    messages.append({"role": "user", "content": full_user})

    backend = detect_backend(models_dir, mid)
    raw_reply: Optional[str] = None
    if backend == "ollama":
        raw_reply = _run_ollama(spec, messages, max_tokens, temperature)
    elif backend == "llama_cpp":
        raw_reply = _run_llama_cpp(models_dir, spec, messages, max_tokens, temperature)
    elif backend == "transformers":
        raw_reply = _run_transformers(spec, messages, max_tokens, temperature)

    if not raw_reply:
        backend = "fallback"
        raw_reply = _fallback_reply(mid, full_user, full_sys, restr)

    clean_reply, truncated = _apply_post_restrictions(raw_reply, restr)
    return {
        "ok": True,
        "reply": clean_reply,
        "model": mid,
        "backend": backend,
        "truncated": truncated,
    }
