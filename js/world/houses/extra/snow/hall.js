// 雪山小屋·大厅：中间连通的开放空间（家具都矮，别挡后面的房间）。
// 右边一大块莓红北欧花纹椭圆地毯，上面一张雪橇茶几、三只针织软墩；左边松绿花边地毯上一张长木餐桌 + 两条铺莓红坐垫的长凳；
// 靠后一条矮木长凳 + 一箱木柴；三个角落放挂彩球的小盆栽松树；左前角羊毛毯上两个大地坐垫。
// 局部坐标：地板 y=0；x∈[-6.4,6.4]，z∈[-4,4]（12.8×8 米）。
const { C, arc, nordicRug, log, knitPouf, potPine } = require('./helpers')

module.exports = {
  id: 'hall',
  name: '大厅',
  style: { wall: C.cream, floor: '#EFBF86', floor2: '#E8B47C', floorKind: 'wood', trim: C.cream, size: [12.8, 8] },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 大椭圆北欧地毯 + 雪橇茶几 ——
    const rx = 2.5
    const rz = 0.1
    nordicRug(root, [rx, 0.004, rz], 6.2, 4.2, [C.berry, C.cream, C.pine, C.berryL], { round: true, n: 22, center: false })
    kit.plane(root, [3.0, 1.9], [rx, 0.028, rz], C.berryL, { round: true, outline: false })
    kit.plane(root, [2.5, 1.5], [rx, 0.034, rz], C.cream, { round: true, outline: false })
    const sg = kit.group(root, [rx, 0, rz - 0.15], 0)
    ;[-0.36, 0.36].forEach(function (z) {
      kit.box(sg, [1.6, 0.05, 0.05], [0, 0.02, z], C.berry, { r: 0.015 })
      arc(sg, 0.17, 0.028, Math.PI * 1.1, [0.8, 0.19, z], [0, 0, -HALF], C.berry)
      ;[-0.55, 0, 0.55].forEach(function (x) { kit.box(sg, [0.05, 0.32, 0.05], [x, 0.05, z], C.berry, { r: 0.012 }) })
    })
    ;[-0.48, -0.16, 0.16, 0.48].forEach(function (x) {
      kit.box(sg, [0.3, 0.05, 0.84], [x, 0.36, 0], pal.woodLight, { r: 0.015 })
    })
    S('coffee', rx - 0.48, 0.41, rz - 0.15)
    S('coffee', rx, 0.41, rz - 0.15, { easy: true })
    S('coffee', rx + 0.48, 0.41, rz - 0.15)
    // 三只针织软墩
    ;[[1.0, 1.0, C.cream], [4.1, 0.95, C.berryL], [2.6, 1.75, C.mustard]].forEach(function (p, i) {
      const y = knitPouf(root, [p[0], 0.03, p[1]], 0.34, 0.38, p[2])
      S('pouf', p[0], y, p[1], { easy: i === 0, r: 0.22 })
    })

    // —— 长木餐桌 + 两条长凳 ——
    const tx = -3.0
    const tz = -1.0
    nordicRug(root, [tx, 0.004, tz], 3.1, 2.3, [C.pine, C.cream, C.berry, C.mustard], { center: false })
    ;[[-0.98, -0.34], [0.98, -0.34], [-0.98, 0.34], [0.98, 0.34]].forEach(function (p) {
      kit.cyl(root, [0.06, 0.05, 0.68], [tx + p[0], 0, tz + p[1]], pal.woodDark, { seg: 10 })
    })
    kit.box(root, [2.0, 0.1, 0.72], [tx, 0.58, tz], pal.woodDark, { r: 0.02 })
    kit.box(root, [2.24, 0.07, 0.92], [tx, 0.68, tz], pal.woodLight, { r: 0.025 })
    // 红格子桌旗
    kit.box(root, [1.9, 0.008, 0.3], [tx, 0.75, tz], C.berry, { r: 0.003, cast: false, outline: false })
    ;[-0.7, -0.35, 0, 0.35, 0.7].forEach(function (x) {
      kit.box(root, [0.05, 0.01, 0.3], [tx + x, 0.751, tz], C.cream, { r: 0.002, cast: false, outline: false })
    })
    S('table', tx - 0.7, 0.75, tz - 0.05, { easy: true })
    S('table', tx, 0.75, tz + 0.08)
    S('table', tx + 0.7, 0.75, tz - 0.05)
    function bench(z) {
      ;[-0.82, 0.82].forEach(function (dx) { kit.box(root, [0.08, 0.36, 0.3], [tx + dx, 0, z], pal.wood, { r: 0.02 }) })
      kit.box(root, [2.0, 0.05, 0.34], [tx, 0.36, z], pal.woodLight, { r: 0.02 })
      kit.box(root, [1.9, 0.06, 0.3], [tx, 0.41, z], C.berry, { r: 0.025 })
    }
    bench(-0.25)
    bench(-1.75)
    S('bench', tx - 0.55, 0.47, -0.25, { stand: true, easy: true })
    S('bench', tx + 0.55, 0.47, -0.25, { stand: true })
    S('bench', tx, 0.47, -1.75, { stand: true, deep: true })

    // —— 靠后一条矮木长凳 + 一箱木柴 ——
    const bz = -3.15
    ;[-0.6, 1.4].forEach(function (x) { kit.box(root, [0.08, 0.4, 0.34], [x, 0, bz], pal.woodDark, { r: 0.02 }) })
    kit.box(root, [2.2, 0.05, 0.38], [0.4, 0.4, bz], pal.wood, { r: 0.02 })
    kit.box(root, [2.0, 0.04, 0.04], [0.4, 0.14, bz], pal.woodDark, { r: 0.012 })
    S('bench', -0.15, 0.45, bz, { easy: true, r: 0.18 })
    S('bench', 0.95, 0.45, bz, { r: 0.18 })
    const cx = 2.3
    kit.box(root, [0.7, 0.36, 0.45], [cx, 0, bz], pal.woodDark, { r: 0.02 })
    kit.box(root, [0.62, 0.3, 0.37], [cx, 0.02, bz], pal.walnut, { r: 0.01, outline: false })
    ;[[-0.17, 0.33], [0.0, 0.33], [0.17, 0.33]].forEach(function (p, i) {
      log(root, 0.55, 0.075, [cx + p[0], p[1] + 0.03, bz - 0.06], HALF, { bark: i % 2 ? pal.woodDark : pal.walnut })
    })
    S('basket', cx, 0.36, bz + 0.1, { deep: true, r: 0.2, stand: true })

    // —— 三个角落的小盆栽松树（矮） ——
    potPine(root, [-5.8, 0, -3.4], 0.8, C.berry)
    potPine(root, [5.85, 0, -3.4], 0.8, C.cream)
    potPine(root, [-5.85, 0, 3.4], 0.7, C.mustard)
    S('plant', -5.35, 0.02, -3.45, { deep: true })

    // —— 左前角：羊毛毯 + 两个大地坐垫 ——
    kit.plane(root, [1.9, 1.2], [-4.4, 0.004, 2.6], C.snow, { round: true })
    ;[[-0.85, 0.15, 0.5], [0.85, -0.1, 0.46], [-0.2, 0.55, 0.42], [0.45, 0.5, 0.4]].forEach(function (l) {
      kit.plane(root, [l[2], l[2] * 0.8], [-4.4 + l[0], 0.004, 2.6 + l[1]], C.snow, { round: true })
    })
    kit.box(root, [0.68, 0.14, 0.68], [-4.8, 0.016, 2.55], C.mustard, { r: 0.06, rot: 0.25 })
    kit.box(root, [0.62, 0.14, 0.62], [-3.95, 0.016, 2.75], C.berryL, { r: 0.06, rot: -0.2 })
    kit.sphere(root, 0.035, [-4.8, 0.156, 2.55], C.cream, { seg: 8 })
    kit.sphere(root, 0.035, [-3.95, 0.156, 2.75], C.cream, { seg: 8 })
    S('cushion', -4.8, 0.156, 2.55, { r: 0.22 })
    S('cushion', -3.95, 0.156, 2.75, { easy: true, r: 0.22 })

    // —— 地面空位 ——
    S('floor', -5.3, 0.02, 0.8, { easy: true })
    S('floor', -5.5, 0.02, 1.9)
    S('floor', -3.0, 0.02, 2.9)
    S('floor', -1.6, 0.02, 1.9, { easy: true })
    S('floor', -0.3, 0.02, 0.6)
    S('floor', 0.85, 0.04, -1.3)
    S('floor', 4.6, 0.04, -1.1)
    S('floor', 5.6, 0.02, 0.6, { easy: true })
    S('floor', 5.4, 0.02, -2.2, { deep: true })
    S('floor', -0.9, 0.02, -2.4, { deep: true })
    S('floor', -5.0, 0.02, -2.4, { deep: true })
    S('floor', 3.0, 0.02, 2.9)
    S('floor', 0.6, 0.02, 2.6)
    S('floor', 2.5, 0.03, -1.6)
    S('floor', -2.0, 0.02, -2.6)
    S('floor', 4.2, 0.02, 2.6)
    S('floor', 6.0, 0.02, 3.3)

    return spots
  },
}
