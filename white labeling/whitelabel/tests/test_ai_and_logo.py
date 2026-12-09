"""AI adapter and logo cleaning. Uses a mock transport, so there is no network."""
import base64
import io
import json
import sys
from pathlib import Path

import httpx
import pytest
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ai import AIError, GroqAdapter, make_adapter  # noqa: E402
from config import Settings, load_settings  # noqa: E402
from logo import LogoRejected, clean_logo, sanitise_svg  # noqa: E402


def png(size=(64, 64)) -> bytes:
    out = io.BytesIO()
    Image.new("RGBA", size, (200, 30, 30, 255)).save(out, format="PNG")
    return out.getvalue()


def adapter_with(handler, **kwargs):
    client = httpx.Client(transport=httpx.MockTransport(handler))
    return GroqAdapter("gsk_test", "qwen/qwen3.8-27b", client=client, **kwargs)


def ok(content):
    return httpx.Response(200, json={"choices": [{"message": {"content": content}}],
                                     "usage": {"prompt_tokens": 10, "completion_tokens": 5}})


def test_request_has_auth_json_mode_and_the_logo_as_a_png_data_url():
    seen = {}

    def handler(request):
        seen["auth"] = request.headers["authorization"]
        seen["body"] = json.loads(request.content)
        return ok("{}")

    image = png()
    adapter_with(handler, extra_params={"reasoning_effort": "none"}).generate("SYSTEM", "USER", image)
    body = seen["body"]
    assert seen["auth"] == "Bearer gsk_test"
    assert body["response_format"] == {"type": "json_object"} and body["reasoning_effort"] == "none"
    url = body["messages"][1]["content"][1]["image_url"]["url"]
    assert base64.b64decode(url.split(",", 1)[1]) == image


def test_leading_think_block_is_removed():
    result = adapter_with(lambda r: ok("<think>\nhmm\n</think>\n{}")).generate("s", "u", png())
    assert result.text == "{}"


def test_rate_limit_is_reported():
    handler = lambda r: httpx.Response(429, headers={"retry-after": "12"}, json={})
    with pytest.raises(AIError) as info:
        adapter_with(handler).generate("s", "u", png())
    assert info.value.rate_limited and "12 seconds" in str(info.value)


def test_http_errors_do_not_leak_the_key():
    handler = lambda r: httpx.Response(401, json={"error": {"message": "Invalid API Key gsk_test"}})
    with pytest.raises(AIError) as info:
        adapter_with(handler).generate("s", "u", png())
    assert "gsk_test" not in str(info.value) and "401" in str(info.value)


def test_groq_is_the_default_and_a_missing_key_is_clear():
    assert isinstance(make_adapter(load_settings({"GROQ_API_KEY": "gsk_x"})), GroqAdapter)
    with pytest.raises(AIError, match="GROQ_API_KEY"):
        make_adapter(Settings())


def test_logo_is_resized_to_a_plain_png():
    image = Image.open(io.BytesIO(clean_logo(png(size=(1200, 800)))))
    assert image.format == "PNG" and max(image.size) <= 512 and "exif" not in image.info


@pytest.mark.parametrize("data", [b"x" * 1_000_001, b"hello world, not an image"], ids=["oversize", "not-an-image"])
def test_oversize_and_non_image_files_are_rejected(data):
    with pytest.raises(LogoRejected):
        clean_logo(data)


def test_svg_scripts_events_and_outside_links_are_removed():
    svg = (b'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" onload="x()">'
           b'<script>alert(1)</script><rect width="10" height="10" fill="#C81E1E"/>'
           b'<image href="http://evil.example/x.png"/></svg>')
    cleaned = sanitise_svg(svg)
    assert b"script" not in cleaned and b"onload" not in cleaned and b"evil.example" not in cleaned
    assert clean_logo(svg).startswith(b"\x89PNG")


def test_svg_with_a_doctype_is_rejected():
    with pytest.raises(LogoRejected):
        sanitise_svg(b'<!DOCTYPE svg [<!ENTITY x "y">]><svg xmlns="http://www.w3.org/2000/svg"/>')
