"""生成六屋旅行纪念章。渲染和导出均指定独立的空目录，不覆盖旧图。

blender -b --factory-startup --python-exit-code 1 -P tools/make_souvenirs.py -- 渲染目录 [--draft]
python3 tools/make_souvenirs.py 渲染目录 交付目录
交付目录内含 souvenirs 图片目录和合图，工程保存在渲染目录。
"""
import argparse
import subprocess
import sys
import tempfile
from math import cos, sin, pi
from pathlib import Path

TITLE = '六屋旅行纪念章'
UP = (0, 0, 0)
GRASS, LEAF, LIME = '39AD69', '14886C', '9DD43D'
BLUE, SKY, OCEAN = '2986DA', '73DBFF', '1BAECD'
PINK, BERRY, ROSE = 'FF93BD', 'D92952', 'FF5F8C'
SNOW, LEMON, BISCUIT = 'F6FDFF', 'FFE262', 'F79540'


def group(pos, parent=None, tilt=0, size=1):
    obj = art.insert(None, pos, (0, 0, tilt), parent)
    obj.scale = (size,) * 3
    return obj


def disc_z(p, color, pos, r, h, bevel):
    return disc(p, color, pos, r, h, bevel, UP)


def cone(p, color, pos, lower, upper, h, bevel, rot=UP):
    shape = bmesh.new()
    bmesh.ops.create_cone(shape, segments=48, radius1=lower, radius2=upper, depth=h, cap_ends=True)
    # 限制顶面倒角，避免松树尖和雪峰的小圆面在求值时压成零面积。
    return art.mesh(shape, color, pos, rot, p, min(bevel, upper*.85))


def base(top, bottom):
    pedestal = group((0, 0, 0))
    pedestal.scale.y = .79
    disc_z(pedestal, bottom, (0, 0, -.21), 1.472, .289, .121)
    disc_z(pedestal, GOLD, (0, 0, -.167), 1.494, .092, .044)
    disc_z(pedestal, top, (0, 0, -.072), 1.532, .226, .104)


def flower(x, y, z, color, size=1):
    plant = group((x, y, z), size=size)
    for j in range(5):
        a = j * pi * .4
        ball(plant, color, (.088*sin(a), 0, .088*cos(a)), .068)
    ball(plant, GOLD, (0, -.05, 0), .061)


def pine(pos, size, snowy=False):
    trunk = group(pos, size=size)
    disc_z(trunk, EAR, (0, 0, .29), .144, .59, .052)
    for i, color in enumerate((DEEP, LEAF, GRASS)):
        z = .768 + i*.436
        r = .596-i*.08
        cone(trunk, color, (0, 0, z), r, .052, .916, .122)
        if snowy:
            cone(trunk, SNOW, (0, 0, z+.127), r*.877, .043, .811, .103)


def tree(pos, size=1, tint=LIME):
    trunk = group(pos, size=size)
    disc_z(trunk, EAR, (0, 0, .354), .104, .716, .045)
    ball(trunk, tint, (0, 0, .876), (.349, .326, .475), taper=.18)
    ball(trunk, GRASS, (-.162, -.074, .703), (.255, .228, .289))


def classic():
    base('A7D94E', LEAF)
    house = group((.057, .191, .937), tilt=-7, size=.843)
    # 沿用首页的红瓦小屋，附加花园和信箱。
    old = set(art.scene.objects)
    art.cottage()
    for obj in set(art.scene.objects)-old:
        if obj.parent is None:
            obj.parent = house
    tree((-1.024, .16, .02), 1.24)
    for x, y, z, tint in ((-.969, -.189, 1.075, PINK), (-1.268, -.18, .85, CREAM),
                           (-.663, -.78, .29, CORAL), (-.897, -.573, .161, LEMON)):
        ball(None, GRASS, (x, y+.081, z-.059), .162)
        flower(x, y-.04, z, tint)
    for i in range(2):
        ball(None, CREAM, (.302-i*.179, -.831-i*.205, .041), (.247-i*.045, .109, .044))
    mail = group((1.036, -.533, .03), tilt=-19)
    disc_z(mail, EAR, (0, 0, .318), .064, .646, .026)
    box(mail, RED, (0, 0, .617), (.52, .491, .384), .142)
    box(mail, CORAL, (0, -.222, .598), (.475, .096, .318), .046)
    box(mail, CREAM, (0, -.269, .627), (.308, .035, .079), .017)
    box(mail, HONEY, (.243, .005, .837), (.053, .065, .426), .023)
    box(mail, HONEY, (.318, .005, 1.021), (.201, .083, .135), .038)


def beach():
    base('4FE1ED', BLUE)
    tower = group((-.45, .185, 0), tilt=12)
    ball(tower, 'FFE092', (0, 0, .088), (.868, .813, .252))
    for i, tint in enumerate((CREAM, RED, CREAM, RED)):
        cone(tower, tint, (0, 0, .342+i*.357), .561-i*.054, .504-i*.054, .398, .028)
    disc_z(tower, INK, (0, 0, 1.632), .536, .166, .07)
    disc_z(tower, LEMON, (0, 0, 1.921), .333, .477, .075)
    for x in (-.221, .221):
        box(tower, INK, (x, -.246, 1.91), (.057, .073, .482), .028)
    cone(tower, CORAL, (0, 0, 2.291), .551, .082, .383, .074)
    ball(tower, GOLD, (0, 0, 2.474), .103)
    disc(tower, INK, (0, -.459, 1.042), .132, .08, .021)
    ring(tower, GOLD, (0, -.483, 1.042), .134, .028)
    box(tower, DEEP, (0, -.521, .476), (.262, .123, .379), .059)
    boat = group((.786, -.386, .204), tilt=-13)
    boat.rotation_euler.y = -.12
    profile(boat, BISCUIT, (0, 0, 0), [(-.583, .138), (.591, .138), (.34, -.139), (-.361, -.139)], .414, .058)
    for x in (-.217, .046, .308):
        disc(boat, INK, (x, -.204, .021), .052, .051, .012)
    box(boat, EAR, (0, .019, .634), (.054, .075, 1.122), .022)
    profile(boat, SNOW, (-.006, -.017, .189), [(-.516, 0), (.013, 0), (.013, .874)], .089, .035)
    profile(boat, HONEY, (.021, .001, .193), [(-.017, 0), (.464, 0), (-.017, .706)], .092, .035)
    profile(boat, CORAL, (0, 0, 1.13), [(0, -.106), (.334, 0), (0, .095)], .07, .027)
    for x, y, r in ((-1.112, -.481, .352), (-.568, -.791, .414),
                    (.03, -.93, .349), (.663, -.804, .358), (1.169, -.589, .243)):
        ball(None, OCEAN, (x, y, .067), (r, .236, .134))
        pipe(None, WHITE, [(x-r*.677, y-.08, .128), (x-.024, y-.128, .189), (x+r*.681, y-.096, .157)], .036)


def forest():
    base('88C852', DEEP)
    pine((-.816, .201, 0), 1.253)
    pine((.963, .417, 0), .825)
    p = group((.297, -.191, .012), tilt=-10)
    cone(p, CREAM, (0, 0, .656), .669, .467, 1.27, .155)
    cap = group((.041, 0, 1.279), p)
    cap.rotation_euler.y = -.112
    ball(cap, 'FFC897', (0, 0, -.043), (.963, .936, .218))
    ball(cap, 'F64139', (0, 0, .151), (.993, .969, .783), taper=.342)
    for x, y, z, size in ((-.45, -.816, .416, .142), (.166, -.754, .612, .173),
                           (.674, -.664, .319, .12), (-.195, -.359, .831, .105)):
        ball(cap, CREAM, (x, y, z), (size, size*.58, size))
    door = group((0, -.566, .389), p)
    arch = [(-.322, -.376), (.322, -.376)]
    arch.extend((.322*cos(i*pi/16), .158+.322*sin(i*pi/16)) for i in range(17))
    profile(door, EAR, (0, 0, 0), arch, .191, .063)
    disc(door, 'FFDE5F', (0, -.098, .142), .137, .057, .023)
    ring(door, COCOA, (0, -.129, .142), .135, .026)
    ball(door, GOLD, (.196, -.114, -.114), .054)
    for x, y, r in ((-1.096, -.405, .255), (-.768, -.587, .313), (1.046, -.39, .311)):
        ball(None, LIME, (x, y, .178), (r, r, r*1.24))
        flower(x, y-r*.954, .274, LEMON if x < 0 else PINK, .874)
    for x, y, r in ((-.628, -.894, .198), (-.979, -.721, .135)):
        disc_z(None, CREAM, (x, y, r*.73), r*.433, r*1.271, r*.195)
        ball(None, BISCUIT, (x, y, r*1.525), (r, r, r*.788), taper=.23)


def city():
    base('7C93A9', INK)
    for x, y, h, color, angle in ((.015, .441, 2.067, BLUE, 14), (-.747, .139, 1.407, CORAL, 14),
                                  (.829, .115, 1.589, JADE, -12)):
        p = group((x, y, 0), tilt=angle)
        box(p, color, (0, 0, h/2), (.833, .773, h), .099)
        box(p, CREAM, (0, 0, h), (.878, .797, .126), .059)
        if h > 2:
            box(p, '3483C1', (0, 0, h+.14), (.492, .5, .257), .074)
            disc_z(p, INK, (0, 0, h+.354), .038, .366, .018)
            ball(p, RED, (0, 0, h+.554), .089)
        for j in range(round(h/.393)):
            for k in (-1, 1):
                tint = 'FFE677' if (j+k) % 3 == 0 else 'D2F1F4'
                box(p, tint, (.178*k, -.374, h-.315-j*.353), (.214, .087, .215), .043)
    for s in (-1, 1):
        tree((s*1.117, -.351, .01), .677)
    car = group((.087, -.678, .26), tilt=-14)
    box(car, HONEY, (0, 0, .05), (1.666, .735, .48), .21)
    box(car, BISCUIT, (-.077, 0, .305), (1.106, .655, .601), .18)
    box(car, INK, (-.077, 0, .36), (1.024, .704, .437), .147)
    box(car, HONEY, (-.083, 0, .59), (.98, .694, .135), .063)
    box(car, HONEY, (-.109, 0, .385), (.09, .738, .412), .041)
    box(car, CREAM, (-.125, 0, .702), (.244, .291, .15), .056)
    for x in (-.352, .149):
        box(car, '89CFFF', (x, -.354, .417), (.046, .025, .163), .012, (0, 24, 0))
    for s in (-1, 1):
        disc(car, INK, (s*.496, -.313, -.041), .205, .193, .057)
        disc(car, CREAM, (s*.496, -.396, -.041), .099, .086, .024)
        ball(car, LEMON, (.767, s*.193, .111), .089)


def snow():
    base('C7EFFF', BLUE)
    for x, y, size, color in ((.4, .373, 1, '6BA4E8'), (-.553, .552, .774, '92CEFB')):
        p = group((x, y, .02*size), size=size)
        cone(p, color, (0, 0, 1.109), .989, .096, 2.215, .121)
        cone(p, 'D8EEFF', (0, 0, 1.983), .54, .049, 1.115, .122)
        for dx, z in ((-.281, 1.487), (.036, 1.424), (.309, 1.479)):
            ball(p, 'D8EEFF', (dx, -.361 if dx > .1 or dx < 0 else -.411, z),
                 (.15, .121, .215), (19, -dx*39, 0))
    pine((1.065, -.277, .022), .556, True)
    for x, y, size in ((.464, -.685, .321), (.845, -.553, .267), (-.95, -.528, .312)):
        ball(None, SNOW, (x, y, .071), (size, size, size*.686))
    man = group((-.486, -.414, .011), tilt=13)
    ball(man, SNOW, (0, 0, .439), (.595, .534, .509))
    ball(man, SNOW, (0, 0, 1.137), (.533, .502, .488))
    for s in (-1, 1):
        art.eye(man, (s*.198, -.461, 1.192), .056)
        ball(man, BLUSH, (s*.291, -.421, 1.096), (.076, .027, .044), (0, 0, s*32))
        ball(man, SNOW, (s*.52, -.107, .567), .169)
    cone(man, 'FF701F', (0, -.565, 1.127), .097, .015, .273, .026, (90, 0, 0))
    for z in (.285, .503):
        ball(man, INK, (0, -.511, z), .051)
    ball(man, RED, (0, 0, .839), (.566, .516, .164))
    box(man, CORAL, (-.24, -.474, .624), (.212, .125, .549), .059, (-8, 16, 0))
    hat = group((0, -.006, 1.492), man)
    hat.rotation_euler.y = -.177
    ball(hat, JADE, (0, 0, .042), (.475, .444, .353))
    disc_z(hat, DEEP, (0, 0, -.025), .516, .156, .074)
    ball(hat, HONEY, (0, 0, .42), .153)


def sweet():
    base('FFF1C4', ROSE)
    p = group((-.103, -.038, .02))
    for j, tint in enumerate((BISCUIT, CREAM, ROSE, 'FFBF64', CREAM)):
        disc_z(p, tint, (0, 0, .183 + j*.225), 1.048-j*.016, .317, .093)
    disc_z(p, PINK, (0, 0, 1.243), 1.077, .328, .144)
    for i in range(16):
        a = i*pi/8
        ball(p, PINK, (.939*sin(a), .939*cos(a), 1.121), (.185, .185, .22+(i%3)*.093))
    for j in range(9):
        a = j*2*pi/9
        ball(p, 'FFF8CF', (.722*sin(a), .722*cos(a), 1.411), (.195, .195, .227), taper=.42)
    fruit = group((-.339, -.036, 1.766), p)
    ball(fruit, BERRY, (0, 0, 0), (.45, .415, .435))
    ball(fruit, 'FFCDD9', (-.204, -.311, .197), (.073, .036, .096), (0, 31, 0))
    pipe(fruit, COCOA, [(0, 0, .369), (.042, .021, .65), (.259, .055, .862)], .043)
    ball(fruit, GRASS, (-.167, .032, .718), (.301, .102, .126), (0, 24, 0))
    candy = group((.771, .079, 1.964), p, tilt=-14)
    candy.rotation_euler.y = .32
    disc_z(candy, CREAM, (0, 0, -.596), .062, .865, .031)
    disc(candy, CREAM, (0, 0, 0), .458, .226, .097)
    points = []
    for i in range(41):
        a = i*.296
        r = .087 + i*.00696
        points.append((r*sin(a), -.116, r*cos(a)))
    pipe(candy, MINT, points, .052)
    for x, y, r in ((.915, -.699, .241), (1.153, -.372, .179), (-1.066, -.474, .218)):
        ball(None, ROSE if x < 0 else JADE, (x, y, r), r)


SCENES = (classic, beach, forest, city, snow, sweet)


def checked_write(path, operation, **kwargs):
    try:
        status = operation(**kwargs)
    except Exception as error:
        raise RuntimeError(f'写入失败 {path}') from error
    if 'FINISHED' not in status or not path.is_file() or not path.stat().st_size:
        raise RuntimeError(f'未完成写入 {path}（{status}）')


def render(folder, draft):
    if not bpy.app.background:
        raise RuntimeError('请在独立后台进程运行')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, build in enumerate(SCENES):
        name = build.__name__
        scene = bpy.data.scenes.new(name) if i else bpy.context.scene
        art.scene = scene
        scene.name = name
        scene.render.engine = 'CYCLES'
        scene.cycles.samples = 5 if draft else 28
        scene.cycles.max_bounces = 5
        scene.cycles.use_denoising = True
        scene.render.film_transparent = True
        scene.render.resolution_percentage = 100
        scene.render.resolution_x = scene.render.resolution_y = 344 if draft else 680
        scene.render.image_settings.file_format = 'PNG'
        scene.render.image_settings.color_mode = 'RGBA'
        scene.view_settings.view_transform = 'Khronos PBR Neutral'
        scene.world = bpy.data.worlds.new('漫反射')
        scene.world.color = (.412, .423, .489)
        for label, pos, watts, diameter, color in (
            ('主光', (-3.8, -4.5, 6), 701, 4, (1, .89, .79)),
            ('补光', (3.7, -4, 2.7), 253, 4.6, (.83, .91, 1)),
            ('轮廓', (2.5, 3.2, 5.1), 874, 3, (1, .89, .72)),
        ):
            lamp = bpy.data.lights.new(label, 'AREA')
            lamp.energy, lamp.size, lamp.color = watts, diameter, color
            obj = art.insert(lamp, pos)
            obj.rotation_euler = (Vector((0, 0, 1))-obj.location).to_track_quat('-Z', 'Y').to_euler()
        cam = bpy.data.cameras.new('纪念章')
        cam.type = 'ORTHO'
        cam.ortho_scale = 3.93
        scene.camera = art.insert(cam, (0, -10, 4.681))
        scene.camera.rotation_euler = (Vector((0, 0, .981))-scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
        build()
        path = folder / (name + '.png')
        scene.render.filepath = str(path)
        checked_write(path, bpy.ops.render.render, scene=scene.name, write_still=True)
        scene.render.filepath = '//' + name + '.png'
    if not draft:
        path = folder / (TITLE + '.blend')
        checked_write(path, bpy.ops.wm.save_as_mainfile, filepath=str(path), compress=True)


def export(folder, out):
    from PIL import Image, ImageFilter

    sheet = Image.new('RGB', (1500, 1000), '#FFF2DD')
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        stage = Path(tmp)
        batch = stage / 'batch'
        sprites = batch / 'souvenirs'
        sprites.mkdir(parents=True)
        for i, build in enumerate(SCENES):
            name = build.__name__ + '.png'
            src = Image.open(folder / name).convert('RGBA')
            bbox = src.getchannel('A').getbbox()
            if not bbox or not bbox[0] or not bbox[1] or bbox[2] == src.width or bbox[3] == src.height:
                raise ValueError(f'{name} 为空或超出镜头')
            image = src.crop(bbox)
            sprite = image.copy()
            image.thumbnail((404, 416), Image.Resampling.LANCZOS)
            x, y = 250 + (i%3)*500, 449 + (i//3)*478
            shadow = Image.new('L', sheet.size)
            mask = image.getchannel('A').resize((image.width*9//10, 61), Image.Resampling.LANCZOS)
            shadow.paste(mask, (x-mask.width//2+5, y-38))
            sheet.paste('#BC885F', (0, 0, *sheet.size), shadow.filter(ImageFilter.GaussianBlur(19)).point(lambda c: c*.36))
            sheet.paste(image, (x-image.width//2, y-image.height), image)
            sprite.thumbnail((228, 228), Image.Resampling.LANCZOS)
            framed = Image.new('RGBA', (sprite.width+6, sprite.height+6))
            framed.paste(sprite, (3, 3))
            raw = stage / name
            framed.save(raw)
            path = sprites / name
            subprocess.run(['pngquant', '--speed', '1', '--strip', '256', '--output', str(path), str(raw)], check=True)
            result = Image.open(path).convert('RGBA')
            if result.size != framed.size or result.getchannel('A').getextrema() != (0, 255):
                raise ValueError(f'{name} 压缩后异常')
            print(name, result.size, path.stat().st_size)
        sheet.save(batch / (TITLE + '.png'))
        batch.rename(out)


def empty(path):
    if path.exists() and any(path.iterdir()):
        raise FileExistsError(f'请指定空目录 {path}')
    path.mkdir(parents=True, exist_ok=True)
    return path.resolve()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(allow_abbrev=False)
    parser.add_argument('folder', type=Path)
    if 'bpy' in sys.modules:
        import bpy
        import bmesh
        from mathutils import Vector

        sys.dont_write_bytecode = True
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import make_menu_art as art
        from make_menu_art import (ball, box, disc, pipe, profile, ring, BLUSH, COCOA, CORAL,
                                   CREAM, DEEP, EAR, GOLD, HONEY, INK, JADE, MINT, RED, WHITE)

        art.bpy, art.bmesh = bpy, bmesh
        parser.add_argument('--draft', action='store_true')
        args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
        render(empty(args.folder), args.draft)
    else:
        parser.add_argument('out', type=Path)
        args = parser.parse_args()
        export(args.folder.resolve(), empty(args.out))
