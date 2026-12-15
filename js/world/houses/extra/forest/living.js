// 客厅（森林木屋）：后墙正中一座到顶的石头壁炉（暖火、木梁壁炉台、石头炉台），左后小窗 + 格子窗帘；
// 左墙一张绿沙发（格子靠垫）面朝屋里，中间编织圆地毯 + 树墩切片茶几，右边摇椅对着壁炉，右后角柴火架 + 墙板架 + 挂提灯，
// 左前落地灯，右前一筐松果、地上格子坐垫。
const H = require('./helpers')
const F = H.F

module.exports = {
  id: 'living',
  name: '客厅',
  style: { wall: F.chink, floor: F.logB, floor2: F.woodD, floorKind: 'wood', trim: F.trim },

  build: function (root, kit) {
    const THREE = kit.THREE
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 原木墙 + 左后小窗 + 格子窗帘 ——
    const hole = H.win(root, kit, -1.25, 1.31, 0.7, 0.81)
    H.logWall(root, kit, { holes: [hole] })
    ;[-1.84, -0.66].forEach(function (x) {
      H.plaidBox(root, kit, [0.24, 1.2, 0.08], [x, 1.05, -1.45], { axis: 'y', gap: 0.3, bw: 0.06, r: 0.035 })
    })
    kit.cyl(root, [0.025, 0.025, 1.5], [-1.25, 2.31, -1.45], F.woodD, { rot: [0, 0, HALF], center: true, seg: 10 })
    kit.sphere(root, 0.045, [-2.0, 2.31, -1.45], F.woodD, { seg: 10 })
    kit.sphere(root, 0.045, [-0.5, 2.31, -1.45], F.woodD, { seg: 10 })
    S('sill', -1.45, 1.25, -1.46, { deep: true })
    S('sill', -1.05, 1.25, -1.46, { deep: true })

    // —— 石头壁炉（到顶） ——
    const CX = 0.3
    kit.box(root, [1.5, 1.15, 0.48], [CX, 0, -1.36], F.stoneD, { r: 0.02 })
    kit.box(root, [1.1, 1.61, 0.4], [CX, 1.15, -1.4], F.stoneD, { r: 0.02 })
    // 石块：正面 + 右侧面（镜头那一侧），一排排错开，避开炉口
    let seed = 7
    const rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
    const tones = [F.stone, F.stoneL, '#E9CDB6']
    // 一块块圆鼓鼓的石头：每排高低不一、每块宽窄厚薄不一，错缝摆
    function stones(a0, a1, y0, y1, face, at, skip) {
      let y = y0
      let row = 0
      while (y < y1 - 0.08) {
        const rowH = Math.min(0.15 + rnd() * 0.08, y1 - y - 0.01)
        let a = a0 - (row % 2 ? 0 : 0.09)
        while (a < a1 - 0.06) {
          const w = 0.17 + rnd() * 0.19
          const lo = Math.max(a, a0)
          const hi = Math.min(a + w, a1)
          const ww = hi - lo - 0.03
          const c = (lo + hi) / 2
          const h = rowH - 0.02 - rnd() * 0.035
          const yy = y + (rowH - h) * rnd()
          const inSkip = skip && c > skip[0] && c < skip[1] && yy + h > skip[2] && yy < skip[3]
          if (ww > 0.06 && h > 0.06 && !inSkip) {
            const tone = tones[Math.floor(rnd() * 3)]
            const d = 0.08 + rnd() * 0.03
            const r = Math.min(ww, h) * 0.4
            if (face === 'front') kit.box(root, [ww, h, d], [c, yy, at], tone, { r: r, cast: false })
            else kit.box(root, [d, h, ww], [at, yy, c], tone, { r: r, cast: false })
          }
          a += w
        }
        y += rowH
        row++
      }
    }
    stones(CX - 0.75, CX + 0.75, 0.02, 1.13, 'front', -1.14, [CX - 0.42, CX + 0.42, 0.12, 0.8])
    stones(-1.6, -1.12, 0.02, 1.13, 'right', CX + 0.73, null)
    stones(CX - 0.55, CX + 0.55, 1.29, 2.74, 'front', -1.22, null)
    stones(-1.6, -1.2, 1.29, 2.74, 'right', CX + 0.53, null)
    // 炉口：深色内膛 + 横石楣 + 两根柴 + 火苗
    kit.box(root, [0.76, 0.66, 0.04], [CX, 0.13, -1.11], F.iron, { r: 0.02, cast: false })
    kit.box(root, [0.92, 0.14, 0.09], [CX, 0.79, -1.1], F.stoneL, { r: 0.04 })
    ;[-0.3, 0.3].forEach(function (a) {
      kit.cyl(root, [0.05, 0.05, 0.5], [CX, 0.2, -1.0], F.bark, { rot: [0, a, HALF], center: true, seg: 10 })
    })
    kit.cyl(root, [0.15, 0.0001, 0.4], [CX, 0.2, -1.0], '#FF8A3D', { emissive: '#FF6A1A', emissiveIntensity: 0.85, seg: 12, cast: false })
    kit.cyl(root, [0.09, 0.0001, 0.27], [CX - 0.1, 0.2, -0.97], F.glow, { emissive: '#FFC53A', emissiveIntensity: 0.9, seg: 10, cast: false })
    kit.cyl(root, [0.08, 0.0001, 0.24], [CX + 0.11, 0.2, -0.98], F.glow, { emissive: '#FFC53A', emissiveIntensity: 0.9, seg: 10, cast: false })
    // 石头炉台
    kit.box(root, [1.7, 0.14, 0.44], [CX, 0, -0.9], F.stone, { r: 0.03 })
    S('bench', CX - 0.62, 0.14, -0.9)
    // 炉台右半边不放：摇椅正好在它和镜头之间
    // 木梁壁炉台 + 两个托架
    ;[-0.7, 0.7].forEach(function (dx) {
      kit.box(root, [0.1, 0.16, 0.18], [CX + dx, 0.99, -1.06], F.woodD, { r: 0.02 })
    })
    kit.box(root, [1.75, 0.12, 0.3], [CX, 1.15, -1.03], F.woodD, { r: 0.03 })
    S('shelf', CX - 0.6, 1.27, -1.02)
    S('shelf', CX, 1.27, -1.02, { easy: true })
    S('shelf', CX + 0.6, 1.27, -1.02)
    // 壁炉台前沿挂一串枫叶
    ;[F.red, F.mustard, kit.pal.amber, F.green, F.red, F.mustard, kit.pal.amber, F.green, F.red].forEach(function (c, i) {
      H.leaf(root, kit, [CX - 0.8 + i * 0.2, 1.08 - (i % 2) * 0.025, -0.872], 0.45, c, { tilt: (i % 2 ? 0.35 : -0.3) + Math.PI })
    })
    H.pinecone(root, kit, [CX - 0.82, 1.27, -1.08], 1.0)
    H.pinecone(root, kit, [CX + 0.83, 1.27, -1.06], 0.9)
    H.pinecone(root, kit, [CX + 0.77, 1.27, -1.13], 0.8)
    // 壁炉上方：树墩切片挂牌，刻一棵小松树
    const plq = kit.group(root, [CX, 1.86, -1.2], 0)
    kit.cyl(plq, [0.3, 0.3, 0.05], [0, 0, 0.025], F.bark, { rot: [HALF, 0, 0], center: true, seg: 24 })
    kit.cyl(plq, [0.26, 0.26, 0.02], [0, 0, 0.055], F.ring, { rot: [HALF, 0, 0], center: true, seg: 24, cast: false })
    kit.extrude(plq, [[-0.15, -0.08], [0.15, -0.08], [0, 0.12]], 0.015, [0, -0.07, 0.06], F.green, { cast: false })
    kit.extrude(plq, [[-0.12, 0.02], [0.12, 0.02], [0, 0.18]], 0.015, [0, -0.03, 0.065], F.greenD, { cast: false })
    kit.box(plq, [0.04, 0.07, 0.015], [0, -0.17, 0.06], F.bark, { r: 0.004, cast: false })

    // —— 左墙绿沙发（面朝屋里，组内按“贴后墙朝 +z”摆，再转 90°） ——
    const sofa = kit.group(root, [-1.58, 0, -0.1], HALF)
    ;[[-0.75, -0.3], [0.75, -0.3], [-0.75, 0.3], [0.75, 0.3]].forEach(function (p) {
      kit.cyl(sofa, [0.045, 0.035, 0.08], [p[0], 0, p[1]], F.bark, { seg: 10 })
    })
    kit.box(sofa, [1.7, 0.3, 0.8], [0, 0.08, 0], F.green, { r: 0.06 })
    // 靠背略低于两侧抱枕，让厨房柴火箱上的扁平物品露出来。
    kit.box(sofa, [1.7, 0.43, 0.22], [0, 0.3, -0.29], F.green, { r: 0.09 })
    kit.box(sofa, [0.2, 0.5, 0.82], [-0.85, 0.08, 0], F.greenD, { r: 0.09 })
    kit.box(sofa, [0.2, 0.5, 0.82], [0.85, 0.08, 0], F.greenD, { r: 0.09 })
    kit.box(sofa, [1.5, 0.12, 0.58], [0, 0.38, 0.08], F.greenL, { r: 0.05 })
    H.plaidBox(sofa, kit, [0.36, 0.34, 0.12], [-0.52, 0.47, -0.13], { rot: [-0.25, 0, 0.08], gap: 0.18, bw: 0.06, r: 0.05 })
    H.plaidBox(sofa, kit, [0.34, 0.32, 0.12], [0.55, 0.47, -0.13], { rot: [-0.25, 0, -0.1], gap: 0.17, bw: 0.06, r: 0.05, base: F.green, band: F.red })
    S('sofa', -1.42, 0.5, -0.55)
    S('sofa', -1.42, 0.5, -0.1, { easy: true })
    S('sofa', -1.42, 0.5, 0.35, { easy: true })

    // —— 编织圆地毯 + 树墩切片茶几 ——
    H.braidRug(root, kit, [-0.15, 0, 0.35], 2.5, 1.6, [F.red, F.cream, F.green, F.mustard, F.red])
    const TX = -0.35
    const TZ = 0.3
    kit.cyl(root, [0.26, 0.21, 0.34], [TX, 0, TZ], F.bark, { seg: 16 })
    kit.cyl(root, [0.58, 0.58, 0.07], [TX, 0.34, TZ], F.bark, { seg: 28 })
    kit.cyl(root, [0.53, 0.53, 0.012], [TX, 0.41, TZ], F.ring, { seg: 28, cast: false })
    kit.cyl(root, [0.36, 0.36, 0.003], [TX, 0.422, TZ], F.wood, { seg: 24, cast: false, outline: false })
    kit.cyl(root, [0.17, 0.17, 0.003], [TX, 0.425, TZ], F.ring, { seg: 16, cast: false, outline: false })
    S('coffee', TX, 0.428, TZ - 0.24, { easy: true })
    S('coffee', TX - 0.21, 0.428, TZ + 0.12)
    S('coffee', TX + 0.21, 0.428, TZ + 0.12, { easy: true })

    // —— 摇椅（右边，斜对壁炉，座位朝镜头这边） ——
    const rc = kit.group(root, [1.2, 0, -0.25], -0.36)
    function rocker(x) {
      const R = 0.9
      const arc = 0.7
      const geo = new THREE.TorusGeometry(R, 0.028, 6, 14, arc)
      geo.rotateZ(-HALF - arc / 2)
      geo.rotateY(HALF)
      geo.translate(x, R + 0.03, 0.02)
      const m = new THREE.Mesh(geo, kit.mat(F.woodD))
      m.castShadow = true
      m.receiveShadow = true
      rc.add(m)
    }
    rocker(-0.25)
    rocker(0.25)
    ;[[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]].forEach(function (p) {
      kit.cyl(rc, [0.026, 0.026, 0.38], [p[0], 0.04, p[1]], F.wood, { seg: 8 })
    })
    kit.box(rc, [0.58, 0.06, 0.52], [0, 0.4, 0], F.woodD, { r: 0.02 })
    H.plaidBox(rc, kit, [0.5, 0.07, 0.46], [0, 0.46, 0.02], { gap: 0.25, bw: 0.07, r: 0.03 })
    ;[-0.25, 0.25].forEach(function (x) {
      kit.cyl(rc, [0.028, 0.028, 0.66], [x, 0.42, -0.24], F.wood, { seg: 8 })
      kit.cyl(rc, [0.024, 0.024, 0.24], [x, 0.44, 0.2], F.wood, { seg: 8 })
      kit.box(rc, [0.07, 0.04, 0.52], [x * 1.12, 0.66, -0.01], F.woodD, { r: 0.015 })
    })
    kit.box(rc, [0.6, 0.09, 0.05], [0, 1.0, -0.24], F.woodD, { r: 0.02 })
    ;[-0.12, 0, 0.12].forEach(function (x) {
      kit.cyl(rc, [0.016, 0.016, 0.5], [x, 0.5, -0.24], F.wood, { seg: 6 })
    })
    S('armchair', 1.186, 0.54, -0.21)

    // —— 右后角：柴火架 + 墙板架 + 挂提灯 ——
    kit.box(root, [0.78, 0.04, 0.42], [1.575, 0, -1.27], F.iron, { r: 0.01 })
    ;[1.205, 1.945].forEach(function (x) {
      kit.box(root, [0.04, 0.72, 0.42], [x, 0.04, -1.27], F.iron, { r: 0.01 })
    })
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 5; i++) {
        const x = 1.3 + i * 0.14 + (r % 2) * 0.03
        const y = 0.11 + r * 0.13
        kit.cyl(root, [0.064, 0.064, 0.4], [x, y, -1.27], (i + r) % 2 ? F.bark : F.woodD, { rot: [HALF, 0, 0], center: true, seg: 10 })
        kit.cyl(root, [0.05, 0.05, 0.008], [x, y, -1.068], F.ring, { rot: [HALF, 0, 0], center: true, seg: 10, cast: false, outline: false })
      }
    }
    kit.box(root, [0.8, 0.04, 0.44], [1.575, 0.72, -1.27], F.wood, { r: 0.012 })
    S('shelf', 1.575, 0.76, -1.27, { deep: true })
    kit.box(root, [0.75, 0.05, 0.24], [1.575, 1.55, -1.37], F.wood, { r: 0.015 })
    ;[1.3, 1.85].forEach(function (x) { kit.box(root, [0.04, 0.14, 0.14], [x, 1.41, -1.44], F.woodD, { r: 0.01 }) })
    S('shelf', 1.38, 1.6, -1.36)
    S('shelf', 1.78, 1.6, -1.36, { deep: true })
    kit.box(root, [0.04, 0.04, 0.24], [1.575, 2.3, -1.4], F.iron, { r: 0.01 })
    kit.cyl(root, [0.008, 0.008, 0.16], [1.575, 2.14, -1.3], F.iron, { seg: 6, cast: false })
    H.lantern(root, kit, [1.575, 1.86, -1.3], 0.95)

    // —— 左前落地灯（暖光） ——
    const LX = -1.72
    const LZ = 1.3
    kit.cyl(root, [0.17, 0.19, 0.05], [LX, 0, LZ], F.iron, { seg: 16 })
    kit.cyl(root, [0.024, 0.024, 1.36], [LX, 0.05, LZ], F.iron, { seg: 8 })
    kit.cyl(root, [0.28, 0.19, 0.32], [LX, 1.36, LZ], F.cream, { seg: 18, emissive: '#FFD27A', emissiveIntensity: 0.55 })
    kit.cyl(root, [0.285, 0.285, 0.05], [LX, 1.36, LZ], F.red, { seg: 18 })

    // —— 右前：一筐松果 + 地上格子坐垫 ——
    const BX = 1.55
    const BZ = 1.15
    kit.cyl(root, [0.24, 0.28, 0.28], [BX, 0, BZ], F.wood, { seg: 18 })
    kit.torus(root, 0.27, 0.022, [BX, 0.14, BZ], F.woodD, { rot: [HALF, 0, 0] })
    kit.torus(root, 0.28, 0.025, [BX, 0.27, BZ], F.woodD, { rot: [HALF, 0, 0] })
    kit.cyl(root, [0.25, 0.25, 0.02], [BX, 0.22, BZ], F.bark, { seg: 16, cast: false })
    H.pinecone(root, kit, [BX - 0.1, 0.24, BZ - 0.12], 1.1)
    H.pinecone(root, kit, [BX + 0.08, 0.24, BZ - 0.14], 1.0)
    H.pinecone(root, kit, [BX + 0.17, 0.24, BZ - 0.02], 0.9)
    S('basket', BX - 0.03, 0.24, BZ + 0.08)
    const cushTop = H.plaidBox(root, kit, [0.52, 0.13, 0.52], [0.55, 0, 1.28], { rotY: 0.2, gap: 0.26, bw: 0.08, r: 0.05, base: F.green, band: F.red })
    S('cushion', 0.55, cushTop, 1.28, { easy: true })

    // —— 左后角的蕨类盆栽 ——
    kit.plant(root, [-1.7, 0, -1.28], 0.95, { pot: F.red, leaf: F.green, leaf2: F.greenL })
    S('plant', -1.0, 0.02, -0.95)

    // —— 地面空位 ——
    S('floor', 0.55, 0.04, 0.45)
    S('floor', -0.9, 0.02, 1.35, { easy: true })
    S('floor', 1.0, 0.02, 0.88)
    S('floor', 1.65, 0.02, 0.35)
    S('floor', 1.55, 0.02, -0.85, { deep: true })
    S('floor', 0.15, 0.02, -0.55)

    return spots
  },
}
