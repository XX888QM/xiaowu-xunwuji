// 城市公寓·童房（左墙靠前）：奶油黄墙 + 浅绿地毯。右后一张矮坐榻床，床头靠墙一排彩色小楼（天际线床头板），
// 上方黑框窗；左后城市街区格子柜 + 墨绿小黑板（粉笔画太阳、小房子）；中间马路地垫（灰马路、斑马线）；
// 右边雾蓝玩具箱，右前白色小圆桌 + 两把小椅；左前两只圆坐垫，墙上彩色圆点。
// 本房间转了 90°：镜头在局部左前方，左前只放贴地的东西，高一点的都放右边和后墙。
const H = require('./helpers')
const C = H.C

module.exports = {
  id: 'kids',
  name: '童房',
  style: { wall: C.wallButter, floor: C.wallSage, floorKind: 'plain', trim: C.white },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const PI = Math.PI

    // —— 右后：坐榻床 + 天际线床头板 ——
    const BX0 = 0.3
    const BX1 = 1.95
    const BCX = (BX0 + BX1) / 2
    const BZ = -1.2
    // 床头板：一排圆角小楼贴墙，每栋开几个小白窗
    const towers = [[0.32, 0.36, 0.95, C.blush], [0.68, 0.32, 1.25, C.mist], [1.0, 0.3, 0.85, C.mustardL], [1.32, 0.36, 1.12, C.forestL], [1.66, 0.34, 0.92, C.lilac]]
    towers.forEach(function (t) {
      const x = t[0] + 0.15
      kit.box(root, [t[1], t[2], 0.08], [x, 0.1, -1.55], t[3], { r: 0.06 })
      for (let y = 0.6; y < t[2] - 0.1; y += 0.2) {
        ;[-0.07, 0.07].forEach(function (dx) {
          kit.box(root, [0.07, 0.09, 0.02], [x + dx, y, -1.505], C.white, { r: 0.012, cast: false, outline: false })
        })
      }
    })
    ;[[BX0 + 0.08, BZ - 0.3], [BX1 - 0.08, BZ - 0.3], [BX0 + 0.08, BZ + 0.3], [BX1 - 0.08, BZ + 0.3]].forEach(function (p) {
      kit.cyl(root, [0.04, 0.035, 0.08], [p[0], 0, p[1]], C.walnut, { seg: 8 })
    })
    kit.box(root, [BX1 - BX0, 0.16, 0.74], [BCX, 0.08, BZ], C.oak, { r: 0.04 })
    kit.box(root, [BX1 - BX0 - 0.06, 0.14, 0.68], [BCX, 0.24, BZ], C.white, { r: 0.05 })
    kit.box(root, [1.0, 0.06, 0.72], [BCX + 0.25, 0.36, BZ], C.mist, { r: 0.03 })
    kit.box(root, [0.08, 0.065, 0.73], [BCX - 0.18, 0.36, BZ], C.mustard, { r: 0.03 })
    kit.box(root, [0.44, 0.16, 0.3], [BX0 + 0.3, 0.4, BZ - 0.12], C.blush, { r: 0.07, rot: [0, 0.2, 0] })
    S('bed', BCX - 0.1, 0.42, BZ + 0.08, { easy: true })
    S('bed', BCX + 0.4, 0.42, BZ + 0.05)

    // 床上方黑框窗 + 窗台
    H.cityWindow(root, BCX, 1.45, 0.9, 0.75, { cols: 2 })
    kit.box(root, [1.02, 0.04, 0.16], [BCX, 1.37, -1.52], C.oak, { r: 0.012 })
    S('sill', BCX - 0.25, 1.41, -1.52, { deep: true, r: 0.16 })
    S('sill', BCX + 0.22, 1.41, -1.52, { deep: true, r: 0.16 })

    // —— 左后：城市街区格子柜（3 列 2 层）+ 小黑板 ——
    const KX0 = -1.95
    const KX1 = -0.2
    const KW = KX1 - KX0
    const KCX = (KX0 + KX1) / 2
    const KZ = -1.4
    const cw = (KW - 0.04) / 3
    kit.box(root, [KW, 0.06, 0.38], [KCX, 0, KZ], C.white, { r: 0.012 })
    for (let i = 0; i < 4; i++) kit.box(root, [0.04, 0.98, 0.38], [KX0 + 0.02 + i * cw, 0, KZ], C.white, { r: 0.012 })
    kit.box(root, [KW, 0.04, 0.38], [KCX, 0.5, KZ], C.white, { r: 0.012 })
    kit.box(root, [KW + 0.04, 0.05, 0.42], [KCX, 0.98, KZ], C.oak, { r: 0.015 })
    const cb = [C.terra, C.mist, C.mustardL, C.forestL, C.blush, C.sage]
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 3; i++) {
        kit.box(root, [cw - 0.04, 0.42, 0.02], [KX0 + 0.04 + cw * (i + 0.5) - 0.02, 0.06 + j * 0.48, -1.585], cb[j * 3 + i], { r: 0.004, cast: false })
      }
    }
    const cx = function (i) { return KX0 + 0.02 + cw * (i + 0.5) }
    // 两格里放积木和书（积木是方块，不做成贴纸那种字母积木）
    kit.books(root, [cx(0) - 0.2, 0.06, KZ], 4, [C.mustard, C.forest, C.terra, C.mist], { h: 0.34, d: 0.24 })
    kit.box(root, [0.38, 0.26, 0.28], [cx(2), 0.54, KZ + 0.02], C.mustard, { r: 0.04 })
    kit.box(root, [0.14, 0.04, 0.02], [cx(2), 0.72, KZ + 0.165], C.walnut, { r: 0.015 })
    S('cubby', cx(1), 0.06, KZ + 0.08, { deep: true })
    S('cubby', cx(2), 0.06, KZ + 0.08)
    S('cubby', cx(0), 0.54, KZ + 0.08)
    S('cubby', cx(1), 0.54, KZ + 0.08, { easy: true })
    kit.cyl(root, [0.07, 0.06, 0.1], [KX0 + 0.18, 1.03, KZ], C.terra, { seg: 12 })
    kit.sphere(root, 0.09, [KX0 + 0.18, 1.19, KZ], C.leafL, { seg: 10 })
    S('shelf', KCX - 0.25, 1.03, KZ + 0.02)
    S('shelf', KCX + 0.3, 1.03, KZ + 0.02, { easy: true })
    // 小黑板 + 粉笔画
    const BB = -1.1
    kit.box(root, [1.3, 0.78, 0.04], [BB, 1.25, -1.585], C.oak, { r: 0.012 })
    kit.box(root, [1.2, 0.68, 0.02], [BB, 1.3, -1.56], C.forest, { r: 0.006, cast: false })
    kit.torus(root, 0.09, 0.012, [BB - 0.35, 1.77, -1.545], C.mustardL)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      kit.box(root, [0.02, 0.06, 0.01], [BB - 0.35 + Math.cos(a) * 0.15, 1.77 + Math.sin(a) * 0.15, -1.545], C.mustardL, { rot: [0, 0, a - PI / 2], r: 0, outline: false, cast: false })
    }
    kit.box(root, [0.3, 0.22, 0.01], [BB + 0.2, 1.42, -1.545], C.white, { r: 0, outline: false, cast: false })
    kit.box(root, [0.24, 0.18, 0.01], [BB + 0.2, 1.42, -1.548], C.forest, { r: 0, outline: false, cast: false })
    kit.box(root, [0.25, 0.02, 0.01], [BB + 0.11, 1.71, -1.545], C.white, { r: 0, outline: false, cast: false, rot: [0, 0, 0.6] })
    kit.box(root, [0.25, 0.02, 0.01], [BB + 0.29, 1.71, -1.545], C.white, { r: 0, outline: false, cast: false, rot: [0, 0, -0.6] })
    kit.box(root, [0.18, 0.02, 0.01], [BB - 0.3, 1.41, -1.545], C.blush, { r: 0, outline: false, cast: false })
    kit.box(root, [0.12, 0.02, 0.01], [BB - 0.3, 1.49, -1.545], C.mist, { r: 0, outline: false, cast: false })

    // 墙上的彩色圆点
    ;[[-1.75, 2.3, 0.09, C.terra], [-1.4, 2.5, 0.06, C.mist], [-0.6, 2.35, 0.08, C.mustard], [-0.25, 2.55, 0.05, C.forestL], [0.12, 2.15, 0.07, C.blush]].forEach(function (d) {
      kit.cyl(root, [d[2], d[2], 0.015], [d[0], d[1], -1.592], d[3], { rot: [PI / 2, 0, 0], center: true, seg: 16, cast: false })
    })

    // —— 中间：马路地垫（绿底、灰马路十字、白虚线、斑马线、几棵小圆树） ——
    const RX = -0.35
    const RZ = 0.35
    kit.plane(root, [2.3, 1.7], [RX, 0.012, RZ], C.forestL, { r: 0.08 })
    kit.plane(root, [2.3, 0.4], [RX, 0.024, RZ + 0.1], C.slate, { outline: false })
    kit.plane(root, [0.4, 1.7], [RX + 0.45, 0.024, RZ], C.slate, { outline: false })
    for (let i = 0; i < 5; i++) {
      kit.box(root, [0.18, 0.006, 0.04], [RX - 1.0 + i * 0.27, 0.036, RZ + 0.1], C.white, { r: 0, outline: false, cast: false })
    }
    for (let i = 0; i < 4; i++) {
      kit.box(root, [0.05, 0.006, 0.3], [RX + 0.27 + i * 0.12, 0.036, RZ - 0.4], C.white, { r: 0, outline: false, cast: false })
    }
    ;[[-1.2, -0.35], [-0.6, 0.85], [0.55, 0.95], [-1.3, 0.8]].forEach(function (t) {
      kit.cyl(root, [0.09, 0.09, 0.01], [t[0], 0.024, t[1]], C.leaf, { seg: 12, outline: false, cast: false })
    })

    // —— 右边雾蓝玩具箱（盖子合上，顶上能放东西） ——
    const TX = 1.62
    const TZ = -0.2
    kit.box(root, [0.5, 0.42, 0.8], [TX, 0.04, TZ], C.mist, { r: 0.05 })
    kit.box(root, [0.54, 0.06, 0.84], [TX, 0.44, TZ], C.slate, { r: 0.03 })
    kit.box(root, [0.03, 0.14, 0.4], [TX - 0.255, 0.18, TZ], C.mustardL, { r: 0.02 })
    ;[[-0.18, -0.32], [0.18, -0.32], [-0.18, 0.32], [0.18, 0.32]].forEach(function (p) {
      kit.sphere(root, 0.035, [TX + p[0], 0.035, TZ + p[1]], C.walnut, { seg: 8 })
    })
    S('chest', TX, 0.5, TZ - 0.18)
    S('chest', TX, 0.5, TZ + 0.2, { easy: true })

    // —— 右前：白色小圆桌 + 两把小椅 ——
    const DX = 1.05
    const DZ = 0.95
    ;[0, 2.09, 4.19].forEach(function (a) {
      H.rod(root, [DX + Math.cos(a) * 0.2, 0, DZ + Math.sin(a) * 0.2], [DX + Math.cos(a) * 0.12, 0.46, DZ + Math.sin(a) * 0.12], 0.022, C.oak)
    })
    kit.cyl(root, [0.34, 0.34, 0.05], [DX, 0.46, DZ], C.white, { seg: 24 })
    S('table', DX - 0.14, 0.51, DZ - 0.08, { easy: true })
    S('table', DX + 0.16, 0.51, DZ + 0.12, { stand: true })
    function chair(x, z, rot, color) {
      const g = kit.group(root, [x, 0, z], rot)
      ;[[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].forEach(function (p) {
        kit.cyl(g, [0.022, 0.02, 0.26], [p[0], 0, p[1]], C.oak, { seg: 8 })
      })
      kit.box(g, [0.32, 0.05, 0.32], [0, 0.26, 0], color, { r: 0.03 })
      kit.box(g, [0.32, 0.2, 0.05], [0, 0.31, -0.14], color, { r: 0.04 })
      S('chair', x + Math.sin(rot) * 0.02, 0.31, z + Math.cos(rot) * 0.02, { stand: true })
    }
    chair(DX - 0.6, DZ - 0.05, PI / 2, C.mustard)
    chair(DX + 0.05, DZ - 0.6, 0, C.terra)

    // —— 左前：两只圆坐垫 ——
    kit.cyl(root, [0.26, 0.26, 0.12], [-1.45, 0, 1.25], C.blush, { seg: 20, r: 0.05 })
    kit.cyl(root, [0.24, 0.24, 0.12], [-0.85, 0, 1.38], C.mustardL, { seg: 20, r: 0.05 })
    S('cushion', -1.45, 0.12, 1.25, { easy: true })
    S('cushion', -0.85, 0.12, 1.38)

    // —— 地面空位 ——
    S('floor', -1.05, 0.04, 0.1)
    S('floor', -0.3, 0.04, 0.85)
    S('floor', 0.3, 0.04, 0.0)
    S('floor', -1.6, 0.02, 0.65)
    S('floor', 0.85, 0.02, -0.55, { deep: true })
    S('floor', -0.05, 0.02, -0.9)
    S('floor', 1.65, 0.02, 1.35)

    return spots
  },
}
