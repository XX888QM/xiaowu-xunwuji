// 雪山小屋·卧室（左墙那排靠后）：淡莓粉墙。大床靠后墙，人字形小木屋床头（中间一颗红心），莓红格子被 + 芥末毛毯；
// 两个树墩床头柜（左边一盏小铁灯笼），左上雪景窗；右后角松绿彩绘大衣柜（奶油小花），右边矮抽屉柜、墙上小木搁板；
// 床头上方三只刺绣绷；前面白羊毛毯、莓粉软墩、红心地坐垫、一篮叠好的毯子。
// 本房间转了 90°：镜头在局部的左前方 (-x,+z)，所以朝镜头的家具放在局部右边（x>0）、正面朝 -x。
const { C, GLOW, flake, snowWindow, stump, knitPouf } = require('./helpers')

function heart(s) {
  return [[0, -1], [0.55, -0.45], [0.95, 0.05], [0.9, 0.5], [0.55, 0.75], [0.2, 0.6], [0, 0.35], [-0.2, 0.6], [-0.55, 0.75], [-0.9, 0.5], [-0.95, 0.05], [-0.55, -0.45]]
    .map(function (p) { return [p[0] * s, p[1] * s] })
}

module.exports = {
  id: 'bedroom',
  name: '卧室',
  style: { wall: '#F7BCC3', floor: '#E8B47C', floor2: '#DDA56C', floorKind: 'wood', trim: C.cream },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 大床：人字形木床头 + 莓红格子被 ——
    kit.extrude(root, [[-0.85, 0], [0.85, 0], [0.85, 1.0], [0, 1.58], [-0.85, 1.0]], 0.06, [0, 0, -1.6], pal.wood)
    kit.extrude(root, [[-0.68, 0.56], [0.68, 0.56], [0.68, 0.94], [0, 1.38], [-0.68, 0.94]], 0.01, [0, 0, -1.52], C.cream, { cast: false })
    kit.extrude(root, heart(0.1), 0.02, [0, 1.02, -1.5], C.berry, { cast: false })
    ;[[-0.7, -1.45], [0.7, -1.45], [-0.7, 0.32], [0.7, 0.32]].forEach(function (p) {
      kit.cyl(root, [0.045, 0.04, 0.08], [p[0], 0, p[1]], pal.walnut, { seg: 8 })
    })
    kit.box(root, [1.6, 0.24, 1.9], [0, 0.08, -0.55], pal.woodDark, { r: 0.04 })
    kit.box(root, [1.5, 0.18, 1.82], [0, 0.3, -0.6], C.wool, { r: 0.06 })
    kit.box(root, [1.64, 0.28, 1.3], [0, 0.26, -0.22], C.berry, { r: 0.06 })
    ;[-0.35, 0.35].forEach(function (x) {
      kit.box(root, [0.06, 0.285, 1.31], [x, 0.26, -0.22], C.cream, { r: 0.02, cast: false })
    })
    ;[-0.45, 0.05].forEach(function (z) {
      kit.box(root, [1.65, 0.285, 0.06], [0, 0.26, z], C.cream, { r: 0.02, cast: false })
    })
    kit.box(root, [1.65, 0.07, 0.2], [0, 0.5, -0.92], C.snow, { r: 0.03 })
    kit.box(root, [0.6, 0.18, 0.34], [-0.36, 0.48, -1.28], C.cream, { r: 0.08, rot: [-0.25, 0.06, 0] })
    kit.box(root, [0.6, 0.18, 0.34], [0.36, 0.48, -1.28], C.berryL, { r: 0.08, rot: [-0.25, -0.06, 0] })
    kit.box(root, [1.66, 0.05, 0.32], [0, 0.54, 0.26], C.mustard, { r: 0.02 })
    S('bed', -0.38, 0.55, -0.64, { easy: true })
    S('bed', 0.38, 0.55, -0.64)
    S('bed', -0.36, 0.55, -0.15)
    S('bed', 0.4, 0.55, -0.15, { easy: true })

    // —— 树墩床头柜 ×2（左边那个上面一盏小铁灯笼） ——
    const ny = stump(root, [-1.1, 0, -1.28], 0.22, 0.52)
    stump(root, [1.04, 0, -1.28], 0.2, 0.52)
    const lg = kit.group(root, [-1.2, ny, -1.42], 0)
    kit.box(lg, [0.13, 0.02, 0.13], [0, 0, 0], C.iron, { r: 0.006 })
    kit.box(lg, [0.09, 0.12, 0.09], [0, 0.02, 0], C.flame, Object.assign({ r: 0.015, cast: false }, GLOW.flame))
    ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
      kit.box(lg, [0.018, 0.14, 0.018], [p[0] * 0.055, 0.02, p[1] * 0.055], C.iron, { r: 0.004 })
    })
    kit.cone(lg, 0.1, 0.08, [0, 0.16, 0], C.iron, { seg: 10 })
    S('nightstand', -1.02, ny, -1.18, { stand: true, r: 0.15 })
    S('nightstand', 1.04, ny, -1.24, { stand: true, r: 0.15 })

    // —— 雪景窗（左上） ——
    const wx = -1.3
    snowWindow(root, [wx, 1.12, -1.6], 0.56, 0.7, 'back')
    S('sill', wx - 0.17, 1.06, -1.47, { deep: true, r: 0.17 })
    S('sill', wx + 0.17, 1.06, -1.47, { deep: true, r: 0.17 })

    // —— 床头上方三只刺绣绷（红心 / 小松树 / 雪花） ——
    ;[[-0.48, 1.9], [0.04, 2.08], [0.54, 1.88]].forEach(function (h, i) {
      const g = kit.group(root, [h[0], h[1], -1.6], 0)
      kit.cyl(g, [0.12, 0.12, 0.012], [0, 0, 0.012], C.cream, { rot: [HALF, 0, 0], center: true, seg: 20, cast: false })
      kit.torus(g, 0.125, 0.018, [0, 0, 0.02], pal.wood)
      kit.sphere(g, 0.022, [0, 0.15, 0.02], pal.wood, { seg: 8 })
      if (i === 0) kit.extrude(g, heart(0.06), 0.006, [0, 0.0, 0.02], C.berry, { bevel: false, cast: false, outline: false })
      if (i === 1) kit.extrude(g, [[-0.06, -0.06], [0.06, -0.06], [0, 0.08]], 0.006, [0, 0, 0.02], C.pine, { bevel: false, cast: false, outline: false })
      if (i === 2) flake(g, [0, 0, 0.012], 0.15, C.blue, 'back')
    })

    // —— 右后角松绿彩绘大衣柜（拱顶、奶油小花） ——
    const ax = 1.62
    const az = -1.28
    kit.box(root, [0.7, 1.8, 0.58], [ax, 0.08, az], C.pine, { r: 0.04 })
    kit.box(root, [0.76, 0.08, 0.62], [ax, 1.88, az], pal.woodDark, { r: 0.025 })
    kit.cyl(root, [0.24, 0.24, 0.04], [ax, 1.96, -0.995], pal.woodDark, { rot: [HALF, 0, 0], center: true, seg: 20 })
    kit.box(root, [0.74, 0.1, 0.6], [ax, 0, az], pal.woodDark, { r: 0.025 })
    ;[-1, 1].forEach(function (s) {
      const dx = ax + s * 0.165
      kit.box(root, [0.31, 1.52, 0.03], [dx, 0.22, -0.985], C.pineL, { r: 0.03 })
      ;[0.62, 1.32].forEach(function (y) {
        kit.cyl(root, [0.075, 0.075, 0.012], [dx, y, -0.966], C.cream, { rot: [HALF, 0, 0], center: true, seg: 16, cast: false })
        kit.sphere(root, 0.032, [dx, y, -0.958], C.berry, { seg: 8, scale: [1, 1, 0.5], outline: false })
      })
      kit.sphere(root, 0.028, [ax + s * 0.04, 1.0, -0.955], C.mustard, { seg: 8 })
    })
    S('wardrobe', ax, 1.96, az - 0.06, { deep: true, r: 0.2 })

    // —— 右边矮抽屉柜（正面朝 -x，对着镜头）+ 床头柜上方小木搁板 ——
    const dg = kit.group(root, [1.74, 0, -0.22], -HALF)
    ;[[-0.38, -0.16], [0.38, -0.16], [-0.38, 0.16], [0.38, 0.16]].forEach(function (p) {
      kit.cyl(dg, [0.03, 0.022, 0.08], [p[0], 0, p[1]], pal.walnut, { seg: 8 })
    })
    kit.box(dg, [0.9, 0.58, 0.42], [0, 0.08, 0], C.cream, { r: 0.03 })
    kit.box(dg, [0.94, 0.05, 0.46], [0, 0.66, 0], pal.wood, { r: 0.02 })
    ;[0.13, 0.38].forEach(function (y) {
      kit.box(dg, [0.82, 0.2, 0.03], [0, y, 0.215], C.berry, { r: 0.025 })
      kit.sphere(dg, 0.026, [-0.2, y + 0.1, 0.235], C.cream, { seg: 8 })
      kit.sphere(dg, 0.026, [0.2, y + 0.1, 0.235], C.cream, { seg: 8 })
    })
    S('dresser', 1.74, 0.71, -0.45, { r: 0.18 })
    S('dresser', 1.74, 0.71, 0.02, { easy: true, r: 0.18 })
    kit.box(root, [0.42, 0.04, 0.2], [1.04, 1.26, -1.5], pal.wood, { r: 0.012 })
    kit.box(root, [0.04, 0.12, 0.14], [1.04, 1.14, -1.53], pal.woodDark, { r: 0.01 })
    S('shelf', 1.04, 1.3, -1.49, { deep: true, r: 0.16 })

    // —— 白羊毛毯 + 软墩 + 红心地坐垫 + 一篮毯子 ——
    kit.plane(root, [1.6, 0.85], [-0.25, 0.004, 0.98], C.snow, { round: true })
    ;[[-0.75, 0.12, 0.4], [0.72, -0.05, 0.38], [-0.2, 0.38, 0.4], [0.35, 0.36, 0.34]].forEach(function (l) {
      kit.plane(root, [l[2], l[2] * 0.8], [-0.25 + l[0], 0.004, 0.98 + l[1]], C.snow, { round: true })
    })
    const py = knitPouf(root, [-1.35, 0, 0.55], 0.28, 0.36, C.berryL, C.berry)
    S('pouf', -1.35, py, 0.55, { r: 0.2 })
    kit.extrude(root, heart(0.26), 0.07, [0.45, 0.03, 0.78], C.berry, { rot: [-HALF, 0, 0.25] })
    S('cushion', 0.45, 0.13, 0.76, { stand: true, r: 0.18 })
    const bx = 1.3
    const bz = 0.85
    kit.cyl(root, [0.22, 0.25, 0.34], [bx, 0, bz], pal.wood, { seg: 16 })
    kit.torus(root, 0.25, 0.026, [bx, 0.34, bz], pal.woodDark, { rot: [HALF, 0, 0] })
    kit.torus(root, 0.235, 0.016, [bx, 0.16, bz], pal.woodDark, { rot: [HALF, 0, 0], cast: false })
    kit.box(root, [0.34, 0.08, 0.3], [bx, 0.28, bz], C.cream, { r: 0.03 })
    kit.box(root, [0.34, 0.025, 0.3], [bx, 0.3, bz], C.berry, { r: 0.01, cast: false, outline: false })
    S('basket', bx, 0.36, bz, { r: 0.2 })

    // —— 地面空位 ——
    S('floor', -1.55, 0.02, -0.95, { easy: true })
    S('floor', -1.62, 0.02, 1.3, { easy: true })
    S('floor', -0.7, 0.03, 1.15)
    S('floor', 0.0, 0.03, 0.9)
    S('floor', 0.62, 0.02, 1.35)
    S('floor', 1.25, 0.02, 0.1)
    S('floor', 1.3, 0.02, 0.45)
    S('floor', -1.0, 0.02, -0.62)

    return spots
  },
}
