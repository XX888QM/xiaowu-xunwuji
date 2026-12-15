"""菜单摆件，按场景独立编辑。使用空的工作目录，避免改写旧稿。

blender -b --factory-startup --python-exit-code 1 -P tools/make_menu_art.py -- 工作目录 [--draft]
python3 tools/make_menu_art.py 工作目录 [--publish]   # 需要 Pillow 和 pngquant
"""
import argparse
import shutil
import subprocess
import sys
import tempfile
from math import sin, cos, pi, radians
from pathlib import Path

NAMES = ('scout', 'cottage', 'guest', 'relay', 'album', 'daily', 'compass')


def replace_batch(stage, out):
    """全部准备好后逐张原子替换，写入中途失败时恢复已替换的图片。"""
    out.mkdir(parents=True, exist_ok=True)
    pending = Path(tempfile.mkdtemp(prefix='.menu-', dir=out)).absolute()
    keep_pending = False
    try:
        updates = []
        for name in NAMES:
            path = out / (name + '.png')
            if path.is_symlink():
                raise ValueError(f'拒绝覆盖符号链接 {path}')
            new = pending / path.name
            old = None
            shutil.copyfile(stage / path.name, new)
            if path.exists():
                if new.read_bytes() == path.read_bytes():
                    continue
                old = pending / (name + '.original')
                shutil.copy2(path, old)
            updates.append((new, path, old))
        changed = []
        try:
            for new, path, old in updates:
                new.replace(path)
                changed.append((path, old))
        except BaseException as publish_error:
            keep_pending = True
            failures = []
            for path, old in reversed(changed):
                try:
                    if old is not None:
                        old.replace(path)
                    else:
                        path.unlink(missing_ok=True)
                except Exception as error:
                    action = f'从 {old} 恢复 {path}' if old is not None else f'移除新增图片 {path}'
                    failures.append(f'{action} 失败（{error}）')
            if failures:
                raise RuntimeError(f'部分回滚失败，已保留 {pending}\n' + '\n'.join(failures)) from publish_error
            keep_pending = False
            raise
    finally:
        if not keep_pending:
            shutil.rmtree(pending)


def prepare(folder, stage):
    from PIL import Image

    sheet = Image.new('RGB', (900, 450), '#fff5de')
    for i, name in enumerate(NAMES):
        source = Image.open(folder / (name + '.png')).convert('RGBA')
        bounds = source.getchannel('A').getbbox()
        if not bounds:
            raise ValueError(f'{name}.png 全透明，无法裁切')
        x, y, right, bottom = bounds
        if x == 0 or y == 0 or right == source.width or bottom == source.height:
            raise ValueError(f'{name} 超出取景框')
        sprite = source.crop((x, y, right, bottom))
        side = 304 if i == 0 else 164
        sprite.thumbnail((side - 4, side - 4), Image.Resampling.LANCZOS)
        canvas = Image.new('RGBA', (sprite.width + 4, sprite.height + 4))
        canvas.paste(sprite, (2, 2))
        path = stage / (name + '.png')
        raw = stage / (name + '-trim.png')
        canvas.save(raw)
        subprocess.run(['pngquant', '--speed', '1', '--strip', '256',
                        '--output', str(path), str(raw)], check=True)
        img = Image.open(path).convert('RGBA')
        if img.size != canvas.size or img.getchannel('A').getextrema() != (0, 255):
            raise ValueError(f'{path.name} 压缩后尺寸或透明度异常')
        print(name, img.size, path.stat().st_size)
        cx, cy = (164, 170) if not i else (425 + (i-1) % 3 * 185, 94 + (i-1) // 3 * 180)
        sheet.paste(img, (cx - img.width // 2, cy - img.height // 2), img)
        img.thumbnail((65, 65) if not i else (39, 39), Image.Resampling.LANCZOS)
        sheet.paste(img, (90 + i * 120 - img.width // 2, 402 - img.height // 2), img)
    sheet.save(folder / 'sheet.png')


def pack(folder, out):
    with tempfile.TemporaryDirectory(dir=folder) as stage:
        prepare(folder, Path(stage))
        replace_batch(Path(stage), out)


CREAM, WHITE, HONEY = 'FFEDCC', 'FFFDF4', 'FFBC24'
DARK, COCOA, EAR = '301931', '623433', 'C56E36'
RED, CORAL, BLUSH = 'DB4143', 'FF6355', 'FF8885'
MINT, JADE, DEEP = '37D9BD', '0BB29F', '017276'
GOLD, BRASS, INK = 'FFA716', 'BC6511', '223C63'


def material(color):
    if color in bpy.data.materials:
        return bpy.data.materials[color]
    mat = bpy.data.materials.new(color)
    if mat.node_tree is None:
        mat.use_nodes = True
    rgb = [v / 255 for v in bytes.fromhex(color)]
    rgba = [c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb] + [1]
    mat.diffuse_color = rgba
    socket = mat.node_tree.nodes.get('Principled BSDF').inputs
    socket['Base Color'].default_value = rgba
    socket['Roughness'].default_value = .49
    if color in (GOLD, BRASS, DARK):
        socket['Roughness'].default_value = .25
        socket['Metallic'].default_value = .36 if color != DARK else .15
    if color == WHITE:
        socket['Emission Color'].default_value = rgba
        socket['Emission Strength'].default_value = .4
    return mat


def insert(data, pos, rot=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(data.name if data else '组合', data)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = pos
    obj.rotation_euler = tuple(map(radians, rot))
    return obj


def mesh(shape, color, pos, rot, parent, bevel=0):
    bm = shape
    bm.normal_update()
    data = bpy.data.meshes.new('圆角件' if bevel else '陶珠')
    bm.to_mesh(data)
    bm.free()
    data.materials.append(material(color))
    obj = insert(data, pos, rot, parent)
    for face in data.polygons:
        face.use_smooth = True
    if bevel:
        mod = obj.modifiers.new('软边', 'BEVEL')
        mod.width = bevel
        mod.segments = 6
        mod.harden_normals = True
        obj.modifiers.new('法线', 'WEIGHTED_NORMAL')
    return obj


def ball(parent, color, pos, r, rot=(0, 0, 0), taper=0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1)
    for vert in bm.verts:
        vert.co.x *= 1 - taper * vert.co.z
    bmesh.ops.scale(bm, vec=r if isinstance(r, tuple) else (r,) * 3, verts=bm.verts[:])
    return mesh(bm, color, pos, rot, parent)


def box(parent, color, pos, dims, bevel, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=dims, verts=bm.verts[:])
    return mesh(bm, color, pos, rot, parent, bevel)


def disc(parent, color, pos, radius, thick, bevel, rot=(90, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, segments=64, radius1=radius, radius2=radius, depth=thick, cap_ends=True)
    return mesh(bm, color, pos, rot, parent, bevel)


def pipe(parent, color, points, radius, loop=False):
    curve = bpy.data.curves.new('圆条', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 5
    curve.use_fill_caps = True
    line = curve.splines.new('BEZIER')
    line.bezier_points.add(len(points) - 1)
    for point, pos in zip(line.bezier_points, points):
        point.co = pos
        point.handle_left_type = point.handle_right_type = 'AUTO'
    line.use_cyclic_u = loop
    curve.materials.append(material(color))
    return insert(curve, (0, 0, 0), parent=parent)


def ring(parent, color, pos, radius, width, rot=(0, 0, 0)):
    pivot = insert(None, pos, rot, parent)
    pipe(pivot, color, [(sin(i*pi/8)*radius, 0, cos(i*pi/8)*radius) for i in range(16)], width, True)


def profile(parent, color, pos, outline, depth, bevel, rot=(0, 0, 0)):
    bm = bmesh.new()
    front, back = [[bm.verts.new((x, y, z)) for x, z in outline] for y in (-depth/2, depth/2)]
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    for i in range(len(front)):
        bm.faces.new((front[i-1], back[i-1], back[i], front[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return mesh(bm, color, pos, rot, parent, bevel)


def star(parent, pos, radius, tilt=0):
    points = []
    for i in range(10):
        r = radius * (.57 if i % 2 else 1)
        points.append((sin(i*pi/5)*r, cos(i*pi/5)*r))
    profile(parent, HONEY, pos, points, radius*.45, radius*.16, (0, tilt, 0))


def eye(parent, pos, radius):
    pivot = insert(None, pos, parent=parent)
    ball(pivot, DARK, (0, 0, 0), (radius, radius*.57, radius*1.13))
    ball(pivot, WHITE, (-.29*radius, -.51*radius, .39*radius), .215*radius)
    ball(pivot, WHITE, (.33*radius, -.52*radius, -.19*radius), .086*radius)


def scout():
    body = insert(None, (0, 0, 0), (0, 0, 13))
    ball(body, JADE, (0, .04, -.84), (.73, .57, .55))
    ball(body, CORAL, (0, -.03, -.67), (.84, .67, .25))
    ball(body, RED, (-.4, -.58, -.99), (.18, .13, .34), (0, 28, 0))
    disc(body, GOLD, (0, -.67, -.88), .17, .09, .04)
    star(body, (0, -.74, -.88), .119)
    head = insert(None, (0, 0, .15), (-4, -5, 0), body)
    ball(head, CREAM, (0, 0, 0), (1.04, .82, .88), taper=.11)
    for s in (-1, 1):
        ball(head, EAR, (s*.96, -.02, .04), (.368, .364, .665), (-12, -s*14, 0), .18)
        ball(head, BLUSH, (s*.62, -.666, -.235), (.154, .047, .08), (0, 0, 31*s))
    eye(head, (-.425, -.762, .06), .125)
    eye(head, (.445, -.768, .07), .192)
    ball(head, 'FFF8E7', (0, -.746, -.245), (.425, .179, .285))
    ball(head, COCOA, (0, -.937, -.12), (.139, .091, .095), taper=-.22)
    ball(head, 'FFCE95', (-.041, -1.018, -.091), (.037, .011, .019))
    ball(head, COCOA, (0, -.921, -.31), (.149, .034, .118))
    ball(head, CORAL, (0, -.946, -.355), (.096, .02, .061))
    for s in (-1, 1):
        pipe(head, COCOA, [(0, -.958, -.18), (s*.107, -.952, -.261), (s*.193, -.906, -.22)], .021)
    cap = insert(None, (-.038, .012, .595), (0, -5, -6), head)
    ball(cap, JADE, (0, .025, 0), (.95, .815, .499))
    ball(cap, DEEP, (0, -.47, -.036), (.917, .597, .106))
    ball(cap, MINT, (0, -.47, .001), (.94, .61, .104))
    ball(cap, HONEY, (0, .017, .5), (.124, .12, .081))
    for s in (-1, 1):
        points = [(s*.571*sin(a/10), .025-.653*sin(a/10), .499*cos(a/10)) for a in range(1, 16)]
        pipe(cap, DEEP, points, .012)
    disc(cap, DEEP, (0, -.708, .245), .176, .07, .03, (62, 0, 0))
    star(insert(None, (0, -.756, .269), (-28, 0, 0), cap), (0, 0, 0), .143)
    lens = insert(None, (.451, -1.051, .089), (-5, -26, -12), head)
    ring(lens, BRASS, (0, .048, 0), .405, .073)
    ring(lens, GOLD, (0, 0, 0), .409, .065)
    ring(lens, 'FFD778', (0, -.051, 0), .396, .016)
    glass = disc(lens, 'EFFFFF', (0, .005, 0), .37, .044, .018)
    nodes = glass.data.materials[0].node_tree
    clear = nodes.nodes.new('ShaderNodeBsdfTransparent')
    clear.inputs[0].default_value = (.934, .985, 1, 1)
    nodes.links.new(clear.outputs[0], nodes.nodes.get('Material Output').inputs[0])
    pipe(lens, WHITE, [(-.292, -.024, .055), (-.25, -.03, .165), (-.158, -.024, .249)], .022)
    disc(lens, BRASS, (0, 0, -.528), .091, .212, .022, (0, 0, 0))
    disc(lens, DEEP, (0, 0, -.86), .127, .628, .065, (0, 0, 0))
    for z in (-.6, -1.116):
        disc(lens, GOLD, (0, 0, z), .132, .072, .022, (0, 0, 0))
    ball(body, CREAM, (.737, -.61, -.772), (.21, .576, .193), (-21, 0, 14))
    ball(lens, CREAM, (0, -.078, -.856), (.235, .185, .191))
    ball(body, CREAM, (-.556, -.595, -1.071), (.254, .31, .226))
    for x in (-.08, .045):
        pipe(body, 'DBAD81', [(x-.55, -.891, -1.084), (x-.55, -.88, -1.162)], .012)


def render(folder, draft):
    global scene
    if not bpy.app.background:
        raise RuntimeError('请在独立的后台进程中生成摆件')
    if folder.exists() and any(folder.iterdir()):
        raise FileExistsError('请使用空的渲染目录')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    folder.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    for i, name in enumerate(NAMES):
        scene = bpy.data.scenes.new(name) if i else bpy.context.scene
        scene.name = name
        scene.render.engine = 'CYCLES'
        scene.cycles.samples = 5 if draft else 24
        scene.cycles.max_bounces = 5
        scene.cycles.use_denoising = True
        scene.render.film_transparent = True
        scene.render.resolution_percentage = 100
        size = 512 if not i else 320
        scene.render.resolution_x = scene.render.resolution_y = size if draft else size * 3 // 2
        scene.render.image_settings.file_format = 'PNG'
        scene.render.image_settings.color_mode = 'RGBA'
        scene.view_settings.view_transform = 'Khronos PBR Neutral'
        scene.world = bpy.data.worlds.new('漫反射底光')
        scene.world.color = (.38, .38, .43)
        for label, pos, watts, diameter, color in (
            ('主光', (-3.8, -4.5, 5), 640, 4, (1, .89, .79)),
            ('补光', (3.7, -4, 1.7), 225, 4.6, (.83, .91, 1)),
            ('轮廓', (2.5, 3.2, 4.1), 790, 3, (1, .89, .72)),
        ):
            lamp = bpy.data.lights.new(label, 'AREA')
            lamp.energy, lamp.size, lamp.color = watts, diameter, color
            obj = insert(lamp, pos)
            obj.rotation_euler = (-obj.location).to_track_quat('-Z', 'Y').to_euler()
        cam = bpy.data.cameras.new('正交镜头')
        cam.type = 'ORTHO'
        cam.ortho_scale = 3.65
        scene.camera = insert(cam, (0, -10, 1 if not i else 2.9))
        scene.camera.rotation_euler = (-scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
        globals()[name]()
        scene.render.filepath = str(folder / (name + '.png'))
        bpy.ops.render.render(scene=scene.name, write_still=True)
        scene.render.filepath = '//' + name + '.png'
    if not draft:
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / '寻物小摆件.blend'), compress=True)


def cottage():
    house = insert(None, (0, 0, -.02), (0, -4, 26))
    wall = [(-1, -1), (1, -1), (1, .356), (0, 1.16), (-1, .356)]
    profile(house, CREAM, (0, 0, 0), wall, 1.53, .105)
    box(house, 'ECC07C', (0, 0, -.934), (2.13, 1.65, .24), .101)
    roof = [(-1.33, .329), (0, 1.37), (1.33, .329), (1.15, .101), (0, 1.004), (-1.15, .101)]
    profile(house, RED, (0, 0, 0), roof, 1.94, .129)
    for s in (-1, 1):
        for j in range(5):
            box(house, CORAL, (s*.596, -.784 + j*.392, .808),
                (1.645, .433, .252), .124, (0, 38*s, 0))
    box(house, CREAM, (-.74, .291, .963), (.43, .47, .82), .08)
    box(house, RED, (-.74, .291, 1.35), (.56, .59, .205), .078)
    disc(house, '63BED2', (0, -.777, .553), .203, .109, .032)
    ring(house, HONEY, (0, -.835, .553), .207, .045)
    box(house, EAR, (0, -.8, -.353), (.88, .13, 1.172), .06)
    box(house, JADE, (0, -.87, -.353), (.757, .149, 1.091), .071)
    disc(house, DEEP, (0, -.961, -.114), .148, .072, .027)
    ring(house, MINT, (0, -.991, -.114), .154, .028)
    ball(house, GOLD, (.225, -.98, -.432), .08)
    box(house, 'FFE6B2', (0, -1.02, -.953), (.972, .432, .155), .067)
    box(house, '5CB7CB', (-1, 0, -.153), (.138, .813, .749), .068)
    for dim in [(.131, .094, .833), (.152, .884, .088)]:
        box(house, HONEY, (-1.051, 0, -.153), dim, .037)
    for s in (-1, 1):
        for x, y, r in ((.737, -.912, .244), (1.002, -.771, .302), (1.103, -.475, .192)):
            ball(house, '8CCB51' if r < .3 else '47AE60', (x*s, y, -.942+r*.59), (r, r, r*1.22))


def guest():
    p = insert(None, (0, 0, -.043), (-4, -6, 12))
    ball(p, INK, (0, 0, -.23), (.905, .755, 1.041), taper=.15)
    ball(p, WHITE, (0, -.434, -.48), (.737, .427, .754))
    ball(p, INK, (0, 0, .514), (1.053, .855, .907))
    for s in (-1, 1):
        ball(p, CREAM, (.343*s, -.53, .468), (.537, .382, .601), (0, -s*13, 0))
        eye(p, (s*.404, -.913, .56), .113)
        ball(p, BLUSH, (s*.61, -.845, .356), (.138, .042, .075), (0, 0, 27*s))
        ball(p, GOLD, (s*.449, -.3, -1.187), (.367, .462, .17), (0, 0, s*13))
    ball(p, 'EB691E', (0, -.927, .317), (.167, .167, .092))
    ball(p, HONEY, (0, -.942, .383), (.203, .215, .103))
    ball(p, INK, (-.87, -.03, -.446), (.211, .328, .518), (-24, 22, 0))
    ball(p, INK, (1.022, 0, -.101), (.196, .312, .551), (-24, 47, 0))
    ball(p, GOLD, (0, -.06, -.088), (.982, .821, .214))
    ball(p, HONEY, (0, -.086, -.019), (.967, .828, .192))
    scarf = insert(None, (-.42, -.803, -.297), (-5, 19, 0), p)
    box(scarf, HONEY, (0, 0, 0), (.367, .201, .715), .1)
    for z in (-.147, -.245):
        box(scarf, CORAL, (0, 0, z), (.371, .206, .061), .023)
    ball(p, INK, (-.09, -.052, 1.373), (.088, .119, .22), (0, -43, 0))
    ball(p, INK, (.068, -.041, 1.385), (.069, .086, .141), (0, 28, 0))


def relay():
    for sign, color, grip in ((-1, JADE, DEEP), (1, CORAL, RED)):
        pivot = insert(None, (0, -.302*sign, 0), (-7, 39*sign, 0))
        axis = (0, 0, 0)
        disc(pivot, color, (0, 0, 0), .306, 2.864, .145, axis)
        disc(pivot, grip, (0, 0, -.892), .328, .879, .102, axis)
        for z in (-1.17, -.646, .907, 1.106):
            disc(pivot, CREAM, (0, 0, z), .34 if z < 0 else .319, .102, .042, axis)
    star(None, (.055, -.73, .08), .655, 11)


def album():
    cover = insert(None, (0, 0, 0), (-7, 12, 26))
    box(cover, DEEP, (0, .317, 0), (2.077, .181, 2.521), .086)
    box(cover, CREAM, (.047, .009, 0), (1.834, .53, 2.341), .13)
    box(cover, JADE, (0, -.299, 0), (2.077, .213, 2.521), .101)
    box(cover, DEEP, (-.892, .01, 0), (.401, .862, 2.531), .189)
    for z in (-.922, .922):
        box(cover, HONEY, (-.894, 0, z), (.415, .889, .133), .059)
    disc(cover, MINT, (.129, -.422, .1), .714, .105, .048)
    disc(cover, CREAM, (.129, -.464, .1), .643, .107, .049)
    paw = insert(None, (.129, -.537, .09), (0, -17, 0), cover)
    ball(paw, 'DA793E', (0, 0, -.144), (.348, .071, .248), taper=.306)
    for s in (-1, 1):
        ball(paw, 'DA793E', (s*.138, 0, .269), (.112, .071, .15), (0, s*11, 0))
        ball(paw, 'DA793E', (s*.369, 0, .086), (.093, .071, .131), (0, s*24, 0))
    profile(cover, CORAL, (.6, -.2, -1.29), [(-.184, .22), (.184, .22), (.184, -.24),
                                               (0, -.12), (-.184, -.24)], .113, .027)
    box(cover, '9CF5DD', (.129, -.414, -.821), (.894, .064, .089), .03)


def daily():
    p = insert(None, (0, 0, -.061), (0, -7, 19))
    box(p, RED, (0, .034, -1.059), (2.451, 1.106, .196), .094)
    box(p, RED, (0, .282, -.07), (2.287, .25, 2.142), .116, (13, 0, 0))
    front = insert(None, (0, -.177, 0), (-12, 0, 0), p)
    box(front, CORAL, (0, .009, 0), (2.454, .316, 2.316), .15)
    box(front, 'F8BD83', (0, -.156, -.131), (2.237, .285, 1.722), .13)
    box(front, CREAM, (0, -.276, -.083), (2.27, .247, 1.716), .119)
    box(front, CORAL, (0, -.266, .792), (2.339, .313, .516), .124)
    for x in (-.659, .659):
        disc(front, RED, (x, -.43, .841), .178, .057, .021)
        ring(front, GOLD, (x, -.181, 1.044), .314, .091, (0, 0, 90))
    star(front, (0, -.483, -.173), .735, 9)


def compass():
    p = insert(None, (0, 0, -.15), (-17, 12, 19))
    ring(p, GOLD, (0, .068, 1.405), .283, .107)
    box(p, BRASS, (0, .068, 1.215), (.425, .371, .311), .099)
    disc(p, DEEP, (0, .113, 0), 1.236, .532, .147)
    disc(p, MINT, (0, .051, 0), 1.252, .31, .094)
    disc(p, GOLD, (0, -.21, 0), 1.246, .35, .136)
    disc(p, CREAM, (0, -.38, 0), 1.054, .151, .067)
    ring(p, 'FFCA56', (0, -.423, 0), 1.096, .069)
    for i in range(12):
        a = i*pi/6
        box(p, BRASS if i%3 else DEEP, (.888*sin(a), -.467, .888*cos(a)),
            (.069, .066, .132 if i%3 else .239), .03, (0, i*30, 0))
    for angle, color in ((31, CORAL), (211, JADE)):
        profile(p, color, (0, -.545, 0), [(-.271, .009), (0, 1.028), (.271, .009)], .203, .049, (0, angle, 0))
    disc(p, BRASS, (0, -.657, 0), .187, .133, .051)
    ball(p, HONEY, (0, -.704, 0), (.154, .089, .154))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(allow_abbrev=False)
    parser.add_argument('folder', type=Path)
    if 'bpy' in sys.modules:
        import bmesh
        import bpy

        parser.add_argument('--draft', action='store_true')
        args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
        render(args.folder.resolve(), args.draft)
    else:
        parser.add_argument('--publish', action='store_true')
        args = parser.parse_args()
        dest = Path(__file__).resolve().parents[1] / 'images/menu' if args.publish else args.folder / 'menu'
        pack(args.folder.resolve(), dest)
