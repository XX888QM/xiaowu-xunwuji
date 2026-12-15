#!/usr/bin/env python3
# 分享卡片图：python3 tools/make_share.py
# 先用 tools/shot.mjs 现场截全屋带贴纸的 3D 图，再用 PIL 合成（大字 + 几个物品贴纸 + 放大镜），输出到 images/share/：
#   default.jpg  500×400（5:4）“房子乱了，你能找到吗？”   —— 平时转发
#   relay.jpg    500×400  “剩下的交给你！”               —— 接力
#   daily.jpg    500×400  “今天这栋你能比我快吗”         —— 每日一房
#   report.jpg   500×400  “我们一起找完啦！”             —— 接力回报
#   timeline.jpg 400×400（朋友圈卡片按正方形显示）
# 每张压到 < 100KB。房子或贴纸改了以后重跑一次即可。
import glob
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'images', 'share')
INK = (58, 42, 34)
BUTTER = (255, 229, 106)
PAPER = (255, 248, 238)
LIMIT = 100 * 1024
SCALE = 2  # 先按 2 倍画，最后缩小，边缘更顺

CARDS = [
    ('default', (500, 400), '房子乱了，你能找到吗？'),
    ('relay', (500, 400), '剩下的交给你！'),
    ('daily', (500, 400), '今天这栋你能比我快吗'),
    ('report', (500, 400), '我们一起找完啦！'),
    ('timeline', (400, 400), '房子乱了，\n你能找到吗？'),
]
# (物品 id, 中心 x 比例, 中心 y 比例, 宽度比例, 旋转角度)；最后一个套在放大镜里
STICKERS = [
    ('bear', 0.12, 0.80, 0.19, 12),
    ('duck', 0.08, 0.45, 0.13, -10),
    ('balloon', 0.93, 0.40, 0.13, 8),
    ('rocket', 0.84, 0.77, 0.15, -14),
]


def font(size):
    # 圆体（和游戏里一致）→ 冬青黑 → 黑体
    for path, index in [(p, 2) for p in glob.glob('/System/Library/AssetsV2/*/*/AssetData/Yuanti.ttc')] + [
        ('/System/Library/Fonts/Hiragino Sans GB.ttc', 1),
        ('/System/Library/Fonts/STHeiti Medium.ttc', 0),
    ]:
        try:
            return ImageFont.truetype(path, size, index=index)
        except OSError:
            continue
    sys.exit('找不到中文字体')


# 镜头（world-dev.html 的参数）：比默认全景近一点，房子占满画面又不被切边；方图往下挪，给两行大字让位
CAMERA = {(5, 4): 'dist=30&tx=-0.6&tz=0', (1, 1): 'dist=36&tx=-2.2&tz=-2'}


def shoot(ratio, tmp):
    w, h = 250 * ratio[0], 250 * ratio[1]
    out = os.path.join(tmp, 'house_%dx%d.png' % (w, h))
    query = 'w=%d&h=%d&dpr=2&items=1&%s' % (w, h, CAMERA[ratio])
    subprocess.run(['node', os.path.join(ROOT, 'tools', 'shot.mjs'), query, out],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return Image.open(out).convert('RGB')


def sticker(item_id, width, angle):
    # 物品贴纸外面包一圈白边 + 一圈墨线，像真的贴纸
    src = Image.open(os.path.join(ROOT, 'images', 'items', item_id + '.png')).convert('RGBA')
    pad = width // 8
    src = src.resize((width, width), Image.LANCZOS)
    img = Image.new('RGBA', (width + pad * 2, width + pad * 2), (0, 0, 0, 0))
    img.paste(src, (pad, pad), src)
    alpha = img.getchannel('A')
    white = alpha.filter(ImageFilter.MaxFilter(2 * (width // 22) + 1))
    ink = white.filter(ImageFilter.MaxFilter(5))
    out = Image.new('RGBA', img.size, INK + (0,))
    out.putalpha(ink)
    out.paste(Image.new('RGBA', img.size, PAPER + (255,)), (0, 0), white)
    out.paste(img, (0, 0), img)
    return out.rotate(angle, resample=Image.BICUBIC, expand=True)


def paste_with_shadow(base, img, cx, cy):
    x, y = int(cx - img.width / 2), int(cy - img.height / 2)
    shadow = Image.new('RGBA', img.size, INK + (0,))
    shadow.putalpha(img.getchannel('A').point(lambda a: a * 0.3).filter(ImageFilter.GaussianBlur(6)))
    base.alpha_composite(shadow, (x + 6, y + 10))
    base.alpha_composite(img, (x, y))


def magnifier(base, cx, cy, r):
    d = ImageDraw.Draw(base)
    hx, hy = cx + r * 0.72, cy + r * 0.72
    d.line([(hx, hy), (hx + r * 0.75, hy + r * 0.75)], fill=INK, width=int(r * 0.32))
    d.line([(hx + r * 0.1, hy + r * 0.1), (hx + r * 0.68, hy + r * 0.68)], fill=(255, 138, 52), width=int(r * 0.18))
    glass = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ImageDraw.Draw(glass).ellipse([cx - r, cy - r, cx + r, cy + r], fill=(185, 236, 255, 110))
    base.alpha_composite(glass)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=INK, width=int(r * 0.13))
    d.ellipse([cx - r * 0.9, cy - r * 0.9, cx + r * 0.9, cy + r * 0.9], outline=(255, 255, 255), width=int(r * 0.05))
    d.arc([cx - r * 0.7, cy - r * 0.7, cx + r * 0.7, cy + r * 0.7], 200, 250, fill=(255, 255, 255), width=int(r * 0.08))


def title(base, text):
    # 大字：黄字墨边 + 往下错开的一层墨色当影子；'\n' 分行，按最宽一行定字号
    lines = text.split('\n')
    w = base.width
    size = int(w * (0.13 if len(lines) > 1 else 0.11))
    while True:
        f = font(size)
        if max(f.getlength(t) for t in lines) <= w * 0.9 or size < 20:
            break
        size -= 2
    stroke = max(4, size // 9)
    d = ImageDraw.Draw(base)
    y = base.height * 0.035
    for t in lines:
        x = (w - f.getlength(t)) / 2
        d.text((x, y + stroke * 1.2), t, font=f, fill=INK, stroke_width=stroke, stroke_fill=INK)
        d.text((x, y), t, font=f, fill=BUTTER, stroke_width=stroke, stroke_fill=INK)
        y += size * 1.12


def compose(house, size, text):
    W, H = size[0] * SCALE, size[1] * SCALE
    base = house.resize((W, H), Image.LANCZOS).convert('RGBA')
    # 顶上一层淡淡的白，让大字更醒目
    fade = Image.new('L', (1, H))
    for yy in range(H):
        fade.putpixel((0, yy), int(max(0, 1 - yy / (H * 0.3)) * 120))
    veil = Image.new('RGBA', (W, H), (255, 255, 255, 0))
    veil.putalpha(fade.resize((W, H)))
    base.alpha_composite(veil)
    unit = min(W, H * 1.25)
    for i, (item, fx, fy, fw, rot) in enumerate(STICKERS):
        sw = int(unit * fw)
        cx, cy = W * fx, H * fy
        if i == len(STICKERS) - 1:
            magnifier(base, cx, cy, sw * 0.78)
        paste_with_shadow(base, sticker(item, sw, rot), cx, cy)
    title(base, text)
    return base.convert('RGB').resize(size, Image.LANCZOS)


def save(img, path):
    for q in range(90, 40, -4):
        img.save(path, 'JPEG', quality=q, optimize=True, progressive=True)
        if os.path.getsize(path) < LIMIT * 0.9:
            return q
    sys.exit('压不到 100KB 以下：' + path)


def main():
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        shots = {}
        for name, size, text in CARDS:
            ratio = (5, 4) if size[0] != size[1] else (1, 1)
            if ratio not in shots:
                shots[ratio] = shoot(ratio, tmp)
            img = compose(shots[ratio], size, text)
            path = os.path.join(OUT, name + '.jpg')
            q = save(img, path)
            kb = os.path.getsize(path) / 1024
            assert img.size == size and kb < 100, (path, img.size, kb)
            print('%-13s %dx%d  %.1fKB  q=%d  %s' % (name + '.jpg', size[0], size[1], kb, q, text.replace('\n', '')))


if __name__ == '__main__':
    main()
