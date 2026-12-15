// 浴室（森林木屋）：墙下半截薄荷绿竖木板 + 上半截原木，奶油/薄荷格子地砖。左后大木桶浴缸（铁箍、横搭木托板）+ 小踏凳 + 苔绿圆垫，
// 中后原木腿洗手台（白瓷方盆、树墩切片圆镜），右后马桶 + 墙板架，右墙三层木架，左前带盖编织脏衣篓，右前原木长凳。
const H = require('./helpers')
const F = H.F

module.exports = {
  id: 'bath',
  name: '浴室',
  style: { wall: F.chink, floor: '#FFF3DC', floor2: F.greenL, floorKind: 'tile', trim: F.trim },

  build: function (root, kit) {
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2
    const white = kit.pal.white

    // —— 墙：下半截竖木板护墙 + 压条，上半截原木（窗在浴缸上方）——
    for (let i = 0; i < 32; i++) {
      kit.box(root, [0.115, 0.93, 0.025], [-2 + 0.0625 + i * 0.125, 0.1, -1.585], F.greenL, { r: 0.008, cast: false })
    }
    kit.box(root, [4, 0.06, 0.07], [0, 1.02, -1.565], F.woodD, { r: 0.02, cast: false })
    const hole = H.win(root, kit, -1.25, 1.31, 0.7, 0.81)
    H.logWall(root, kit, { holes: [hole], y0: 1.05 })
    S('sill', -1.45, 1.25, -1.46, { deep: true })
    S('sill', -1.05, 1.25, -1.46, { deep: true })

    // —— 左后：大木桶浴缸 ——
    const TX = -1.25
    const TZ = -0.88
    // 桶身做成实心（顶面就是水面）：开口的旋转体内壁描边会把整桶水涂黑
    kit.lathe(root, [[0.001, 0], [0.56, 0], [0.6, 0.2], [0.612, 0.4], [0.6, 0.6], [0.001, 0.6]], [TX, 0, TZ], F.wood, { seg: 28, double: false })
    kit.cyl(root, [0.592, 0.592, 0.045], [TX, 0.1, TZ], F.iron, { seg: 28, cast: false })
    kit.cyl(root, [0.614, 0.614, 0.045], [TX, 0.45, TZ], F.iron, { seg: 28, cast: false })
    kit.cyl(root, [0.54, 0.54, 0.012], [TX, 0.6, TZ], F.water, { seg: 28, cast: false, outline: false })
    kit.torus(root, 0.575, 0.035, [TX, 0.61, TZ], F.woodD, { rot: [HALF, 0, 0] })
    ;[[-0.25, -0.28, 0.1], [0.12, -0.32, 0.08], [-0.05, -0.36, 0.07], [0.3, -0.18, 0.06]].forEach(function (b) {
      kit.sphere(root, b[2], [TX + b[0], 0.62, TZ + b[1]], white, { scale: [1, 0.7, 1], seg: 10, cast: false })
    })
    // 铜龙头从后面伸过来
    kit.cyl(root, [0.022, 0.022, 0.32], [TX, 0.56, -1.53], kit.pal.amber, { seg: 10 })
    kit.cyl(root, [0.02, 0.02, 0.16], [TX, 0.88, -1.46], kit.pal.amber, { rot: [HALF, 0, 0], center: true, seg: 10 })
    kit.cyl(root, [0.024, 0.02, 0.05], [TX, 0.83, -1.38], kit.pal.amber, { seg: 10 })
    // 横搭在桶沿上的木托板
    kit.box(root, [1.3, 0.04, 0.26], [TX, 0.645, -0.85], F.ring, { r: 0.012 })
    S('tub', TX - 0.2, 0.685, -0.85, { stand: true })
    S('tub', TX + 0.2, 0.685, -0.85, { stand: true, easy: true })
    // 苔绿圆垫 + 小踏凳
    kit.plane(root, [1.15, 0.8], [TX + 0.05, 0.002, 0.12], F.green, { round: true })
    ;[-0.17, 0.17].forEach(function (dx) {
      kit.box(root, [0.05, 0.27, 0.28], [TX + dx, 0.014, 0.05], F.woodD, { r: 0.012 })
    })
    kit.box(root, [0.46, 0.05, 0.32], [TX, 0.27, 0.05], F.wood, { r: 0.015 })
    S('stool', TX, 0.32, 0.05, { stand: true })

    // —— 中后：原木腿洗手台 + 白瓷方盆 + 树墩切片圆镜 ——
    const VX = 0.15
    const VZ = -1.25
    ;[[-0.55, -0.22], [0.55, -0.22], [-0.55, 0.22], [0.55, 0.22]].forEach(function (p) {
      kit.cyl(root, [0.04, 0.04, 0.78], [VX + p[0], 0, VZ + p[1]], F.bark, { seg: 10 })
    })
    kit.box(root, [1.12, 0.04, 0.46], [VX, 0.1, VZ], F.wood, { r: 0.012 })
    kit.box(root, [1.12, 0.2, 0.5], [VX, 0.58, VZ], F.wood, { r: 0.02 })
    kit.box(root, [1.0, 0.14, 0.03], [VX, 0.61, VZ + 0.255], F.greenL, { r: 0.02 })
    kit.sphere(root, 0.026, [VX, 0.68, VZ + 0.28], F.woodD, { seg: 8 })
    kit.box(root, [1.24, 0.06, 0.56], [VX, 0.78, VZ], F.woodD, { r: 0.02 })
    S('cabinet', VX, 0.14, VZ + 0.02, { deep: true })
    // 白瓷方盆（四壁 + 盆底；圆碗形的盆容易和“碗”贴纸混，不用）
    const PZ = VZ - 0.03
    kit.box(root, [0.5, 0.04, 0.38], [VX, 0.84, PZ], white, { r: 0.012 })
    kit.box(root, [0.5, 0.14, 0.04], [VX, 0.84, PZ + 0.17], white, { r: 0.015 })
    kit.box(root, [0.5, 0.14, 0.04], [VX, 0.84, PZ - 0.17], white, { r: 0.015 })
    kit.box(root, [0.04, 0.14, 0.38], [VX - 0.23, 0.84, PZ], white, { r: 0.015 })
    kit.box(root, [0.04, 0.14, 0.38], [VX + 0.23, 0.84, PZ], white, { r: 0.015 })
    kit.box(root, [0.42, 0.006, 0.3], [VX, 0.88, PZ], F.water, { r: 0.01, cast: false, outline: false })
    S('sink', VX, 0.886, PZ, { deep: true, stand: true })
    S('counter', VX - 0.44, 0.84, VZ + 0.05)
    S('counter', VX + 0.44, 0.84, VZ + 0.05, { easy: true })
    kit.cyl(root, [0.03, 0.035, 0.03], [VX, 0.84, -1.51], kit.pal.amber, { seg: 10 })
    kit.cyl(root, [0.018, 0.018, 0.22], [VX, 0.87, -1.51], kit.pal.amber, { seg: 10 })
    kit.cyl(root, [0.017, 0.017, 0.15], [VX, 1.09, -1.44], kit.pal.amber, { rot: [HALF, 0, 0], center: true, seg: 10 })
    kit.cyl(root, [0.02, 0.017, 0.04], [VX, 1.05, -1.37], kit.pal.amber, { seg: 10 })
    const mg = kit.group(root, [VX, 1.72, -1.49], 0)
    kit.cyl(mg, [0.34, 0.34, 0.05], [0, 0, 0.025], F.bark, { rot: [HALF, 0, 0], center: true, seg: 28 })
    kit.cyl(mg, [0.31, 0.31, 0.02], [0, 0, 0.055], F.ring, { rot: [HALF, 0, 0], center: true, seg: 28, cast: false })
    kit.cyl(mg, [0.24, 0.24, 0.02], [0, 0, 0.07], kit.pal.skyLight, { rot: [HALF, 0, 0], center: true, seg: 28, emissive: '#BFE6FF', emissiveIntensity: 0.45, cast: false })
    kit.box(mg, [0.05, 0.22, 0.012], [-0.07, -0.06, 0.08], white, { r: 0.005, rot: [0, 0, -0.5], cast: false })

    // —— 右后：马桶（奶油瓷、木盖）+ 上方墙板架 ——
    const WX = 1.42
    kit.box(root, [0.44, 0.38, 0.2], [WX, 0.45, -1.43], F.cream, { r: 0.05 })
    kit.box(root, [0.48, 0.05, 0.25], [WX, 0.83, -1.43], F.woodD, { r: 0.02 })
    kit.cyl(root, [0.16, 0.2, 0.36], [WX, 0, -1.08], F.cream, { seg: 20, scale: [1, 1, 1.25] })
    kit.cyl(root, [0.21, 0.21, 0.04], [WX, 0.36, -1.08], F.woodD, { seg: 20, scale: [1, 1, 1.25] })
    kit.cyl(root, [0.2, 0.2, 0.04], [WX, 0.4, -1.08], F.wood, { seg: 20, scale: [1, 1, 1.25] })
    kit.box(root, [0.1, 0.32, 0.1], [WX, 0.42, -1.3], F.cream, { r: 0.03 })
    S('toilet', WX, 0.88, -1.43, { stand: true })
    S('toilet', WX, 0.44, -1.04)
    kit.box(root, [0.72, 0.05, 0.22], [WX, 1.45, -1.39], F.wood, { r: 0.015 })
    ;[WX - 0.28, WX + 0.28].forEach(function (x) { kit.box(root, [0.04, 0.13, 0.13], [x, 1.32, -1.44], F.woodD, { r: 0.01 }) })
    S('shelf', WX - 0.19, 1.5, -1.38, { deep: true })
    S('shelf', WX + 0.19, 1.5, -1.38)

    // —— 右墙三层木架 ——
    const RX = 1.79
    const RZ = 0.05
    ;[[-0.15, -0.23], [0.15, -0.23], [-0.15, 0.23], [0.15, 0.23]].forEach(function (p) {
      kit.cyl(root, [0.025, 0.025, 1.12], [RX + p[0], 0, RZ + p[1]], F.woodD, { seg: 8 })
    })
    ;[0.1, 0.57, 1.04].forEach(function (t) {
      kit.box(root, [0.36, 0.04, 0.52], [RX, t - 0.04, RZ], F.wood, { r: 0.012 })
    })
    S('shelf', RX, 0.1, RZ, { deep: true })
    S('shelf', RX, 0.57, RZ)
    S('shelf', RX, 1.04, RZ)

    // —— 洗手台前的格子地垫 ——
    H.plaidFlat(root, kit, 0.95, 0.56, [VX, 0, -0.62], { base: F.greenL, band: F.green, cross: F.greenD, line: false, gap: 0.3, bw: 0.1 })

    // —— 左前：带盖编织脏衣篓 + 小盆栽 ——
    const HX = -1.6
    const HZ = 0.72
    kit.cyl(root, [0.22, 0.25, 0.55], [HX, 0, HZ], F.wood, { seg: 18 })
    kit.torus(root, 0.245, 0.02, [HX, 0.16, HZ], F.woodD, { rot: [HALF, 0, 0] })
    kit.torus(root, 0.235, 0.02, [HX, 0.38, HZ], F.woodD, { rot: [HALF, 0, 0] })
    kit.cyl(root, [0.26, 0.26, 0.05], [HX, 0.55, HZ], F.woodD, { seg: 18 })
    S('hamper', HX, 0.6, HZ)
    H.pinePot(root, kit, [-1.72, 0, 1.35], 0.62, F.red)

    // —— 右前原木长凳（两个树桩托一块厚木板）——
    const NX = 1.72
    ;[0.62, 1.2].forEach(function (z) { H.stump(root, kit, [NX, 0, z], 0.14, 0.38, { roots: false }) })
    kit.box(root, [0.4, 0.06, 0.9], [NX, 0.38, 0.91], F.wood, { r: 0.02 })
    S('bench', NX, 0.44, 0.7)
    S('bench', NX, 0.44, 1.12, { easy: true })

    // —— 中前一块小编织圆地毯 ——
    H.braidRug(root, kit, [0.15, 0, 0.8], 1.2, 0.7, [F.green, F.cream, F.greenL])

    // —— 地面空位 ——
    S('floor', VX - 0.2, 0.022, -0.6)
    S('floor', 0.6, 0.02, 0.35)
    S('floor', -0.45, 0.02, 1.15, { easy: true })
    S('floor', 0.85, 0.02, 1.25, { easy: true })
    S('floor', 0.62, 0.022, -0.5)
    S('floor', -0.35, 0.02, 0.45)
    S('floor', 0.15, 0.04, 0.8, { easy: true })
    S('plant', -1.25, 0.02, 1.32)

    return spots
  },
}
