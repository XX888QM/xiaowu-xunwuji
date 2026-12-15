// 童房（甜品屋）：汽水蓝墙 + 草莓/柠檬圆点（像撒了糖粒），柠檬墙裙顶上草莓酱滴；薄荷地毯地面。
// 右后“拐杖糖”小床（四角红白条纹柱带弯钩）+ 床上方小窗；左后马卡龙色格子柜，墙上糖果彩虹；
// 后墙中间画架；左前饼干小桌 + 两把棒棒糖靠背小椅；右前纸杯蛋糕围栏游戏区；前面威化饼玩具箱、彩虹条纹地毯。
// 布局（俯视）：后墙 格子柜 x[-1.95,-0.65] | 画架 x-0.25 | 床 x[0.15,1.95] z[-1.58,-0.78]
//   镜头在本房间左前方：高东西只放后排，左前、中间都矮。
const { C, PI, put, arc, swirl, dripRow, cookieTable, backWall } = require('./candy')

module.exports = {
  id: 'kids',
  name: '童房',
  style: { wall: '#AEDCFF', floor: '#C4F0DA', floorKind: 'plain', trim: C.cream },

  build: function (root, kit) {
    const THREE = kit.THREE
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }

    backWall(root, { wains: C.lemon, h: 0.75, drip: C.berry, dot: C.berry, dot2: C.lemon })

    // 拐杖糖柱：红白相间 + 顶上弯钩（钩朝 hookRot 方向）
    function cane(x, z, h, hookRot) {
      const n = Math.round(h / 0.12)
      for (let i = 0; i < n; i++) {
        kit.cyl(root, [0.035, 0.035, h / n], [x, (i * h) / n, z], i % 2 ? C.red : C.cream, { seg: 10 })
      }
      const g = kit.group(root, [x, h, z], hookRot)
      arc(g, 0.08, 0.035, PI, [-0.08, 0, 0], C.red, { seg: 10 })
      kit.cyl(g, [0.035, 0.035, 0.08], [-0.16, -0.08, 0], C.red, { seg: 10 })
    }

    // —— 右后：拐杖糖小床 ——
    const BX = 1.05
    const BZ = -1.18
    kit.box(root, [1.8, 0.3, 0.8], [BX, 0.04, BZ], C.cream, { r: 0.04 })
    for (let i = 0; i < 9; i++) kit.box(root, [0.08, 0.28, 0.81], [BX - 0.8 + i * 0.2, 0.05, BZ], C.berry, { r: 0.01, outline: false, cast: false })
    kit.box(root, [1.74, 0.12, 0.76], [BX, 0.34, BZ], C.mintLight, { r: 0.05 })
    kit.box(root, [1.3, 0.08, 0.82], [BX - 0.2, 0.44, BZ], C.lemon, { r: 0.04 })
    ;[[-0.6, 0.15], [-0.25, -0.2], [0.1, 0.2], [0.3, -0.1], [-0.75, -0.25]].forEach(function (d) {
      kit.cyl(root, [0.045, 0.045, 0.008], [BX + d[0], 0.52, BZ + d[1]], C.berry, { seg: 12, outline: false, cast: false })
    })
    kit.box(root, [0.32, 0.14, 0.6], [BX + 0.7, 0.46, BZ], C.cream, { r: 0.07, rot: [0, 0, 0.2] })
    cane(BX - 0.86, -1.54, 1.0, 0)
    cane(BX - 0.86, -0.82, 0.7, 0)
    cane(BX + 0.86, -1.54, 1.15, PI)
    cane(BX + 0.86, -0.82, 0.85, PI)
    S('bed', BX - 0.65, 0.52, BZ + 0.04, { easy: true })
    S('bed', BX - 0.25, 0.52, BZ + 0.06)
    S('bed', BX + 0.15, 0.52, BZ + 0.04)

    // —— 床上方小窗 + 草莓帘头 ——
    kit.windowPane(root, [BX, 1.42, -1.6], 0.78, 0.58, 'back', { frame: C.cream })
    kit.box(root, [0.98, 0.09, 0.08], [BX, 2.1, -1.53], C.berry, { r: 0.04 })
    dripRow(root, BX - 0.46, BX + 0.46, 2.11, -1.49, C.berry, { size: 0.035, step: 0.14 })
    S('sill', BX - 0.2, 1.36, -1.47, { deep: true, r: 0.17 })
    S('sill', BX + 0.2, 1.36, -1.47, { r: 0.17 })

    // —— 左后：马卡龙色格子柜（3 列 × 2 行）+ 墙上糖果彩虹 ——
    const CX = -1.3
    const CZ = -1.38
    const cols = [-1.61, -0.99]
    kit.box(root, [1.3, 1.04, 0.03], [CX, 0, -1.585], C.cream, { r: 0.004 })
    const backs = [C.pink, C.mintLight, C.lemon, C.taroLight]
    cols.forEach(function (x, i) {
      kit.box(root, [0.56, 0.44, 0.02], [x, 0.05, -1.56], backs[i], { r: 0.01, outline: false, cast: false })
      kit.box(root, [0.56, 0.44, 0.02], [x, 0.55, -1.56], backs[i + 2], { r: 0.01, outline: false, cast: false })
    })
    ;[-1.925, -1.3, -0.675].forEach(function (x, i) {
      kit.box(root, [i === 1 ? 0.04 : 0.05, 1.04, 0.42], [x, 0, CZ], C.cream, { r: 0.015 })
    })
    ;[[0, 0.05], [0.5, 0.05], [0.99, 0.06]].forEach(function (b, i) {
      kit.box(root, [1.3, b[1], 0.42], [CX, b[0], CZ], i === 2 ? C.berry : C.cream, { r: 0.015 })
    })
    dripRow(root, CX - 0.64, CX + 0.64, 1.0, CZ + 0.215, C.berry, { size: 0.035, step: 0.13 })
    // 镜头在左前方：格子左边的隔板会挡一点，位置往格子右前方挪
    S('cubby', -1.52, 0.05, CZ + 0.1, { deep: true })
    S('cubby', -0.9, 0.05, CZ + 0.1, { deep: true })
    S('cubby', -1.52, 0.55, CZ + 0.1)
    S('cubby', -0.9, 0.55, CZ + 0.1, { easy: true })
    S('shelf', -1.6, 1.05, CZ)
    S('shelf', -1.0, 1.05, CZ)
    ;[[0.42, C.berry], [0.34, C.lemon], [0.26, C.mint]].forEach(function (a) {
      arc(root, a[0], 0.04, PI, [CX, 1.5, -1.565], a[1], { seg: 20 })
    })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(root, 1, [CX + s * 0.36, 1.53, -1.55], C.cream, { scale: [0.12, 0.08, 0.04], seg: 12 })
      kit.sphere(root, 1, [CX + s * 0.46, 1.5, -1.55], C.cream, { scale: [0.09, 0.06, 0.04], seg: 12 })
    })

    // —— 后墙中间：画架（棒棒糖色支架 + 画了彩虹的画板） ——
    const eg = kit.group(root, [-0.25, 0, -1.12], -0.4)
    ;[-0.3, 0.3].forEach(function (x) {
      kit.cyl(eg, [0.03, 0.03, 1.2], [x, 0, 0], C.taro, { seg: 8 })
      kit.sphere(eg, 0.045, [x, 1.22, 0], C.berry, { seg: 10 })
    })
    kit.cyl(eg, [0.025, 0.025, 1.15], [0, 0, -0.2], C.taro, { rot: [0.25, 0, 0], seg: 8 })
    kit.box(eg, [0.56, 0.5, 0.03], [0, 0.64, 0.02], C.cream, { r: 0.012 })
    ;[[0.16, C.berry], [0.12, C.lemon], [0.08, C.mint]].forEach(function (a) {
      arc(eg, a[0], 0.018, PI, [0, 0.8, 0.045], a[1], { seg: 12, cast: false })
    })
    kit.box(eg, [0.68, 0.04, 0.14], [0, 0.56, 0.07], C.biscuit, { r: 0.012 })
    S('easel', -0.25 + Math.sin(-0.4) * 0.09, 0.6, -1.12 + Math.cos(-0.4) * 0.09, { stand: true, r: 0.17 })

    // —— 彩虹条纹地毯 ——
    kit.plane(root, [1.7, 1.15], [0.05, 0.012, 0.05], C.cream, { r: 0.05 })
    ;[C.berry, C.peach, C.lemon, C.mint, C.blue].forEach(function (c, i) {
      kit.box(root, [1.64, 0.012, 0.2], [0.05, 0.016, -0.42 + i * 0.235], c, { r: 0.004, outline: false, cast: false })
    })

    // —— 左前：饼干小桌 + 两把棒棒糖靠背小椅 ——
    const TX = -1.2
    const TZ = 0.6
    const tt = cookieTable(root, TX, TZ, 0.42, 0.52, C.mint, { legs: 3, dots: C.cream })
    S('desk', TX - 0.15, tt, TZ - 0.1, { easy: true })
    S('desk', TX + 0.17, tt, TZ + 0.13)
    ;[[-0.62, 0.15, -0.91], [-1.62, 0.02, 0.64]].forEach(function (c, i) {
      const g = kit.group(root, [c[0], 0, c[1]], c[2])
      kit.cyl(g, [0.14, 0.15, 0.03], [0, 0, 0], C.choco, { seg: 14 })
      kit.cyl(g, [0.03, 0.03, 0.3], [0, 0.03, 0], C.cream, { seg: 8 })
      kit.cyl(g, [0.17, 0.17, 0.07], [0, 0.31, 0], i ? C.mint : C.berry, { seg: 18 })
      kit.cyl(g, [0.016, 0.016, 0.34], [0, 0.36, -0.15], C.cream, { seg: 6 })
      swirl(g, 0.15, [0, 0.74, -0.15], i ? C.mint : C.berry, C.cream, { seg: 18 })
      S('chair', c[0], 0.38, c[1], { stand: true, r: 0.17 })
    })

    // —— 右前：纸杯蛋糕围栏游戏区（矮，开口朝左前方镜头） ——
    const PX = 1.2
    const PZ = 0.62
    const PR = 0.56
    // 开口对着镜头（本房间里镜头方向 ≈ (-0.73, 0.68)，即绕 y 轴角度 -0.82，角度从 +z 往 +x 量）
    const open = 1.3
    const arcLen = 2 * PI - open
    const phi0 = -0.82 + open / 2
    const wall = new THREE.LatheGeometry([[PR, 0], [PR + 0.04, 0.42], [PR - 0.03, 0.42], [PR - 0.06, 0.02]].map(function (p) { return new THREE.Vector2(p[0], p[1]) }), 28, phi0, arcLen)
    put(root, wall, [PX, 0, PZ], C.lemon, { double: true })
    const ns = 14
    for (let i = 0; i <= ns; i++) {
      const a = phi0 + (arcLen * i) / ns
      const g = kit.group(root, [PX + Math.sin(a) * (PR + 0.025), 0, PZ + Math.cos(a) * (PR + 0.025)], a)
      kit.box(g, [0.035, 0.4, 0.02], [0, 0.01, 0], C.berry, { r: 0.008, outline: false, cast: false })
    }
    // 躺平的圆环（rot x 90°）上角度 t 对应 phi = π/2 - t - γ，γ 让它和墙对齐
    const rim = new THREE.TorusGeometry(PR + 0.005, 0.05, 8, 26, arcLen)
    put(root, rim, [PX, 0.43, PZ], C.cream, { rot: [PI / 2, 0, PI / 2 - arcLen - phi0] })
    kit.cyl(root, [PR - 0.07, PR - 0.07, 0.1], [PX, 0, PZ], C.pink, { seg: 26 })
    S('tent', PX - 0.12, 0.1, PZ + 0.0, { deep: true })
    S('tent', PX + 0.2, 0.1, PZ - 0.22)

    // —— 前面：威化饼玩具箱 ——
    const XX = -0.1
    const XZ = 1.2
    kit.box(root, [0.72, 0.38, 0.42], [XX, 0, XZ], C.biscuit, { r: 0.04 })
    for (let i = 0; i < 5; i++) kit.box(root, [0.02, 0.32, 0.01], [XX - 0.28 + i * 0.14, 0.03, XZ + 0.212], C.biscuitDeep, { r: 0, outline: false, cast: false })
    for (let j = 0; j < 3; j++) kit.box(root, [0.68, 0.02, 0.01], [XX, 0.08 + j * 0.11, XZ + 0.212], C.biscuitDeep, { r: 0, outline: false, cast: false })
    kit.box(root, [0.76, 0.06, 0.46], [XX, 0.38, XZ], C.cream, { r: 0.03 })
    dripRow(root, XX - 0.36, XX + 0.36, 0.39, XZ + 0.235, C.cream, { size: 0.03, step: 0.12 })
    S('chest', XX + 0.15, 0.44, XZ)

    // —— 地面空位 ——
    S('floor', -0.35, 0.03, -0.35)
    S('floor', 0.4, 0.03, 0.2, { easy: true })
    S('floor', 0.45, 0.02, -0.55)
    S('floor', -1.7, 0.02, -0.72, { deep: true })
    S('floor', -0.75, 0.02, 1.3)
    S('floor', 0.75, 0.02, 1.35)
    S('floor', 1.78, 0.02, -0.45)
    S('floor', -0.1, 0.03, 0.5)

    return spots
  },
}
