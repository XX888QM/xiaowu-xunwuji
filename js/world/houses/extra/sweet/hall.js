// 大厅（甜品屋）：草莓牛奶粉 + 奶油格子地砖的开放大厅（周围是各个房间的家具区），家具一律矮，别挡后面的房间。
// 左中一座三层“生日蛋糕”圆桌（巧克力层、草莓层、柠檬层，每层奶油往下滴）+ 四只甜甜圈坐墩；
// 右边薄荷大马卡龙茶几 + 两把纸杯蛋糕扶手椅，压在香芋条纹地毯上；后排一条瑞士卷长凳；
// 前面一大块棒棒糖螺旋地毯 + 两颗软糖坐垫、糖果篮、冰淇淋小推车；三个角上棉花糖小盆栽。
// 局部坐标：x∈[-6.4,6.4]，z∈[-4,4]。后排（z<-2.6）只放 0.45 米以下的东西；左边（x<-5）只放矮东西。
const { C, PI, put, arc, swirl, dripRow, cake, macaron, cupcake } = require('./candy')

module.exports = {
  id: 'hall',
  name: '大厅',
  style: { wall: '#FFD3E0', floor: '#FFF7EC', floor2: '#FFDDE8', floorKind: 'tile', trim: C.cream, size: [12.8, 8] },

  build: function (root, kit) {
    const THREE = kit.THREE
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const CAM = 0.75 // 镜头水平方向（从 +z 往 +x 量的角度），朝镜头的一面放物品

    // —— 左中：三层蛋糕圆桌 ——
    const KX = -2.6
    const KZ = -0.5
    kit.plane(root, [3.4, 3.4], [KX, 0.012, KZ], C.mint, { round: true })
    kit.plane(root, [2.95, 2.95], [KX, 0.024, KZ], C.mintLight, { round: true })
    const t1 = cake(root, KX, KZ, 1.0, [[C.choco, 0.17], [C.cream, 0.04], [C.choco, 0.13]], C.cream, { y: 0.024, seg: 36, drips: 28, dripSize: 0.05 })
    const t2 = cake(root, KX, KZ, 0.7, [[C.pink, 0.1], [C.cream, 0.03], [C.pink, 0.08]], C.cream, { y: t1, seg: 32, drips: 20 })
    const t3 = cake(root, KX, KZ, 0.42, [[C.lemon, 0.1]], C.berry, { y: t2, seg: 28, drips: 14 })
    // 顶层一圈奶油小花
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI
      kit.sphere(root, 0.04, [KX + Math.sin(a) * 0.36, t3 + 0.02, KZ + Math.cos(a) * 0.36], C.cream, { seg: 8 })
    }
    S('table', KX - 0.15, t3, KZ + 0.1, { easy: true })
    S('table', KX + 0.16, t3, KZ - 0.12)
    ;[CAM - 0.62, CAM + 0.55].forEach(function (a) {
      S('table', KX + Math.sin(a) * 0.56, t2, KZ + Math.cos(a) * 0.56, { stand: true })
    })
    ;[CAM - 0.95, CAM - 0.05, CAM + 0.85].forEach(function (a, i) {
      S('table', KX + Math.sin(a) * 0.86, t1, KZ + Math.cos(a) * 0.86, { stand: true, easy: i === 1 })
    })

    // —— 四只甜甜圈坐墩（面团圈 + 彩色糖霜 + 糖粒，中间填奶油） ——
    const icings = [C.berry, C.taro, C.mint, C.lemon]
    ;[0.05, 1.55, -1.15, 2.55].forEach(function (a, i) {
      const x = KX + Math.sin(a) * 1.58
      const z = KZ + Math.cos(a) * 1.58
      kit.torus(root, 0.3, 0.13, [x, 0.13, z], C.biscuit, { rot: [PI / 2, 0, 0] })
      kit.torus(root, 0.3, 0.125, [x, 0.19, z], icings[i], { rot: [PI / 2, 0, 0], scale: [1, 1, 0.7] })
      kit.cyl(root, [0.2, 0.2, 0.24], [x, 0.03, z], C.cream, { seg: 18 })
      ;[0, 1, 2, 3, 4, 5].forEach(function (k) {
        const b = (k / 6) * 2 * PI + i
        kit.box(root, [0.06, 0.014, 0.018], [x + Math.sin(b) * 0.3, 0.272, z + Math.cos(b) * 0.3], k % 2 ? C.cream : C.blue,
          { r: 0.005, rot: b + 0.8, outline: false, cast: false })
      })
      S('pouf', x, 0.28, z, { easy: i === 0, deep: i === 3 })
    })

    // —— 右边：香芋条纹地毯 + 薄荷大马卡龙茶几 + 两把纸杯蛋糕扶手椅 ——
    const MX = 3.0
    const MZ = -0.4
    kit.plane(root, [3.2, 2.6], [MX, 0.012, MZ + 0.1], C.taro, { r: 0.06 })
    for (let i = 0; i < 6; i++) kit.box(root, [0.24, 0.012, 2.54], [MX - 1.3 + i * 0.52, 0.016, MZ + 0.1], C.taroLight, { r: 0.004, outline: false, cast: false })
    const mt = macaron(root, MX, 0.024, MZ, 0.56, 0.42, C.mint, C.cream, { seg: 26 })
    S('coffee', MX - 0.2, mt, MZ - 0.1, { easy: true })
    S('coffee', MX + 0.2, mt, MZ - 0.1)
    S('coffee', MX, mt, MZ + 0.26)
    // 纸杯蛋糕扶手椅：纸杯底座 + 奶油坐垫 + 背后一圈奶油卷（开口朝茶几）
    ;[[1.85, 0.4], [3.95, -1.55]].forEach(function (c, i) {
      const face = Math.atan2(MX - c[0], MZ - c[1])
      cupcake(root, c[0], c[1], 0.38, 0.28, i ? C.blue : C.berry, C.cream, null, { n: 14, frost: false })
      kit.cyl(root, [0.37, 0.37, 0.08], [c[0], 0.28, c[1]], C.cream, { seg: 24 })
      const back = new THREE.TorusGeometry(0.31, 0.11, 8, 20, PI * 1.15)
      // 躺平圆环 t 角对应 phi = π/2 - t - γ；让圆环中点对着 face + π（背后）
      put(root, back, [c[0], 0.47, c[1]], i ? C.blue : C.berry, { rot: [PI / 2, 0, PI / 2 - PI * 0.575 - (face + PI)] })
      S('armchair', c[0] + Math.sin(face) * 0.06, 0.36, c[1] + Math.cos(face) * 0.06, { stand: true, easy: i === 0 })
    })

    // —— 后排：瑞士卷长凳（矮） ——
    const RX = 0.6
    const RZ = -2.75
    ;[-0.7, 0.7].forEach(function (d) { kit.box(root, [0.12, 0.12, 0.36], [RX + d, 0, RZ], C.choco, { r: 0.03 }) })
    kit.cyl(root, [0.2, 0.2, 1.8], [RX, 0.24, RZ], C.biscuit, { rot: [0, 0, PI / 2], center: true, seg: 22 })
    swirl(root, 0.19, [RX + 0.9, 0.24, RZ], C.biscuit, C.cream, { rotY: PI / 2, t: 0.02, back: false, seg: 22 })
    swirl(root, 0.19, [RX - 0.9, 0.24, RZ], C.biscuit, C.cream, { rotY: -PI / 2, t: 0.02, back: false, seg: 22 })
    dripRow(root, RX - 0.8, RX + 0.8, 0.43, RZ + 0.02, C.cream, { size: 0.03, step: 0.16 })
    S('bench', RX - 0.4, 0.44, RZ, { stand: true })
    S('bench', RX + 0.4, 0.44, RZ, { stand: true })

    // —— 前面：棒棒糖螺旋大地毯 + 两颗软糖坐垫 ——
    const WX = 0.2
    const WZ = 2.2
    kit.plane(root, [2.9, 2.2], [WX, 0.012, WZ], C.cream, { round: true })
    const spiral = (function () {
      const pts = []
      for (let i = 0; i <= 80; i++) {
        const u = i / 80
        const a = u * 3 * 2 * PI
        const rr = 0.08 + 1.28 * u
        pts.push(new THREE.Vector3(rr * Math.cos(a), 0, rr * Math.sin(a) * 0.76))
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.11, 5, false)
    })()
    put(root, spiral, [WX, 0.018, WZ], C.berry, { scale: [1, 0.08, 1], outline: false, cast: false })
    ;[[-0.65, 2.55, C.mint], [1.05, 1.85, C.lemon]].forEach(function (g, i) {
      kit.sphere(root, 1, [g[0], 0.1, g[1]], g[2], { scale: [0.3, 0.17, 0.3], seg: 20 })
      ;[[0.1, 0.05], [-0.12, 0.08], [0.02, -0.14], [-0.08, -0.06], [0.16, -0.08]].forEach(function (d) {
        kit.sphere(root, 0.018, [g[0] + d[0], 0.26 - Math.hypot(d[0], d[1]) * 0.3, g[1] + d[1]], C.cream, { seg: 6, outline: false, cast: false })
      })
      S('cushion', g[0], 0.27, g[1], { easy: i === 1, stand: true })
    })

    // —— 右前：冰淇淋小推车（条纹车身、甜甜圈轮子、拐杖糖把手） ——
    const CX = 4.9
    const CZ = 2.6
    kit.box(root, [1.1, 0.5, 0.56], [CX, 0.22, CZ], C.cream, { r: 0.05 })
    for (let i = 0; i < 6; i++) kit.box(root, [0.09, 0.48, 0.57], [CX - 0.45 + i * 0.18, 0.23, CZ], C.berry, { r: 0.01, outline: false, cast: false })
    kit.box(root, [1.16, 0.06, 0.6], [CX, 0.72, CZ], C.mint, { r: 0.025 })
    dripRow(root, CX - 0.55, CX + 0.55, 0.73, CZ + 0.305, C.mint, { size: 0.03, step: 0.14 })
    ;[-0.36, 0.36].forEach(function (d) {
      kit.torus(root, 0.15, 0.06, [CX + d, 0.2, CZ + 0.3], C.biscuit)
      kit.cyl(root, [0.09, 0.09, 0.03], [CX + d, 0.2, CZ + 0.3], C.choco, { rot: [PI / 2, 0, 0], center: true, seg: 14 })
    })
    kit.cyl(root, [0.03, 0.03, 0.4], [CX - 0.62, 0.5, CZ], C.red, { seg: 8 })
    arc(root, 0.08, 0.03, PI, [CX - 0.54, 0.9, CZ], C.red, { seg: 10 })
    S('cart', CX - 0.25, 0.78, CZ, { easy: true })
    S('cart', CX + 0.25, 0.78, CZ)

    // —— 前中：糖果篮（纸杯造型，边上搁两颗糖） ——
    cupcake(root, 1.9, 3.3, 0.3, 0.32, C.lemon, C.berry, null, { n: 14, frost: false })
    kit.cyl(root, [0.25, 0.25, 0.02], [1.9, 0.3, 3.3], C.pink, { seg: 20, cast: false })
    ;[[0.16, 0.24, C.taro], [-0.2, 0.2, C.mint]].forEach(function (d) {
      const g = kit.group(root, [1.9 + d[0], 0.34, 3.3 + d[1]], d[0] * 4)
      kit.sphere(g, 0.05, [0, 0, 0], d[2], { seg: 10 })
      kit.cone(g, 0.04, 0.07, [0.05, 0, 0], d[2], { rot: [0, 0, -PI / 2], center: true, seg: 8 })
      kit.cone(g, 0.04, 0.07, [-0.05, 0, 0], d[2], { rot: [0, 0, PI / 2], center: true, seg: 8 })
    })
    S('basket', 1.9, 0.32, 3.3, { deep: true, r: 0.24 })

    // —— 三个角：棉花糖小盆栽（纸杯盆 + 细棍 + 粉紫两团棉花糖，矮） ——
    ;[[-5.9, -3.4, C.pink], [5.85, -3.35, C.taroLight], [-5.9, 3.45, C.pink]].forEach(function (p, i) {
      cupcake(root, p[0], p[1], 0.18, 0.24, i === 1 ? C.mint : C.berry, C.cream, null, { n: 10, frost: false })
      kit.cyl(root, [0.02, 0.02, 0.3], [p[0], 0.24, p[1]], C.cream, { seg: 6 })
      kit.sphere(root, 1, [p[0], 0.58, p[1]], p[2], { scale: [0.22, 0.18, 0.22], seg: 14 })
      kit.sphere(root, 1, [p[0] + 0.1, 0.66, p[1] + 0.06], i === 1 ? C.pink : C.taroLight, { scale: [0.14, 0.12, 0.14], seg: 12 })
    })
    S('plant', -5.45, 0.02, 3.4)

    // —— 地面空位 ——
    S('floor', -5.4, 0.02, -1.2)
    S('floor', -5.0, 0.02, 2.0)
    S('floor', -3.6, 0.02, 2.9, { easy: true })
    S('floor', -1.2, 0.02, 1.4)
    S('floor', 0.2, 0.03, 2.3, { easy: true })
    S('floor', 1.0, 0.02, 0.9)
    S('floor', 5.6, 0.02, 0.6, { easy: true })
    S('floor', 5.5, 0.02, -2.2, { deep: true })
    S('floor', -1.0, 0.02, -2.9, { deep: true })
    S('floor', 3.0, 0.02, 1.9)
    S('floor', -4.6, 0.02, -3.0, { deep: true })

    return spots
  },
}
