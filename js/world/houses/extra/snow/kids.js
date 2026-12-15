// 雪山小屋·童房（左墙那排靠前）：奶黄墙 + 白雪花。左后角雪屋玩具帐篷（冰砖缝、门洞朝镜头），
// 后墙一张红雪橇床（卷头当床头），上方莓红框雪景窗；右边一排彩色格子柜（正面朝镜头），
// 中间蓝色北欧圆地毯 + 小圆桌 + 两只小桶凳；左前莓红玩具箱，右前莓粉懒人沙发。
// 本房间转了 90°：镜头在局部的左前方 (-x,+z)。
const { C, arc, rod, flake, nordicRug, snowWindow } = require('./helpers')

module.exports = {
  id: 'kids',
  name: '童房',
  style: { wall: '#FFE6B3', floor: '#F6D2A2', floor2: '#EFBF86', floorKind: 'wood', trim: C.berry },

  build: function (root, kit) {
    const pal = kit.pal
    const THREE = kit.THREE
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2
    const FACE = Math.atan2(-0.73, 0.68) // 正对镜头的朝向
    const toRoom = function (g, x, z) {
      const c = Math.cos(g.rotation.y)
      const s = Math.sin(g.rotation.y)
      return [g.position.x + x * c + z * s, g.position.z - x * s + z * c]
    }
    function dome(parent, r, pos, sy, color) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, HALF), kit.mat(color))
      m.position.set(pos[0], pos[1], pos[2])
      m.scale.set(1, sy, 1)
      m.castShadow = true
      m.receiveShadow = true
      parent.add(m)
      return m
    }

    // —— 雪屋帐篷（左后角） ——
    const ix = -0.95
    const iz = -1.0
    const IR = 0.66
    const IH = 0.62
    dome(root, IR, [ix, 0, iz], IH / IR, C.snow)
    ;[0.2, 0.42].forEach(function (h) {
      kit.torus(root, IR * Math.sqrt(1 - (h / IH) * (h / IH)) + 0.004, 0.014, [ix, h, iz], C.ice, { rot: [HALF, 0, 0], cast: false, outline: false })
    })
    // 门廊小圆顶 + 门洞（朝镜头）
    const dg = kit.group(root, [ix + Math.sin(FACE) * 0.6, 0, iz + Math.cos(FACE) * 0.6], FACE)
    dome(dg, 0.32, [0, 0, 0], 1, C.snow)
    const door = kit.group(dg, [0, 0, 0.27], 0)
    door.rotation.x = -0.45
    kit.extrude(door, [[-0.13, 0], [0.13, 0], [0.13, 0.12], [0.09, 0.2], [0, 0.23], [-0.09, 0.2], [-0.13, 0.12]], 0.02, [0, 0, 0], C.blue, { cast: false })
    kit.plane(root, [0.56, 0.4], [ix + Math.sin(FACE) * 1.02, 0.004, iz + Math.cos(FACE) * 1.02], C.ice, { round: true })
    S('tent', ix + Math.sin(FACE) * 1.06, 0.02, iz + Math.cos(FACE) * 1.06, { easy: true })
    S('tent', ix + 0.05, IH, iz - 0.1, { r: 0.18 })

    // —— 红雪橇床（后墙），卷头在右端当床头 ——
    const bx0 = -0.1
    const bx1 = 1.5
    const bcx = (bx0 + bx1) / 2
    const bz = -1.13
    ;[-1.48, -0.78].forEach(function (z) {
      kit.box(root, [1.72, 0.05, 0.05], [bcx + 0.03, 0.0, z], pal.woodDark, { r: 0.015 })
      arc(root, 0.25, 0.035, Math.PI * 1.15, [bx1 + 0.02, 0.27, z], [0, 0, -HALF], pal.woodDark)
      ;[bx0 + 0.15, bcx, bx1 - 0.15].forEach(function (x) {
        kit.box(root, [0.05, 0.14, 0.05], [x, 0.04, z], pal.woodDark, { r: 0.01 })
      })
    })
    rod(root, [bx1 + 0.02, 0.52, -1.5], [bx1 + 0.02, 0.52, -0.76], 0.035, pal.woodDark)
    kit.box(root, [bx1 - bx0, 0.2, 0.82], [bcx, 0.14, bz], C.berry, { r: 0.05 })
    kit.box(root, [1.5, 0.15, 0.76], [bcx - 0.02, 0.34, bz], C.wool, { r: 0.05 })
    kit.box(root, [1.02, 0.05, 0.8], [0.4, 0.47, bz], C.mustard, { r: 0.02 })
    ;[0.15, 0.6].forEach(function (x) {
      kit.box(root, [0.14, 0.012, 0.03], [x, 0.52, bz], C.snow, { r: 0.004, cast: false, outline: false })
      kit.box(root, [0.14, 0.012, 0.03], [x, 0.52, bz], C.snow, { r: 0.004, cast: false, outline: false, rot: 1.05 })
      kit.box(root, [0.14, 0.012, 0.03], [x, 0.52, bz], C.snow, { r: 0.004, cast: false, outline: false, rot: -1.05 })
    })
    kit.box(root, [0.3, 0.12, 0.5], [1.28, 0.47, bz], C.berryL, { r: 0.05 })
    S('bed', 0.12, 0.52, -1.08, { easy: true })
    S('bed', 0.6, 0.52, -1.08)
    S('bed', 1.02, 0.49, -1.0)

    // —— 莓红框雪景窗 + 墙上白雪花 ——
    const wx = 0.65
    snowWindow(root, [wx, 1.25, -1.6], 0.8, 0.7, 'back', { frame: C.berry })
    S('sill', wx - 0.2, 1.19, -1.47, { deep: true, r: 0.17 })
    S('sill', wx + 0.2, 1.19, -1.47, { deep: true, r: 0.17 })
    ;[[-1.55, 1.3, 0.3], [-0.6, 1.75, 0.22], [-1.2, 2.2, 0.26], [-0.2, 2.35, 0.18], [1.65, 1.8, 0.24], [1.45, 2.4, 0.18], [0.3, 2.3, 0.16]].forEach(function (f) {
      flake(root, [f[0], f[1], -1.6], f[2], C.snow, 'back')
    })

    // —— 右边彩色格子柜：一排两个高格子，朝镜头偏转一点（正对 -x 时格子侧板会挡住里面） ——
    const cg = kit.group(root, [1.65, 0, 0.3], -HALF + 0.35)
    kit.box(cg, [1.0, 0.62, 0.02], [0, 0.02, -0.15], C.cream, { r: 0.006 })
    ;[-0.48, 0, 0.48].forEach(function (x) { kit.box(cg, [0.04, 0.62, 0.32], [x, 0.02, 0], pal.wood, { r: 0.012 }) })
    kit.box(cg, [1.0, 0.04, 0.32], [0, 0, 0], pal.wood, { r: 0.012 })
    kit.box(cg, [1.04, 0.04, 0.34], [0, 0.62, 0], pal.woodLight, { r: 0.015 })
    ;[[-0.24, C.berry], [0.24, C.blue]].forEach(function (c, i) {
      kit.box(cg, [0.44, 0.56, 0.012], [c[0], 0.05, -0.135], c[1], { r: 0.004, cast: false, outline: false })
      const p = toRoom(cg, c[0], 0.03)
      S('cubby', p[0], 0.04, p[1], { deep: i === 0, r: 0.18 })
      const q = toRoom(cg, c[0], 0)
      S('shelf', q[0], 0.66, q[1], { easy: i === 1, r: 0.18 })
    })

    // —— 蓝色北欧圆地毯 + 小圆桌 + 两只小桶凳 ——
    nordicRug(root, [0.3, 0.004, 0.5], 2.2, 1.6, [C.blue, C.cream, C.berry, C.ice], { round: true, n: 14 })
    const tx = 0.35
    const tz = 0.48
    ;[0, 2.09, 4.19].forEach(function (a) {
      rod(root, [tx + Math.cos(a) * 0.26, 0, tz + Math.sin(a) * 0.26], [tx + Math.cos(a) * 0.12, 0.46, tz + Math.sin(a) * 0.12], 0.03, C.berry)
    })
    kit.cyl(root, [0.42, 0.42, 0.05], [tx, 0.46, tz], C.cream, { seg: 26 })
    kit.torus(root, 0.42, 0.02, [tx, 0.485, tz], C.berry, { rot: [HALF, 0, 0], cast: false })
    ;[HALF, HALF + 2.09, HALF + 4.19].forEach(function (a, i) {
      S('table', tx + Math.cos(a) * 0.2, 0.51, tz + Math.sin(a) * 0.2, { easy: i === 0, r: 0.17 })
    })
    ;[[-0.4, 0.82, C.mustard], [0.95, 0.76, C.blue]].forEach(function (s) {
      kit.cyl(root, [0.17, 0.17, 0.28], [s[0], 0, s[1]], s[2], { seg: 16, r: 0.02 })
      kit.torus(root, 0.172, 0.014, [s[0], 0.1, s[1]], C.cream, { rot: [HALF, 0, 0], cast: false, outline: false })
      kit.torus(root, 0.172, 0.014, [s[0], 0.2, s[1]], C.cream, { rot: [HALF, 0, 0], cast: false, outline: false })
      kit.cyl(root, [0.16, 0.16, 0.04], [s[0], 0.28, s[1]], C.cream, { seg: 16 })
      S('stool', s[0], 0.32, s[1], { stand: true, r: 0.15 })
    })

    // —— 左前莓红玩具箱（敞口，正面朝镜头） ——
    const kg = kit.group(root, [-1.45, 0, 0.95], FACE)
    kit.box(kg, [0.72, 0.42, 0.46], [0, 0.03, 0], C.berry, { r: 0.03 })
    kit.box(kg, [0.62, 0.3, 0.36], [0, 0.03, 0], C.pineL, { r: 0.02, outline: false })
    kit.box(kg, [0.76, 0.04, 0.5], [0, 0.42, 0], C.cream, { r: 0.015 })
    kit.box(kg, [0.62, 0.05, 0.36], [0, 0.42, 0], C.pineL, { r: 0.01, outline: false })
    flake(kg, [0, 0.22, 0.235], 0.2, C.snow, 'back')
    ;[[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]].forEach(function (p) {
      kit.box(kg, [0.07, 0.04, 0.07], [p[0], 0, p[1]], pal.walnut, { r: 0.012 })
    })
    const k1 = toRoom(kg, -0.17, 0)
    const k2 = toRoom(kg, 0.17, 0)
    S('chest', k1[0], 0.47, k1[1], { r: 0.17 })
    S('chest', k2[0], 0.47, k2[1], { deep: true, r: 0.17 })

    // —— 右前莓粉懒人沙发 ——
    kit.sphere(root, 1, [1.3, 0.18, 1.26], C.berryL, { scale: [0.38, 0.22, 0.34], seg: 18 })
    kit.sphere(root, 1, [1.44, 0.3, 1.13], C.berryL, { scale: [0.38, 0.2, 0.17], rot: FACE, seg: 16 }) // 靠背：宽扁一条，别叠成两个球（像雪人）
    S('cushion', 1.22, 0.4, 1.32, { stand: true, r: 0.18 })

    // —— 地面空位 ——
    S('floor', -0.3, 0.02, -0.25)
    S('floor', -1.2, 0.02, 0.15, { easy: true })
    S('floor', 1.25, 0.02, -0.5, { deep: true, r: 0.16 })
    S('floor', 1.05, 0.02, -0.15, { stand: true })
    S('floor', 0.3, 0.03, 1.15, { easy: true })
    S('floor', -0.75, 0.02, 1.38)

    return spots
  },
}
