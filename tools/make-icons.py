#!/usr/bin/env python3
"""Generate the X Reel icons with the Python standard library only.

The icon is a rounded dark square with a blue play triangle.
Run from the repo root: python3 tools/make-icons.py
"""

import math
import os
import struct
import zlib

BACKGROUND = (15, 20, 25)
ACCENT = (29, 155, 240)
SUPERSAMPLE = 4
SIZES = (16, 48, 128)

# Play triangle in normalized coordinates, pointing right.
TRIANGLE = ((0.36, 0.25), (0.36, 0.75), (0.76, 0.50))


def rounded_square_distance(x, y, size, radius):
    half = size / 2.0
    qx = abs(x - half) - (half - radius)
    qy = abs(y - half) - (half - radius)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - radius


def in_triangle(x, y, size):
    px, py = x / size, y / size
    (ax, ay), (bx, by), (cx, cy) = TRIANGLE
    d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by)
    d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy)
    d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay)
    has_negative = d1 < 0 or d2 < 0 or d3 < 0
    has_positive = d1 > 0 or d2 > 0 or d3 > 0
    return not (has_negative and has_positive)


def render(size):
    radius = size * 0.22
    step = 1.0 / SUPERSAMPLE
    samples = SUPERSAMPLE * SUPERSAMPLE
    pixels = bytearray(size * size * 4)
    for y in range(size):
        for x in range(size):
            inside = 0
            play = 0
            for sy in range(SUPERSAMPLE):
                for sx in range(SUPERSAMPLE):
                    px = x + (sx + 0.5) * step
                    py = y + (sy + 0.5) * step
                    if rounded_square_distance(px, py, size, radius) <= 0:
                        inside += 1
                        if in_triangle(px, py, size):
                            play += 1
            offset = (y * size + x) * 4
            if inside == 0:
                pixels[offset : offset + 4] = b"\x00\x00\x00\x00"
                continue
            mix = play / inside
            red = BACKGROUND[0] + (ACCENT[0] - BACKGROUND[0]) * mix
            green = BACKGROUND[1] + (ACCENT[1] - BACKGROUND[1]) * mix
            blue = BACKGROUND[2] + (ACCENT[2] - BACKGROUND[2]) * mix
            alpha = round(255 * inside / samples)
            pixels[offset : offset + 4] = bytes((round(red), round(green), round(blue), alpha))
    return pixels


def write_png(path, size, pixels):
    raw = bytearray()
    stride = size * 4
    for y in range(size):
        raw.append(0)
        raw.extend(pixels[y * stride : (y + 1) * stride])

    def chunk(tag, data):
        body = struct.pack(">I", len(data)) + tag + data
        return body + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as handle:
        handle.write(png)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "..", "src", "icons")
    os.makedirs(out, exist_ok=True)
    for size in SIZES:
        path = os.path.join(out, f"icon{size}.png")
        write_png(path, size, render(size))
        print(f"wrote {os.path.relpath(path)}")


if __name__ == "__main__":
    main()
