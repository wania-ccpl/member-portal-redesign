"""AI adapter: one interface for Groq, Claude and Gemini. Used to pick colors from a logo."""
import base64
import re
from dataclasses import dataclass

import httpx


class AIError(Exception):
    """The provider call failed. The message never contains keys or raw payloads.
    rate_limited=True means retrying now would fail too, so do not retry."""

    def __init__(self, message: str, rate_limited: bool = False):
        super().__init__(message)
        self.rate_limited = rate_limited


_THINK_RE = re.compile(r"^\s*<think>.*?</think>\s*", re.DOTALL)


@dataclass(frozen=True)
class AIResult:
    text: str
    input_tokens: int
    output_tokens: int


class ClaudeAdapter:
    provider = "claude"
    URL = "https://api.anthropic.com/v1/messages"

    def __init__(self, api_key: str, model: str, timeout_s: float = 60.0, client=None):
        self.model = model
        self._api_key = api_key
        self._client = client or httpx.Client(timeout=timeout_s)

    def generate(self, system: str, user: str, image_png: bytes) -> AIResult:
        body = {
            "model": self.model,
            "max_tokens": 8000,
            "system": system,
            "messages": [{
                "role": "user",
                "content": [
                    {"type": "image", "source": {
                        "type": "base64", "media_type": "image/png",
                        "data": base64.b64encode(image_png).decode("ascii")}},
                    {"type": "text", "text": user},
                ],
            }],
        }
        headers = {"x-api-key": self._api_key, "anthropic-version": "2023-06-01",
                   "content-type": "application/json"}
        try:
            response = self._client.post(self.URL, headers=headers, json=body)
        except httpx.HTTPError as exc:
            raise AIError(f"network error: {type(exc).__name__}") from exc
        if response.status_code != 200:
            raise AIError(f"Claude API returned HTTP {response.status_code}")
        data = response.json()
        text = "".join(block.get("text", "") for block in data.get("content", [])
                       if block.get("type") == "text")
        usage = data.get("usage", {})
        return AIResult(text, int(usage.get("input_tokens", 0)),
                        int(usage.get("output_tokens", 0)))


class GeminiAdapter:
    provider = "gemini"

    def __init__(self, api_key: str, model: str, timeout_s: float = 60.0, client=None):
        if not model:
            raise ValueError("AI_MODEL must be set for Gemini")
        self.model = model
        self._api_key = api_key
        self._client = client or httpx.Client(timeout=timeout_s)

    def generate(self, system: str, user: str, image_png: bytes) -> AIResult:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [
                {"inline_data": {"mime_type": "image/png",
                                 "data": base64.b64encode(image_png).decode("ascii")}},
                {"text": user},
            ]}],
            "generationConfig": {"responseMimeType": "application/json"},
        }
        try:
            response = self._client.post(url, headers={"x-goog-api-key": self._api_key},
                                         json=body)
        except httpx.HTTPError as exc:
            raise AIError(f"network error: {type(exc).__name__}") from exc
        if response.status_code != 200:
            raise AIError(f"Gemini API returned HTTP {response.status_code}")
        data = response.json()
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        text = "".join(part.get("text", "") for part in parts)
        usage = data.get("usageMetadata", {})
        return AIResult(text, int(usage.get("promptTokenCount", 0)),
                        int(usage.get("candidatesTokenCount", 0)))


class GroqAdapter:
    """Groq (OpenAI-compatible chat completions). Default model: qwen/qwen3.8-27b, a vision model
    with JSON mode. Groq lists it as a preview model. The image goes in as a base64 data URL."""

    provider = "groq"
    URL = "https://api.groq.com/openai/v1/chat/completions"

    def __init__(self, api_key: str, model: str, timeout_s: float = 60.0,
                 extra_params: dict | None = None, max_completion_tokens: int = 6000, client=None):
        if not model:
            raise ValueError("AI_MODEL must be set for Groq")
        self.model = model
        self._api_key = api_key
        self._extra = dict(extra_params or {})
        self._max_tokens = max_completion_tokens
        self._client = client or httpx.Client(timeout=timeout_s)

    def generate(self, system: str, user: str, image_png: bytes) -> AIResult:
        data_url = "data:image/png;base64," + base64.b64encode(image_png).decode("ascii")
        body = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": [
                    {"type": "text", "text": user},
                    {"type": "image_url", "image_url": {"url": data_url}},
                ]},
            ],
            "response_format": {"type": "json_object"},
            "max_completion_tokens": self._max_tokens,
            "temperature": 0.8,
            **self._extra,
        }
        try:
            response = self._client.post(self.URL, json=body,
                                         headers={"Authorization": f"Bearer {self._api_key}"})
        except httpx.HTTPError as exc:
            raise AIError(f"network error: {type(exc).__name__}") from exc
        if response.status_code == 429:
            wait = response.headers.get("retry-after")
            hint = f" Try again in about {wait} seconds." if wait else " Wait a minute and try again."
            raise AIError("The AI provider's rate limit was reached." + hint, rate_limited=True)
        if response.status_code != 200:
            raise AIError(f"Groq API returned HTTP {response.status_code}")
        data = response.json()
        try:
            text = data["choices"][0]["message"].get("content") or ""
        except (KeyError, IndexError, TypeError) as exc:
            raise AIError("Groq API returned an unexpected response") from exc
        usage = data.get("usage", {})
        return AIResult(_THINK_RE.sub("", text, count=1),
                        int(usage.get("prompt_tokens", 0)), int(usage.get("completion_tokens", 0)))


def make_adapter(settings):
    if settings.ai_provider == "groq":
        if not settings.groq_api_key:
            raise AIError("GROQ_API_KEY is not set")
        return GroqAdapter(settings.groq_api_key, settings.ai_model, settings.ai_timeout_s,
                           extra_params=settings.groq_extra_params)
    if settings.ai_provider == "claude":
        if not settings.anthropic_api_key:
            raise AIError("ANTHROPIC_API_KEY is not set")
        return ClaudeAdapter(settings.anthropic_api_key, settings.ai_model,
                             settings.ai_timeout_s)
    if settings.ai_provider == "gemini":
        if not settings.gemini_api_key:
            raise AIError("GEMINI_API_KEY is not set")
        return GeminiAdapter(settings.gemini_api_key, settings.ai_model,
                             settings.ai_timeout_s)
    raise AIError(f"unknown AI_PROVIDER {settings.ai_provider!r}")
