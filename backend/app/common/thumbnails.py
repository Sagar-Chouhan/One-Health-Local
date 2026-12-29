"""Lazy disk-cached WebP thumbnail generation for image attachments."""
import logging
import os
from pathlib import Path
from uuid import uuid4

from app.config.settings import settings

logger = logging.getLogger(__name__)

THUMB_DIR_NAME = "_thumbs"
THUMB_MAX_PX = 400
THUMB_QUALITY = 75


def thumbnail_path(attachment_id: int) -> Path:
    return settings.UPLOAD_DIR.resolve() / THUMB_DIR_NAME / f"{int(attachment_id)}.webp"


def ensure_thumbnail(attachment_id: int, source_path: Path) -> Path | None:
    """Return the cached WebP thumbnail path, generating it atomically if missing.

    Returns None when Pillow is unavailable or the source file cannot be decoded,
    allowing callers to fall back gracefully to the original image.
    """
    dest = thumbnail_path(attachment_id)
    try:
        if dest.is_file() and dest.stat().st_size > 0:
            if dest.stat().st_mtime >= source_path.stat().st_mtime:
                return dest
    except OSError:
        return None

    return _resize(source_path, dest, THUMB_MAX_PX)


def profile_thumbnail(source: Path) -> Path | None:
    dest = settings.UPLOAD_DIR.resolve() / THUMB_DIR_NAME / "profiles" / (source.name + ".webp")
    try:
        if dest.is_file() and dest.stat().st_mtime_ns >= source.stat().st_mtime_ns:
            return dest
    except OSError:
        return None
    return _resize(source, dest, 192)


def _resize(source_path: Path, dest: Path, size: int) -> Path | None:
    tmp_path: Path | None = None
    try:
        from PIL import Image, ImageOps
        with Image.open(source_path) as img:
            # Downsample JPEGs during decoding before rotating the smaller image.
            img.thumbnail((size, size), Image.Resampling.LANCZOS)
            img = ImageOps.exif_transpose(img)
            if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
                img = img.convert("RGBA")
            elif img.mode != "RGB":
                img = img.convert("RGB")


            dest.parent.mkdir(parents=True, exist_ok=True)
            tmp_path = dest.with_name(f".{dest.stem}.{uuid4().hex}.tmp")
            img.save(tmp_path, format="WEBP", quality=THUMB_QUALITY, method=2)
            os.replace(tmp_path, dest)
            tmp_path = None
        return dest
    except Exception as exc:
        logger.warning("Could not generate thumbnail for file %s: %s", source_path.name, exc)
        return None
    finally:
        if tmp_path is not None:
            try:
                tmp_path.unlink(missing_ok=True)
            except OSError:
                pass
