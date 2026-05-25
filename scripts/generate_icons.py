from __future__ import annotations

import math
import os
import struct
import zlib


PURPLE = (124, 58, 237)
BLUE = (37, 99, 235)
WHITE = (255, 255, 255)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def blend_pixel(dst, src):
    sr, sg, sb, sa = src
    if sa <= 0:
      return dst
    dr, dg, db, da = dst
    alpha = sa / 255.0
    out_a = alpha + da / 255.0 * (1 - alpha)
    if out_a == 0:
        return (0, 0, 0, 0)
    out_r = int((sr * alpha + dr * (da / 255.0) * (1 - alpha)) / out_a)
    out_g = int((sg * alpha + dg * (da / 255.0) * (1 - alpha)) / out_a)
    out_b = int((sb * alpha + db * (da / 255.0) * (1 - alpha)) / out_a)
    return (out_r, out_g, out_b, int(out_a * 255))


def set_pixel(pixels, size, x, y, color):
    if 0 <= x < size and 0 <= y < size:
        idx = y * size + x
        pixels[idx] = blend_pixel(pixels[idx], color)


def draw_circle_gradient(pixels, size):
    radius = size * 0.5 - max(1.0, size * 0.04)
    center = (size - 1) / 2
    feather = max(1.2, size * 0.06)

    for y in range(size):
        for x in range(size):
            dx = x - center
            dy = y - center
            dist = math.hypot(dx, dy)
            edge = radius - dist
            if edge <= -feather:
                continue

            alpha = 1.0
            if edge < feather:
                alpha = max(0.0, min(1.0, (edge + feather) / (2 * feather)))

            t = ((x / (size - 1)) + (y / (size - 1))) / 2
            r = int(lerp(PURPLE[0], BLUE[0], t))
            g = int(lerp(PURPLE[1], BLUE[1], t))
            b = int(lerp(PURPLE[2], BLUE[2], t))
            set_pixel(pixels, size, x, y, (r, g, b, int(alpha * 255)))


def point_to_segment_distance(px, py, x1, y1, x2, y2):
    dx = x2 - x1
    dy = y2 - y1
    if dx == 0 and dy == 0:
        return math.hypot(px - x1, py - y1)
    t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    proj_x = x1 + t * dx
    proj_y = y1 + t * dy
    return math.hypot(px - proj_x, py - proj_y)


def draw_stroke(pixels, size, x1, y1, x2, y2, width, color):
    min_x = max(0, int(math.floor(min(x1, x2) - width - 2)))
    max_x = min(size - 1, int(math.ceil(max(x1, x2) + width + 2)))
    min_y = max(0, int(math.floor(min(y1, y2) - width - 2)))
    max_y = min(size - 1, int(math.ceil(max(y1, y2) + width + 2)))

    feather = max(0.75, width * 0.45)
    radius = width / 2

    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            dist = point_to_segment_distance(x + 0.5, y + 0.5, x1, y1, x2, y2)
            if dist > radius + feather:
                continue
            if dist <= radius:
                alpha = 1.0
            else:
                alpha = 1 - (dist - radius) / feather
            set_pixel(pixels, size, x, y, (*color, int(alpha * 255)))


def draw_edit_icon(pixels, size):
    body_width = size * 0.17
    draw_stroke(
        pixels, size,
        size * 0.34, size * 0.69,
        size * 0.68, size * 0.35,
        body_width,
        WHITE,
    )
    draw_stroke(
        pixels, size,
        size * 0.30, size * 0.76,
        size * 0.41, size * 0.74,
        body_width * 0.62,
        WHITE,
    )
    draw_stroke(
        pixels, size,
        size * 0.59, size * 0.28,
        size * 0.75, size * 0.44,
        body_width * 0.55,
        WHITE,
    )


def write_png(path, size, pixels):
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        row = pixels[y * size:(y + 1) * size]
        for r, g, b, a in row:
            raw.extend((r, g, b, a))

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    png = bytearray(b"\x89PNG\r\n\x1a\n")
    png += chunk(b"IHDR", struct.pack("!IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), level=9))
    png += chunk(b"IEND", b"")

    with open(path, "wb") as file:
        file.write(png)


def build_icon(size: int):
    pixels = [(0, 0, 0, 0) for _ in range(size * size)]
    draw_circle_gradient(pixels, size)
    draw_edit_icon(pixels, size)
    return pixels


def main():
    base_dir = os.path.dirname(os.path.dirname(__file__))
    asset_dir = os.path.join(base_dir, "src", "assets")
    os.makedirs(asset_dir, exist_ok=True)

    for size in (16, 32, 48, 128):
        path = os.path.join(asset_dir, f"icon-{size}.png")
        write_png(path, size, build_icon(size))
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
