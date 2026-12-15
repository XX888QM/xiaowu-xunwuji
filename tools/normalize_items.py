#!/usr/bin/env python3
"""一次性规整物品贴纸：按不透明区域裁边 → 内容底边贴到画面底、水平居中、补成正方形 → 缩到 256×256
→ 调 tools/shrink_items.py 压成 256 色。最后量一遍每张“内容占方片的比例”，写进 js/world/sticker-box.js
（view.js 用它：立着的点选按内容框算，平躺的把内容挪到位置点正中）。
用法：python3 tools/normalize_items.py [id ...]（不给 id 就处理全部）。可以重复跑：已经规整过的不再动。
加 --sheet 路径.png 另存一张全物品对照图（按 items.js 的大小档缩放，底下画一条地面线，看有没有悬空）。"""
import glob
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
ITEMS = os.path.join(ROOT, 'images', 'items')
BOX_JS = os.path.join(ROOT, 'js', 'world', 'sticker-box.js')
SIZE = 256
ALPHA = 24  # 不透明度超过它才算内容（抗锯齿的毛边不算）
MARGIN = 0.015  # 上边和左右留一点点空，底边不留


def content_box(im):
    return im.split()[3].point(lambda v: 255 if v > ALPHA else 0).getbbox()


def already_done(im, b):
    w, h = b[2] - b[0], b[3] - b[1]
    left, right = b[0], im.width - b[2]
    side = max(w, h)
    return b[3] >= im.height - 1 and abs(left - right) <= 2 and side >= im.width * (1 - 2 * MARGIN) - 3


def normalize(path):
    im = Image.open(path).convert('RGBA')
    b = content_box(im)
    if not b or already_done(im, b):
        return False
    crop = im.crop(b)
    w, h = crop.size
    side = max(w, h)
    m = int(round(side * MARGIN))
    square = side + 2 * m
    canvas = Image.new('RGBA', (square, square), (0, 0, 0, 0))
    canvas.paste(crop, ((square - w) // 2, square - h))
    # 预乘透明度再缩放，边缘不会混进透明像素的黑色
    out = canvas.convert('RGBa').resize((SIZE, SIZE), Image.LANCZOS).convert('RGBA')
    out.save(path)
    return True


def measure():
    boxes = {}
    for path in sorted(glob.glob(os.path.join(ITEMS, '*.png'))):
        im = Image.open(path).convert('RGBA')
        b = content_box(im)
        if not b:
            continue
        boxes[os.path.splitext(os.path.basename(path))[0]] = [round((b[2] - b[0]) / im.width, 2), round((b[3] - b[1]) / im.height, 2)]
    lines = ['// 由 tools/normalize_items.py 生成，别手改：每张贴纸的内容占方片的 [宽, 高] 比例（内容底边贴着方片底边、水平居中）',
             'module.exports = {']
    for k, v in boxes.items():
        lines.append("  %s: [%s, %s]," % (json.dumps(k) if '-' in k else k, v[0], v[1]))
    lines.append('}')
    with open(BOX_JS, 'w') as f:
        f.write('\n'.join(lines) + '\n')
    return boxes


def item_sizes():
    """从 items.js 读每件的大小档（size 字段）"""
    js = "const {ITEMS}=require(%s);console.log(JSON.stringify(Object.fromEntries(ITEMS.map(i=>[i.id,[i.size||1,i.name]]))))" % json.dumps(os.path.join(ROOT, 'js', 'game', 'items.js'))
    return json.loads(subprocess.check_output(['node', '-e', js]))


def sheet(path):
    meta = item_sizes()
    ids = sorted(meta)
    cell, cols = 150, 12
    rows = (len(ids) + cols - 1) // cols
    img = Image.new('RGB', (cols * cell, rows * (cell + 22)), (255, 248, 238))
    d = ImageDraw.Draw(img)
    for i, id in enumerate(ids):
        x0, y0 = (i % cols) * cell, (i // cols) * (cell + 22)
        ground = y0 + cell - 8
        d.line([(x0 + 6, ground), (x0 + cell - 6, ground)], fill=(58, 42, 34), width=2)
        s = int(round(118 * meta[id][0]))
        sticker = Image.open(os.path.join(ITEMS, id + '.png')).convert('RGBA').resize((s, s), Image.LANCZOS)
        img.paste(sticker, (x0 + (cell - s) // 2, ground - s), sticker)
        d.text((x0 + 6, y0 + cell - 2), '%s %s' % (id, meta[id][0]), fill=(58, 42, 34))
    img.save(path)
    print('sheet', path)


if __name__ == '__main__':
    args = sys.argv[1:]
    sheet_path = None
    if '--sheet' in args:
        k = args.index('--sheet')
        sheet_path = args[k + 1]
        args = args[:k] + args[k + 2:]
    only = set(args)
    changed = []
    for path in sorted(glob.glob(os.path.join(ITEMS, '*.png'))):
        id = os.path.splitext(os.path.basename(path))[0]
        if only and id not in only:
            continue
        if normalize(path):
            changed.append(id)
    if changed:
        subprocess.check_call([sys.executable, os.path.join(HERE, 'shrink_items.py')] + changed)
    boxes = measure()
    print('规整了 %d 张，量了 %d 张 → %s' % (len(changed), len(boxes), os.path.relpath(BOX_JS, ROOT)))
    if sheet_path:
        sheet(sheet_path)
