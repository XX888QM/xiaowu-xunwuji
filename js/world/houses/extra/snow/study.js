// 雪山小屋·书房（探险家书房）：原木墙（一道道木缝）。左后斜靠的莓红梯子书架，中后松绿矮柜 + 墙上雪山地图、
// 一对交叉挂的雪鞋；右后雪景窗下胡桃木书桌 + 芥末圆凳、纸篓。前面：白色羊毛毯上一只蓝色旅行箱、
// 右前木摇椅、左前两层地坐垫和一盆蕨。
const { C, rod, arc, snowWindow } = require('./helpers')

module.exports = {
  id: 'study',
  name: '书房',
  style: { wall: '#EDB97F', floor: '#C98A52', floor2: '#BE7E47', floorKind: 'wood', trim: '#B9773C' },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2
    const toRoom = function (g, x, z) {
      const c = Math.cos(g.rotation.y)
      const s = Math.sin(g.rotation.y)
      return [g.position.x + x * c + z * s, g.position.z - x * s + z * c]
    }

    // —— 原木墙的木缝 ——
    for (let y = 0.35; y < 2.7; y += 0.35) {
      kit.box(root, [3.98, 0.03, 0.02], [0, y, -1.588], pal.woodDark, { r: 0, cast: false, outline: false })
    }

    // —— 梯子书架（左后，斜靠墙）：莓红立杆 + 奶油搁板，越往上越浅 ——
    const lx0 = -1.92
    const lx1 = -1.08
    const lcx = (lx0 + lx1) / 2
    ;[lx0, lx1].forEach(function (x) { rod(root, [x, 0, -0.93], [x, 2.28, -1.56], 0.032, C.berry) })
    const bookC = [C.berry, C.cream, C.mustard, C.blue, C.berryL, C.pine]
    ;[0.32, 0.78, 1.24, 1.7].forEach(function (y, i) {
      const zf = -0.95 - 0.6 * (y / 2.25)
      const d = zf + 1.58
      const cz = (-1.58 + zf) / 2
      kit.box(root, [0.86, 0.04, d], [lcx, y - 0.04, cz], C.cream, { r: 0.012 })
      kit.books(root, [lx0 + 0.07, y, cz], 3 + (i % 2), bookC, { shift: i * 2, h: 0.3 - i * 0.02, d: Math.min(0.2, d - 0.04) })
      S('shelf', lcx + 0.22, y, cz, { deep: i >= 2, r: 0.16 })
    })

    // —— 松绿矮柜（后墙中间）+ 小盆栽 ——
    const sbx = -0.25
    ;[[-0.54, -0.18], [0.54, -0.18], [-0.54, 0.18], [0.54, 0.18]].forEach(function (p) {
      kit.cyl(root, [0.03, 0.022, 0.1], [sbx + p[0], 0, -1.355 + p[1]], pal.walnut, { seg: 8 })
    })
    kit.box(root, [1.2, 0.68, 0.45], [sbx, 0.1, -1.355], C.pine, { r: 0.03 })
    kit.box(root, [1.26, 0.05, 0.49], [sbx, 0.78, -1.355], pal.walnut, { r: 0.02 })
    ;[-0.39, 0, 0.39].forEach(function (dx) {
      kit.box(root, [0.34, 0.56, 0.03], [sbx + dx, 0.16, -1.122], C.cream, { r: 0.025 })
      kit.sphere(root, 0.025, [sbx + dx, 0.6, -1.1], C.mustard, { seg: 8 })
    })
    kit.plant(root, [sbx + 0.47, 0.83, -1.42], 0.42, { pot: C.berry, leaf: C.pine, leaf2: C.pineL })
    S('cabinet', sbx - 0.38, 0.83, -1.33, { easy: true, r: 0.18 })
    S('cabinet', sbx + 0.05, 0.83, -1.33, { r: 0.18 })

    // —— 墙上：雪山地图（虚线小路通到山顶） ——
    const mg = kit.group(root, [-0.3, 1.1, -1.585], 0)
    kit.box(mg, [0.96, 0.7, 0.03], [0, 0, 0], pal.walnut, { r: 0.012 })
    kit.box(mg, [0.86, 0.6, 0.012], [0, 0.05, 0.02], C.cream, { r: 0.004, cast: false, outline: false })
    kit.extrude(mg, [[-0.12, 0], [0.34, 0], [0.12, 0.42]], 0.004, [0, 0.1, 0.027], C.ironL, { bevel: false, cast: false, outline: false })
    kit.extrude(mg, [[0.03, 0.245], [0.21, 0.245], [0.12, 0.42]], 0.004, [0, 0.1, 0.031], C.snow, { bevel: false, cast: false, outline: false })
    kit.extrude(mg, [[-0.38, 0], [0.02, 0], [-0.18, 0.34]], 0.004, [0, 0.1, 0.034], C.blue, { bevel: false, cast: false, outline: false })
    kit.extrude(mg, [[-0.25, 0.22], [-0.11, 0.22], [-0.18, 0.34]], 0.004, [0, 0.1, 0.038], C.snow, { bevel: false, cast: false, outline: false })
    ;[[-0.34, 0.12], [0.3, 0.14], [0.36, 0.1]].forEach(function (p) {
      kit.extrude(mg, [[-0.035, 0], [0.035, 0], [0, 0.09]], 0.004, [p[0], p[1], 0.04], C.pine, { bevel: false, cast: false, outline: false })
    })
    ;[[-0.3, 0.1], [-0.22, 0.17], [-0.12, 0.2], [-0.02, 0.26], [0.06, 0.34], [0.1, 0.44]].forEach(function (p) {
      kit.sphere(mg, 0.014, [p[0], p[1] + 0.06, 0.045], C.berry, { seg: 6, cast: false, outline: false })
    })

    // —— 墙上：一对交叉的雪鞋 ——
    ;[-0.2, 0.2].forEach(function (a, i) {
      const g = kit.group(root, [i ? 0.58 : 0.34, 1.58, -1.575], 0)
      const sg = kit.group(g, [0, 0, 0], 0)
      sg.rotation.z = a
      kit.cyl(sg, [0.11, 0.11, 0.012], [0, 0, 0.01], C.cream, { rot: [HALF, 0, 0], center: true, scale: [1, 1, 1.85], seg: 16, cast: false })
      kit.torus(sg, 0.115, 0.018, [0, 0, 0.015], pal.walnut, { scale: [1, 1.85, 1] })
      ;[-0.08, 0.06].forEach(function (y) {
        kit.box(sg, [0.2, 0.012, 0.012], [0, y, 0.025], pal.walnut, { center: true, r: 0, cast: false, outline: false })
      })
      kit.box(sg, [0.012, 0.36, 0.012], [0, 0, 0.025], pal.walnut, { center: true, r: 0, cast: false, outline: false })
      kit.box(sg, [0.13, 0.05, 0.03], [0, -0.01, 0.035], pal.woodDark, { center: true, r: 0.012 })
    })

    // —— 雪景窗 + 窗下书桌（右边带莓红抽屉柜）+ 芥末圆凳 ——
    const wx = 1.22
    snowWindow(root, [wx, 1.12, -1.6], 0.8, 0.75, 'back')
    S('sill', wx - 0.2, 1.06, -1.47, { deep: true, r: 0.17 })
    S('sill', wx + 0.2, 1.06, -1.47, { deep: true, r: 0.17 })
    const dcx = 1.25
    kit.box(root, [1.26, 0.05, 0.58], [dcx, 0.71, -1.29], pal.walnut, { r: 0.02 })
    ;[[0.67, -1.53], [0.67, -1.05]].forEach(function (p) {
      kit.box(root, [0.06, 0.71, 0.06], [p[0], 0, p[1]], pal.walnut, { r: 0.015 })
    })
    kit.box(root, [0.4, 0.66, 0.52], [1.66, 0.05, -1.3], C.berry, { r: 0.025 })
    ;[0.12, 0.42].forEach(function (y) {
      kit.box(root, [0.34, 0.24, 0.03], [1.66, y, -1.032], C.cream, { r: 0.02 })
      kit.box(root, [0.12, 0.03, 0.03], [1.66, y + 0.16, -1.012], C.mustard, { r: 0.01 })
    })
    kit.box(root, [0.26, 0.05, 0.2], [1.72, 0.76, -1.45], C.blue, { r: 0.012, rot: 0.15 })
    kit.box(root, [0.24, 0.05, 0.18], [1.72, 0.81, -1.45], C.berry, { r: 0.012, rot: -0.1 })
    S('desk', 0.86, 0.76, -1.24, { r: 0.18 })
    S('desk', 1.22, 0.76, -1.24, { easy: true, r: 0.18 })
    S('desk', 1.6, 0.76, -1.13, { r: 0.18, stand: true })
    ;[0, 2.09, 4.19].forEach(function (a) {
      kit.cyl(root, [0.025, 0.02, 0.42], [1.08 + Math.cos(a) * 0.12, 0, -0.52 + Math.sin(a) * 0.12], pal.walnut, { seg: 8 })
    })
    kit.cyl(root, [0.2, 0.2, 0.07], [1.08, 0.41, -0.52], C.mustard, { seg: 18, r: 0.02 })
    S('stool', 1.08, 0.48, -0.52, { stand: true, r: 0.17 })
    // 纸篓
    kit.cyl(root, [0.13, 0.16, 0.32], [1.78, 0, -0.5], pal.wood, { seg: 14 })
    kit.torus(root, 0.16, 0.018, [1.78, 0.32, -0.5], pal.woodDark, { rot: [HALF, 0, 0], cast: false })
    kit.cyl(root, [0.14, 0.14, 0.28], [1.78, 0, -0.5], pal.walnut, { seg: 12, outline: false })
    S('bin', 1.78, 0.3, -0.5, { deep: true, r: 0.16 })

    // —— 白羊毛毯 + 蓝色旅行箱 ——
    const rx = -0.35
    const rz = 0.5
    kit.plane(root, [1.7, 1.15], [rx, 0.004, rz], C.snow, { round: true })
    ;[[-0.8, 0.1, 0.42], [0.82, -0.08, 0.4], [-0.35, 0.52, 0.38], [0.4, 0.5, 0.36], [0.05, -0.55, 0.4]].forEach(function (l) {
      kit.plane(root, [l[2], l[2] * 0.8], [rx + l[0], 0.004, rz + l[1]], C.snow, { round: true })
    })
    const tg = kit.group(root, [rx, 0, rz - 0.05], 0.12)
    ;[[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].forEach(function (p) {
      kit.box(tg, [0.07, 0.05, 0.07], [p[0], 0, p[1]], pal.walnut, { r: 0.015 })
    })
    kit.box(tg, [0.9, 0.36, 0.5], [0, 0.04, 0], C.blue, { r: 0.03 })
    kit.box(tg, [0.92, 0.1, 0.52], [0, 0.4, 0], C.blue, { r: 0.04 })
    ;[-0.27, 0.27].forEach(function (dx) {
      kit.box(tg, [0.06, 0.465, 0.53], [dx, 0.04, 0], pal.woodLight, { r: 0.015 })
    })
    kit.box(tg, [0.08, 0.1, 0.03], [0, 0.34, 0.26], C.mustard, { r: 0.012 })
    ;[[-0.44, -0.24], [0.44, -0.24], [-0.44, 0.24], [0.44, 0.24]].forEach(function (p) {
      kit.box(tg, [0.06, 0.08, 0.06], [p[0], 0.42, p[1]], C.mustard, { r: 0.012 })
    })
    const t1 = toRoom(tg, -0.15, 0)
    const t2 = toRoom(tg, 0.2, 0)
    S('chest', t1[0], 0.505, t1[1], { easy: true, r: 0.16 })
    S('chest', t2[0], 0.505, t2[1], { easy: true, r: 0.16 })

    // —— 右前木摇椅（正对镜头）+ 莓红坐垫：放左前会挡住隔壁客厅右边 ——
    const cg = kit.group(root, [1.25, 0, 0.85], 0.75)
    ;[-0.24, 0.24].forEach(function (x) {
      arc(cg, 1.0, 0.025, 0.7, [x, 1.02, 0], [0, HALF, 1.5 * Math.PI - 0.35], pal.woodDark)
      rod(cg, [x, 0.06, 0.2], [x, 0.42, 0.18], 0.025, pal.wood)
      rod(cg, [x, 0.06, -0.2], [x, 0.42, -0.18], 0.025, pal.wood)
      rod(cg, [x, 0.42, -0.2], [x * 1.05, 1.05, -0.36], 0.028, pal.wood)
      kit.box(cg, [0.06, 0.04, 0.42], [x * 1.12, 0.64, -0.02], pal.wood, { r: 0.015 })
      rod(cg, [x * 1.12, 0.42, 0.16], [x * 1.12, 0.64, 0.16], 0.02, pal.wood)
    })
    kit.box(cg, [0.52, 0.05, 0.46], [0, 0.4, 0], pal.woodLight, { r: 0.015 })
    kit.box(cg, [0.44, 0.08, 0.4], [0, 0.45, 0.02], C.berry, { r: 0.035 })
    const rail = kit.box(cg, [0.56, 0.1, 0.05], [0, 0.96, -0.345], pal.wood, { r: 0.02 })
    rail.rotation.x = -0.2
    ;[-0.12, 0, 0.12].forEach(function (x) { rod(cg, [x, 0.45, -0.22], [x, 0.97, -0.33], 0.014, pal.wood, { seg: 6 }) })
    const cp = toRoom(cg, 0, 0.04)
    S('chair', cp[0], 0.53, cp[1], { r: 0.18 })

    // —— 左前：两层地坐垫 + 一盆蕨 ——
    kit.box(root, [0.56, 0.11, 0.56], [-1.35, 0, 0.85], C.mustard, { r: 0.05 })
    kit.box(root, [0.48, 0.1, 0.48], [-1.35, 0.11, 0.85], C.berryL, { r: 0.045, rot: 0.3 })
    S('cushion', -1.35, 0.21, 0.85, { r: 0.2 })
    kit.plant(root, [-1.75, 0, 1.38], 0.6, { pot: C.berry, leaf: C.pine, leaf2: C.pineL })

    // —— 地面空位 ——
    S('floor', -1.0, 0.02, -0.62)
    S('floor', 0.45, 0.02, -0.4, { easy: true })
    S('floor', 1.55, 0.02, -0.05)
    S('floor', 0.6, 0.02, 0.95)
    S('floor', 0.2, 0.02, 1.35, { easy: true })
    S('floor', -0.4, 0.03, 1.2)
    S('floor', -1.5, 0.02, 0.15)

    return spots
  },
}
