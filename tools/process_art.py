#!/usr/bin/env python3
"""把生成图收成书桌底图和透明道具。"""
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "pillow"])
    from PIL import Image


def corner_key(im):
    w, h = im.size
    pts = [(1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)]
    cols = []
    for p in pts:
        pixel = im.getpixel(p)
        cols.append(pixel[:3])
    return tuple(sum(c[i] for c in cols) // len(cols) for i in range(3))


def knock_out(im, size=320):
    im = im.convert("RGBA")
    w, h = im.size
    corners = [im.getpixel((1, 1)), im.getpixel((w - 2, 1)), im.getpixel((1, h - 2)), im.getpixel((w - 2, h - 2))]
    if all(len(px) > 3 and px[3] < 12 for px in corners):
        trimmed = trim_alpha(im)
    else:
        trimmed = trim_alpha(strip_magenta(flood_clear(im)))
    side = size
    fitted = trimmed.copy()
    fitted.thumbnail((int(side * 0.86), int(side * 0.86)), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    ox = (side - fitted.width) // 2
    oy = (side - fitted.height) // 2
    canvas.paste(fitted, (ox, oy), fitted)
    return canvas


def flood_clear(im, tol=72):
    from collections import deque

    im = im.convert("RGBA")
    w, h = im.size
    pix = im.load()
    key = corner_key(im)
    seen = bytearray(w * h)
    queue = deque()

    def consider(x, y):
        index = y * w + x
        if seen[index]:
            return
        r, g, b, _a = pix[x, y]
        if abs(r - key[0]) + abs(g - key[1]) + abs(b - key[2]) > tol:
            return
        seen[index] = 1
        queue.append((x, y))

    for x in range(w):
        consider(x, 0)
        consider(x, h - 1)
    for y in range(h):
        consider(0, y)
        consider(w - 1, y)

    while queue:
        x, y = queue.popleft()
        pix[x, y] = (0, 0, 0, 0)
        if x + 1 < w:
            consider(x + 1, y)
        if x > 0:
            consider(x - 1, y)
        if y + 1 < h:
            consider(x, y + 1)
        if y > 0:
            consider(x, y - 1)
    return im


def strip_magenta(im):
    im = im.convert("RGBA")
    pix = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a == 0:
                continue
            if r > 185 and b > 185 and g < 150:
                pix[x, y] = (0, 0, 0, 0)
            elif r > 170 and b > 95 and g < 70 and b > g * 2.5 and (r - g) > 120:
                # 偏玫红的底色（孔洞里漏网的那种）
                pix[x, y] = (0, 0, 0, 0)
            elif r > 160 and b > 160 and g < 170 and (r + b) > g * 3:
                na = int(a * max(0.0, min(1.0, (g - 12.0) / 243.0)))
                pix[x, y] = (0, 0, 0, 0) if na < 20 else (255, 255, 255, na)
    return im


def trim_alpha(im):
    bbox = im.getbbox()
    if not bbox:
        return im
    return im.crop(bbox)


def save_desk(src, dst):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    target_w = 900
    if w > target_w:
        nh = round(h * (target_w / w))
        im = im.resize((target_w, nh), Image.Resampling.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "JPEG", quality=80, optimize=True)


def main():
    root = Path(__file__).resolve().parents[1]
    raw = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "images" / "raw"
    items = root / "images" / "items"
    items.mkdir(parents=True, exist_ok=True)
    if not raw.exists():
        print("no raw folder", raw)
        return
    for path in sorted(raw.iterdir()):
        if path.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
            continue
        if path.stem == "desk":
            save_desk(path, root / "images" / "desk.jpg")
            print("desk", path.name)
            continue
        out = items / (path.stem + ".png")
        knock_out(Image.open(path)).save(out, "PNG", optimize=True)
        print(path.name, "->", out.name, out.stat().st_size)


if __name__ == "__main__":
    main()
