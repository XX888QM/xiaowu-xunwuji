#!/usr/bin/env python3
"""压缩物品贴纸：缩到 256×256 + 256 色调色板（人眼看不出区别，体积约降到 1/6）。
改了/新画了贴纸后先跑 python3 tools/normalize_items.py [id ...]（裁边、贴底、补方，最后会调用本脚本），
单独压缩也可以：python3 tools/shrink_items.py [id ...]（不给 id 就处理全部）
可以重复跑（已经是 256 的只做量化）。原图在 git 历史里有备份。"""
import glob
import os
import sys
from PIL import Image

SIZE = 256
before = after = 0
only = set(sys.argv[1:])
for path in sorted(glob.glob(os.path.join(os.path.dirname(__file__), '..', 'images', 'items', '*.png'))):
    if only and os.path.splitext(os.path.basename(path))[0] not in only:
        continue
    before += os.path.getsize(path)
    im = Image.open(path).convert('RGBA')
    if im.size != (SIZE, SIZE):
        im = im.resize((SIZE, SIZE), Image.LANCZOS)
    im.quantize(256, method=Image.Quantize.FASTOCTREE).save(path, optimize=True)
    after += os.path.getsize(path)
print('items: %.2f MB -> %.2f MB' % (before / 1e6, after / 1e6))
