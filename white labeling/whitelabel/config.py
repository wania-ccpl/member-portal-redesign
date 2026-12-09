"""AI settings, read from environment variables and whitelabel/.env."""
import json
import os
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    ai_provider: str = "groq"                   # "groq" (default), "claude" or "gemini"
    ai_model: str = "qwen/qwen3.8-27b"
    anthropic_api_key: str | None = None
    gemini_api_key: str | None = None
    groq_api_key: str | None = None
    # Extra fields sent to Groq as-is, e.g. {"reasoning_effort": "none"} if the model supports it.
    groq_extra_params: dict = field(default_factory=dict)
    ai_timeout_s: float = 60.0


def load_env_file(path: Path) -> None:
    """Minimal .env loader. Real environment variables take priority."""
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        value = value.strip()
        if len(value) > 1 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        if value:
            os.environ.setdefault(key.strip(), value)


def load_settings(env=os.environ) -> Settings:
    provider = env.get("AI_PROVIDER", "groq").strip().lower()
    default_model = {"groq": "qwen/qwen3.8-27b", "claude": "claude-sonnet-5-5"}.get(provider, "")
    return Settings(
        ai_provider=provider,
        ai_model=env.get("AI_MODEL", default_model),
        anthropic_api_key=env.get("ANTHROPIC_API_KEY") or None,
        gemini_api_key=env.get("GEMINI_API_KEY") or None,
        groq_api_key=env.get("GROQ_API_KEY") or None,
        groq_extra_params=json.loads(env.get("GROQ_EXTRA_PARAMS_JSON", "{}")),
        ai_timeout_s=float(env.get("AI_TIMEOUT_S", "60")),
    )
