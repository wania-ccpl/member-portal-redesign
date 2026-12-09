"""Logo intake: size and type checks, metadata stripping, SVG sanitising, PNG output.

Only the cleaned PNG is stored and sent to the AI.
"""
import io
import re
import xml.etree.ElementTree as ET

from PIL import Image, UnidentifiedImageError

SVG_NS = "http://www.w3.org/2000/svg"
XLINK_NS = "http://www.w3.org/1999/xlink"
REMOVE_ELEMENTS = {"script", "foreignObject"}
_URL_RE = re.compile(r"url\(\s*['\"]?(?!#)", re.IGNORECASE)


class LogoRejected(Exception):
    """The upload is not an acceptable logo. The message is safe to show."""


def detect_kind(data: bytes) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    head = data[:2048].lstrip().lower()
    if head.startswith(b"<?xml") or head.startswith(b"<svg") or b"<svg" in head:
        return "svg"
    return None


def sanitise_svg(data: bytes) -> bytes:
    lowered = data.lower()
    if b"<!doctype" in lowered or b"<!entity" in lowered:
        raise LogoRejected("SVG with a DOCTYPE or entities is not accepted")
    ET.register_namespace("", SVG_NS)
    ET.register_namespace("xlink", XLINK_NS)
    try:
        root = ET.fromstring(data)
    except ET.ParseError as exc:
        raise LogoRejected("SVG could not be parsed") from exc

    def clean(element):
        for child in list(element):
            tag = child.tag.rsplit("}", 1)[-1]
            if tag in REMOVE_ELEMENTS:
                element.remove(child)
                continue
            for attr in list(child.attrib):
                name = attr.rsplit("}", 1)[-1].lower()
                value = child.attrib[attr].strip()
                if name.startswith("on"):
                    del child.attrib[attr]
                elif name in ("href",) and not value.startswith("#"):
                    del child.attrib[attr]
                elif name == "style" and _URL_RE.search(value):
                    del child.attrib[attr]
            clean(child)

    if root.tag.rsplit("}", 1)[-1] != "svg":
        raise LogoRejected("file is not an SVG image")
    for attr in list(root.attrib):
        if attr.rsplit("}", 1)[-1].lower().startswith("on"):
            del root.attrib[attr]
    clean(root)
    return ET.tostring(root, encoding="utf-8")


def _rasterise_svg(svg: bytes, max_px: int) -> bytes:
    try:
        import cairosvg
    except ImportError as exc:  # cairo is not installed
        raise LogoRejected("SVG support is not available on this server") from exc
    try:
        return cairosvg.svg2png(bytestring=svg, output_width=max_px, output_height=max_px)
    except Exception as exc:
        raise LogoRejected("SVG could not be converted to PNG") from exc


def clean_logo(data: bytes, max_bytes: int = 1_000_000, max_px: int = 512) -> bytes:
    """Return the cleaned PNG bytes, or raise LogoRejected."""
    if len(data) > max_bytes:
        raise LogoRejected(f"logo is larger than {max_bytes // 1_000_000} MB")
    kind = detect_kind(data)
    if kind is None:
        raise LogoRejected("file must be a PNG, JPEG, WebP or SVG image")
    if kind == "svg":
        png = _rasterise_svg(sanitise_svg(data), max_px)
        # Re-encode so the output is a plain, metadata-free PNG.
        data = png
    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except (UnidentifiedImageError, OSError) as exc:
        raise LogoRejected("image could not be read") from exc
    image = image.convert("RGBA")
    image.thumbnail((max_px, max_px))
    out = io.BytesIO()
    image.save(out, format="PNG", optimize=True)  # no EXIF/ICC/text chunks are copied
    return out.getvalue()
