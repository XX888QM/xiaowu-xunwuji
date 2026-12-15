// 城市公寓·厨房：鼠尾草绿墙 + 错缝奶白长砖地。左后角芥末黄复古冰箱，后墙一整排墨绿橱柜（白台面、
// 地铁砖护墙、圆筒抽油烟机、浮板吊架），中间橡木竖纹吧台 + 三只赭橙高脚凳，左墙黑框开放架。
// 布局（俯视，x 向右、z 朝玩家）：冰箱 x[-1.94,-1.22] | 橱柜 x[-1.18,1.95] z[-1.6,-1.0] | 吧台 x[-0.85,0.75] z[0.05,0.65]
// 吧台后面那条过道从镜头（右前方）看过去被吧台挡住大半，只在右边留位置。
const H = require('./helpers')
const C = H.C

module.exports = {
  id: 'kitchen',
  name: '厨房',
  style: { wall: C.wallSage, floor: C.concrete, floorKind: 'plain', trim: C.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 地砖 ——
    H.brickFloor(root, -2, 2, -1.6, 1.6, 0.5, 0.25, C.paper, C.wallSage, 3)

    // —— 芥末黄复古冰箱（左后角） ——
    const FX = -1.58
    const FZ = -1.27
    ;[[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]].forEach(function (p) {
      kit.cyl(root, [0.035, 0.03, 0.06], [FX + p[0], 0, FZ + p[1]], C.metal, { seg: 8 })
    })
    kit.box(root, [0.72, 1.82, 0.62], [FX, 0.06, FZ], C.mustard, { r: 0.12 })
    kit.box(root, [0.64, 0.5, 0.04], [FX, 1.3, FZ + 0.3], C.mustardL, { r: 0.07 })
    kit.box(root, [0.64, 1.06, 0.04], [FX, 0.16, FZ + 0.3], C.mustardL, { r: 0.07 })
    kit.box(root, [0.04, 0.24, 0.05], [FX + 0.25, 1.4, FZ + 0.35], C.steel, { r: 0.018 })
    kit.box(root, [0.04, 0.4, 0.05], [FX + 0.25, 0.82, FZ + 0.35], C.steel, { r: 0.018 })
    kit.sphere(root, 0.05, [FX - 0.14, 1.62, FZ + 0.33], C.terra, { scale: [1, 1, 0.35], seg: 10 })
    kit.sphere(root, 0.04, [FX - 0.02, 1.68, FZ + 0.33], C.forest, { scale: [1, 1, 0.35], seg: 10 })
    S('fridge', FX - 0.18, 1.88, FZ, { deep: true })
    S('fridge', FX + 0.18, 1.88, FZ, { deep: true })

    // —— 后墙一排墨绿橱柜 ——
    const X0 = -1.18
    const X1 = 1.95
    const CW = X1 - X0
    const CCX = (X0 + X1) / 2
    const TT = 0.91 // 台面顶
    kit.box(root, [CW, 0.08, 0.5], [CCX, 0, -1.35], C.metal, { r: 0.01, cast: false })
    kit.box(root, [CW, 0.78, 0.58], [CCX, 0.08, -1.31], C.forest, { r: 0.02 })
    const doors = [[X0, -0.7], [-0.7, -0.2], [-0.2, 0.32], [0.32, 0.92], [0.92, 1.44], [1.44, X1]]
    doors.forEach(function (d) {
      const w = d[1] - d[0]
      const cx = (d[0] + d[1]) / 2
      kit.box(root, [w - 0.04, 0.68, 0.025], [cx, 0.13, -1.01], C.forest, { r: 0.02 })
      kit.box(root, [Math.min(0.28, w * 0.55), 0.025, 0.03], [cx, 0.74, -0.985], C.mustard, { r: 0.01 })
    })
    kit.box(root, [CW + 0.02, 0.05, 0.64], [CCX, TT - 0.05, -1.29], C.white, { r: 0.015 })
    // 地铁砖护墙（台面到浮板之间）
    kit.box(root, [CW, 0.64, 0.008], [CCX, TT, -1.597], C.wallGray, { r: 0, outline: false, cast: false })
    H.subway(root, X0 + 0.02, X1 - 0.02, TT, TT + 0.62, 0.24, 0.1, C.white, -1.59)

    // 水槽（台面里嵌一块不锈钢）+ 黑色鹅颈龙头
    const SX = -0.45
    kit.box(root, [0.5, 0.008, 0.36], [SX, TT, -1.27], C.steel, { r: 0.03, cast: false })
    kit.cyl(root, [0.03, 0.03, 0.006], [SX + 0.12, TT + 0.006, -1.3], C.metal, { seg: 10, cast: false, outline: false })
    H.rod(root, [SX, TT, -1.52], [SX, TT + 0.3, -1.52], 0.018, C.metal)
    H.rod(root, [SX, TT + 0.3, -1.52], [SX, TT + 0.3, -1.4], 0.018, C.metal)
    H.rod(root, [SX, TT + 0.3, -1.4], [SX, TT + 0.22, -1.4], 0.016, C.metal)
    kit.box(root, [0.03, 0.08, 0.03], [SX + 0.08, TT, -1.52], C.metal, { r: 0.01 })
    S('sink', SX, TT + 0.008, -1.25, { stand: true })

    // 电磁炉 + 圆筒抽油烟机
    const KX = 0.62
    kit.box(root, [0.6, 0.008, 0.46], [KX, TT, -1.28], C.metal, { r: 0.02, cast: false })
    ;[[-0.15, -0.1, 0.1], [0.15, -0.1, 0.08], [-0.13, 0.12, 0.08], [0.15, 0.12, 0.1]].forEach(function (b, i) {
      kit.cyl(root, [b[2], b[2], 0.006], [KX + b[0], TT + 0.006, -1.28 + b[1]], i === 3 ? C.ochre : C.slate, { seg: 18, cast: false, outline: false })
    })
    S('stove', KX - 0.15, TT + 0.012, -1.18)
    S('stove', KX + 0.2, TT + 0.012, -1.38)
    kit.cyl(root, [0.32, 0.12, 0.28], [KX, 1.62, -1.34], C.white, { seg: 20 })
    kit.cyl(root, [0.33, 0.33, 0.05], [KX, 1.58, -1.34], C.metal, { seg: 20 })
    kit.cyl(root, [0.11, 0.11, 0.92], [KX, 1.88, -1.34], C.white, { seg: 14 })

    // 台面空位
    S('counter', -0.98, TT, -1.2)
    S('counter', 0.05, TT, -1.18, { easy: true })
    S('counter', 1.2, TT, -1.2)

    // —— 浮板吊架（水槽上方两层橡木板） ——
    function floating(x0, x1, y) {
      kit.box(root, [x1 - x0, 0.04, 0.26], [(x0 + x1) / 2, y, -1.47], C.oak, { r: 0.012 })
      ;[x0 + 0.1, x1 - 0.1].forEach(function (x) { kit.box(root, [0.03, 0.1, 0.2], [x, y - 0.1, -1.5], C.metal, { r: 0.008 }) })
    }
    floating(-1.14, 0.22, 1.6)
    floating(-1.14, -0.34, 2.14)
    // 架上的罐子、小绿植、一摞菜谱
    ;[[-1.02, 0.16, C.paper, C.terra], [-0.88, 0.12, C.paper, C.forest]].forEach(function (j) {
      kit.cyl(root, [0.055, 0.055, j[1]], [j[0], 1.64, -1.47], j[2], { seg: 12 })
      kit.cyl(root, [0.058, 0.058, 0.03], [j[0], 1.64 + j[1], -1.47], j[3], { seg: 12 })
    })
    kit.cyl(root, [0.07, 0.06, 0.1], [0.1, 1.64, -1.47], C.terra, { seg: 12 })
    kit.sphere(root, 0.08, [0.1, 1.8, -1.47], C.leaf, { seg: 10 })
    kit.books(root, [-0.55, 2.18, -1.47], 3, [C.mustard, C.forestL, C.terra], { h: 0.24, d: 0.18 })
    S('shelf', -0.62, 1.64, -1.46)
    S('shelf', -0.22, 1.64, -1.46)
    S('shelf', -0.9, 2.18, -1.46, { deep: true })

    // —— 右上方小吊柜（一扇门） ——
    kit.box(root, [0.62, 0.66, 0.34], [1.55, 1.66, -1.43], C.forest, { r: 0.02 })
    kit.box(root, [0.56, 0.6, 0.025], [1.55, 1.69, -1.25], C.forest, { r: 0.02 })
    kit.box(root, [0.025, 0.2, 0.03], [1.32, 1.72, -1.23], C.mustard, { r: 0.01 })
    S('cabinet', 1.55, 2.32, -1.43, { deep: true })

    // —— 吧台：橡木竖纹柜身 + 白色厚台面（前面挑出来放腿） ——
    const BX = -0.05
    const BZ = 0.35
    const BW = 1.6
    kit.box(root, [BW, 0.86, 0.52], [BX, 0, BZ - 0.04], C.oak, { r: 0.03 })
    for (let i = 0; i < 18; i++) {
      kit.cyl(root, [0.035, 0.035, 0.8], [BX - BW / 2 + 0.07 + i * ((BW - 0.14) / 17), 0.03, BZ + 0.225], C.wood, { seg: 8 })
    }
    for (let i = 0; i < 5; i++) {
      kit.cyl(root, [0.035, 0.035, 0.8], [BX + BW / 2 + 0.005, 0.03, BZ - 0.24 + i * 0.1], C.wood, { seg: 8 })
    }
    kit.box(root, [BW + 0.12, 0.07, 0.76], [BX, 0.86, BZ + 0.04], C.white, { r: 0.025 })
    kit.cyl(root, [0.07, 0.06, 0.1], [BX - 0.72, 0.93, BZ - 0.18], C.white, { seg: 12 })
    kit.sphere(root, 0.075, [BX - 0.72, 1.07, BZ - 0.18], C.leafL, { seg: 10 })
    S('counter', BX - 0.42, 0.93, BZ - 0.02, { easy: true })
    S('counter', BX + 0.05, 0.93, BZ + 0.12, { easy: true })
    S('counter', BX + 0.52, 0.93, BZ - 0.04)

    // —— 三只高脚凳（赭橙圆座、细黑腿、脚踏圈） ——
    ;[-0.58, -0.04, 0.5].forEach(function (x, i) {
      const z = 1.0
      ;[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
        H.leg(root, x + p[0] * 0.1, z + p[1] * 0.1, 0.62, { splay: [p[0] * 0.05, p[1] * 0.05], r: 0.014 })
      })
      kit.torus(root, 0.14, 0.012, [x, 0.24, z], C.metal, { rot: [PI / 2, 0, 0] })
      kit.cyl(root, [0.19, 0.19, 0.08], [x, 0.6, z], C.ochre, { seg: 18, r: 0.03 })
      S('stool', x, 0.68, z, { easy: i === 2 })
    })

    // —— 左墙黑框开放架 ——
    const PX = -1.78
    const PZ = -0.05
    ;[[-0.15, -0.48], [0.15, -0.48], [-0.15, 0.48], [0.15, 0.48]].forEach(function (p) {
      kit.box(root, [0.03, 1.74, 0.03], [PX + p[0], 0, PZ + p[1]], C.metal, { r: 0.008 })
    })
    ;[0.08, 1.12, 1.64].forEach(function (y) {
      kit.box(root, [0.34, 0.03, 1.0], [PX, y, PZ], C.oak, { r: 0.01 })
    })
    // 二层放小罐的半边用窄板，避免下层的物品被板沿遮住。
    kit.box(root, [0.34, 0.03, 0.52], [PX, 0.6, PZ - 0.24], C.oak, { r: 0.01 })
    kit.box(root, [0.26, 0.03, 0.48], [PX - 0.04, 0.6, PZ + 0.26], C.oak, { r: 0.01 })
    // 架上：编织收纳盒、罐子、书、垂吊绿植
    kit.box(root, [0.28, 0.2, 0.32], [PX, 0.11, PZ - 0.26], C.wood, { r: 0.04 })
    ;[[-0.32, C.terra], [-0.18, C.sage]].forEach(function (j) {
      kit.cyl(root, [0.06, 0.06, 0.18], [PX, 0.63, PZ + j[0] + 0.62], C.paper, { seg: 12 })
      kit.cyl(root, [0.063, 0.063, 0.03], [PX, 0.81, PZ + j[0] + 0.62], j[1], { seg: 12 })
    })
    kit.books(root, [PX - 0.1, 1.15, PZ - 0.35], 3, [C.forestL, C.mustard, C.terra], { h: 0.26, d: 0.22 })
    kit.cyl(root, [0.08, 0.07, 0.12], [PX, 1.67, PZ + 0.3], C.white, { seg: 12 })
    kit.sphere(root, 0.1, [PX, 1.85, PZ + 0.3], C.leaf, { seg: 10 })
    kit.sphere(root, 0.07, [PX + 0.04, 1.62, PZ + 0.42], C.leafL, { scale: [0.8, 1.6, 0.8], seg: 8 })
    S('shelf', PX + 0.02, 0.11, PZ + 0.22, { deep: true })
    S('shelf', PX + 0.02, 0.63, PZ - 0.2)
    S('shelf', PX + 0.02, 1.15, PZ + 0.22)
    S('shelf', PX + 0.02, 1.67, PZ - 0.2, { deep: true })
    // 架子上方墙上一幅几何画
    H.geoArt(root, [-1.985, 1.0, 1.0], 0.56, 0.7, 0, { rotY: PI / 2 })

    // —— 垃圾桶（橱柜右端前面） ——
    kit.cyl(root, [0.16, 0.17, 0.46], [1.68, 0, -0.62], C.white, { seg: 16 })
    kit.cyl(root, [0.17, 0.17, 0.05], [1.68, 0.46, -0.62], C.forest, { seg: 16 })
    kit.box(root, [0.1, 0.03, 0.07], [1.68, 0.01, -0.43], C.metal, { r: 0.01 })
    S('bin', 1.68, 0.51, -0.62)

    // —— 左前角虎皮兰 ——
    H.snakePlant(root, [-1.68, 0, 1.22], 0.95, C.terra)

    // —— 地面空位 ——
    S('floor', 1.2, 0.02, -0.6)
    S('floor', 1.45, 0.02, 0.4, { easy: true })
    S('floor', 1.1, 0.02, 1.3)
    S('floor', 0.98, 0.02, 0.82)
    S('floor', -1.38, 0.02, 0.75)

    return spots
  },
}
