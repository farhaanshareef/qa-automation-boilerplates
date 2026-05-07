"""Pixel-level visual regression helper.

Mirrors the JS branch's ``imageComparison.cjs`` — a thin wrapper that compares
two PNGs and produces a numeric difference plus an optional diff image.

Implementation uses Pillow + NumPy so we have zero native build steps on
Windows. Tolerance defaults to 0.1 (10% of pixels may differ before failure),
which matches the JS pixelmatch threshold we used.
"""

from __future__ import annotations

from pathlib import Path
from typing import Sequence

import numpy as np
from PIL import Image, ImageChops


def _load(image_path: str | Path) -> np.ndarray:
    img = Image.open(image_path).convert("RGBA")
    return np.array(img)


def _zero_excluded_areas(arr: np.ndarray, excluded: Sequence[tuple[int, int, int, int]]) -> np.ndarray:
    """Set excluded rectangles to (0,0,0,0) so they won't contribute to the diff."""
    if not excluded:
        return arr
    arr = arr.copy()
    for x1, y1, x2, y2 in excluded:
        arr[y1:y2, x1:x2] = 0
    return arr


def compare_images(
    actual_path: str | Path,
    expected_path: str | Path,
    diff_output_path: str | Path | None = None,
    excluded_areas: Sequence[tuple[int, int, int, int]] = (),
    tolerance: float = 0.1,
) -> dict:
    """Compare two PNGs.

    Args:
        actual_path: path to the candidate screenshot.
        expected_path: path to the baseline screenshot.
        diff_output_path: optional location for a visual-diff PNG.
        excluded_areas: list of ``(x1, y1, x2, y2)`` rectangles to ignore.
        tolerance: max fraction of pixels that may differ before ``passed`` flips False.

    Returns a dict ``{passed, total_pixels, diff_pixels, diff_ratio}``.
    """
    actual = _load(actual_path)
    expected = _load(expected_path)

    if actual.shape != expected.shape:
        raise ValueError(
            f"Image shapes differ: actual={actual.shape}, expected={expected.shape}. "
            "Cannot compare images of different dimensions."
        )

    actual_masked = _zero_excluded_areas(actual, excluded_areas)
    expected_masked = _zero_excluded_areas(expected, excluded_areas)

    diff = np.any(actual_masked != expected_masked, axis=-1)
    diff_pixels = int(diff.sum())
    total_pixels = int(diff.size)
    diff_ratio = diff_pixels / total_pixels if total_pixels else 0.0

    if diff_output_path is not None:
        diff_img = ImageChops.difference(
            Image.fromarray(actual_masked),
            Image.fromarray(expected_masked),
        )
        Path(diff_output_path).parent.mkdir(parents=True, exist_ok=True)
        diff_img.save(diff_output_path)

    return {
        "passed": diff_ratio <= tolerance,
        "total_pixels": total_pixels,
        "diff_pixels": diff_pixels,
        "diff_ratio": diff_ratio,
    }
