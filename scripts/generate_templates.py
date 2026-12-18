"""ClassDesk — Nano Banana 3 (gemini-nano-banana-3) Template Asset Generator.

Generates the 6 print-grade, text-free template background frames and sample
school crest via Google GenAI SDK (`client.interactions.create`), enforces A4
dimensions and a pure #FFFFFF center safe-zone via Pillow, and writes PNG
assets into `frontend/public/templates/`.

Usage:
    GEMINI_API_KEY=... python scripts/generate_templates.py
"""

from __future__ import annotations

import base64
import io
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "frontend" / "public" / "templates"

PROMPTS: dict[str, dict[str, str]] = {
    "laurel-academy-frame.png": {
        "kind": "a4_frame",
        "prompt": (
            "Ultra-clean printable academic report card border frame on a pure flat #FFFFFF white "
            "background. Subtle classic navy blue (#1E3A5F) and muted antique gold (#C4962C) thin "
            "double-line frame along the outer edges with delicate symmetrical botanical laurel leaf "
            "flourishes only in the four outer corners. The entire center 75% of the page is 100% "
            "pure blank white with zero text, zero watermarks, zero logos, zero shadows, "
            "print-ready flat vector illustration aesthetic."
        ),
    },
    "storybook-doodles-frame.png": {
        "kind": "a4_frame",
        "prompt": (
            "Charming hand-drawn primary school report card border frame on a pure flat #FFFFFF "
            "white background. Warm golden yellow (#F5B82E), sky blue (#3B82F6), and dark navy "
            "(#1E2D3D) clean playful line-art doodles placed strictly along the narrow outer margin "
            "(open books, small stars, wooden pencil, paper airplane, tiny globe). The entire "
            "center 70% of the page is completely empty pure white with zero text, zero letters, "
            "zero shading, crisp flat editorial print illustration."
        ),
    },
    "emerald-scholar-frame.png": {
        "kind": "a4_frame",
        "prompt": (
            "Refined heritage school certificate border frame on a pure flat #FFFFFF white "
            "background. Elegant thin geometric corner lattice ornaments in deep forest emerald "
            "(#14532D) and muted champagne gold (#C4962C) around the outer edges only. Completely "
            "empty pure flat white center 75% area, zero text, zero calligraphy, zero shadows, "
            "high-resolution crisp print graphic."
        ),
    },
    "meadow-mint-frame.png": {
        "kind": "a4_frame",
        "prompt": (
            "Gentle kindergarten progress report border frame on a pure flat #FFFFFF white "
            "background. Soft sage green (#86A889), warm cream peach (#F2C9A5), and muted marigold "
            "delicate watercolor leaf sprigs tucked neatly in the top-left and bottom-right outer "
            "corners only. Keep center 75% pure solid #FFFFFF white with zero text, zero clutter, "
            "calm Scandinavian storybook print aesthetic."
        ),
    },
    "swiss-editorial-accent.png": {
        "kind": "header_strip",
        "prompt": (
            "Minimalist geometric architectural paper texture accent strip in muted slate charcoal "
            "(#2C3539) and crisp warm sand (#E4DFD7), subtle hairline grid, zero text, flat Swiss "
            "print design aesthetic."
        ),
    },
    "sample-school-crest.png": {
        "kind": "crest",
        "prompt": (
            "Minimalist flat vector academic school crest emblem featuring an open book and subtle "
            "olive branches inside a clean shield silhouette in deep emerald (#14532D) and antique "
            "gold (#C4962C) on a pure solid #FFFFFF background. Zero text, zero letters, crisp "
            "symmetrical logo mark."
        ),
    },
}


def postprocess_asset(raw_bytes: bytes, kind: str, dest: Path) -> None:
    """Resize generated artwork and enforce a crisp pure-white center safe zone."""
    img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")

    if kind == "a4_frame":
        target_w, target_h = 1400, 1980
        img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)

        # Paint a soft-feathered pure #FFFFFF inner safe rectangle covering the
        # center 72% width x 76% height so live HTML tables never collide with art.
        mask = Image.new("L", (target_w, target_h), 0)
        draw = ImageDraw.Draw(mask)
        x0 = int(target_w * 0.14)
        y0 = int(target_h * 0.12)
        x1 = int(target_w * 0.86)
        y1 = int(target_h * 0.88)
        draw.rectangle([x0, y0, x1, y1], fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(radius=14))
        white_layer = Image.new("RGB", (target_w, target_h), (255, 255, 255))
        img = Image.composite(white_layer, img, mask)
    elif kind == "header_strip":
        target_w, target_h = 1400, 160
        w, h = img.size
        crop_h = max(1, int(w * (target_h / target_w)))
        if crop_h <= h:
            top = (h - crop_h) // 2
            img = img.crop((0, top, w, top + crop_h))
        img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
    elif kind == "crest":
        img = img.resize((512, 512), Image.Resampling.LANCZOS)

    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, format="PNG", optimize=True)


def extract_image_bytes(interaction: object) -> bytes | None:
    """Extract raw image bytes from a google-genai Interaction response."""
    outputs = getattr(interaction, "outputs", None) or []
    for item in outputs:
        data = getattr(item, "data", None)
        if isinstance(data, (bytes, bytearray)):
            return bytes(data)
        if isinstance(data, str):
            return base64.b64decode(data)
        inline = getattr(item, "inline_data", None)
        if inline and getattr(inline, "data", None):
            payload = inline.data
            return payload if isinstance(payload, bytes) else base64.b64decode(payload)
    return None


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print(
            "GEMINI_API_KEY is not set. Export GEMINI_API_KEY to regenerate assets via "
            "gemini-nano-banana-3, or use the pre-generated assets in frontend/public/templates/.",
            file=sys.stderr,
        )
        return 1

    from google import genai  # imported lazily so postprocess_asset can run standalone

    client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})

    for filename, spec in PROMPTS.items():
        print(f"Generating {filename} with gemini-nano-banana-3...")
        interaction = client.interactions.create(
            model="gemini-nano-banana-3",
            input=spec["prompt"],
        )
        raw = extract_image_bytes(interaction)
        if not raw:
            raise RuntimeError(f"No image data returned for {filename}")
        dest = OUT_DIR / filename
        postprocess_asset(raw, spec["kind"], dest)
        print(f"Saved {dest}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
