// 雪山小屋·浴室（桑拿木屋风）：上半截淡莓粉墙、下半截竖条木护墙板。左后木桶泡澡桶（铁箍、横搭木托板），
// 上方雪景窗；中间奶油色洗手柜 + 拱形木框镜；右边斜靠的毛巾梯、木盖马桶、上方小木搁板；
// 右侧桑拿长条凳，左前藤编脏衣篓，前面莓粉圆浴室垫。
const { C, rod, snowWindow } = require('./helpers')

module.exports = {
  id: 'bath',
  name: '浴室',
  style: { wall: '#FFE1DE', floor: '#FFFFFF', floor2: '#FFD7DC', floorKind: 'tile', trim: '#B9773C' },

  build: function (root, kit) {
    const pal = kit.pal
    const spots = []
    const S = function (kind, x, y, z, o) { kit.spot(spots, kind, [x, y, z], o) }
    const HALF = Math.PI / 2

    // —— 木护墙板（竖条缝）+ 压顶木条 ——
    const WH = 1.2
    kit.box(root, [3.98, WH, 0.025], [0, 0, -1.5875], pal.woodLight, { r: 0.004, cast: false })
    for (let x = -1.8; x < 2; x += 0.2) {
      kit.box(root, [0.018, WH - 0.04, 0.008], [x, 0.02, -1.573], pal.wood, { r: 0, cast: false, outline: false })
    }
    kit.box(root, [3.98, 0.05, 0.06], [0, WH, -1.57], pal.woodDark, { r: 0.012, cast: false })

    // —— 木桶泡澡桶（左后） ——
    const tx = -1.28
    const tz = -0.95
    const TR = 0.6
    kit.cyl(root, [TR, TR, 0.7], [tx, 0.02, tz], pal.wood, { seg: 28 })
    for (let i = 0; i < 12; i++) {
      const a = -1.2 + i * 0.27
      kit.box(root, [0.016, 0.66, 0.016], [tx + Math.sin(a) * (TR + 0.003), 0.04, tz + Math.cos(a) * (TR + 0.003)], pal.woodDark, { r: 0, cast: false, outline: false, rot: a })
    }
    ;[0.18, 0.55].forEach(function (y) {
      kit.torus(root, TR + 0.008, 0.022, [tx, y, tz], C.iron, { rot: [HALF, 0, 0], cast: false })
    })
    kit.torus(root, TR - 0.02, 0.04, [tx, 0.72, tz], pal.woodDark, { rot: [HALF, 0, 0] })
    kit.cyl(root, [TR - 0.05, TR - 0.05, 0.02], [tx, 0.6, tz], C.water, { seg: 28, cast: false })
    // 横搭的木托板
    kit.box(root, [1.3, 0.04, 0.22], [tx, 0.76, tz + 0.15], pal.woodLight, { r: 0.012 })
    S('tub', tx - 0.25, 0.8, tz + 0.15, { easy: true, r: 0.17 })
    S('tub', tx + 0.28, 0.8, tz + 0.15, { r: 0.17 })
    S('tub', tx + 0.05, 0.62, tz - 0.25, { deep: true, r: 0.17 })
    // 桶前两级木台阶
    kit.box(root, [0.5, 0.4, 0.2], [tx, 0, tz + 0.71], pal.wood, { r: 0.02 })
    kit.box(root, [0.5, 0.2, 0.2], [tx, 0, tz + 0.91], pal.wood, { r: 0.02 })
    kit.box(root, [0.52, 0.025, 0.21], [tx, 0.4, tz + 0.71], pal.woodLight, { r: 0.01 })
    S('stool', tx + 0.05, 0.425, tz + 0.71, { stand: true, r: 0.15 })

    // —— 雪景窗（泡澡桶上方） ——
    snowWindow(root, [tx, 1.38, -1.6], 0.7, 0.68, 'back')
    S('sill', tx - 0.17, 1.32, -1.47, { deep: true, r: 0.17 })
    S('sill', tx + 0.17, 1.32, -1.47, { deep: true, r: 0.17 })

    // —— 奶油洗手柜 + 白色椭圆盆 + 拱形木框镜 ——
    const vx = 0.1
    const vz = -1.33
    ;[[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.2], [0.38, 0.2]].forEach(function (p) {
      kit.cyl(root, [0.03, 0.022, 0.1], [vx + p[0], 0, vz + p[1]], pal.woodDark, { seg: 8 })
    })
    kit.box(root, [0.9, 0.7, 0.5], [vx, 0.1, vz], C.cream, { r: 0.03 })
    ;[-0.215, 0.215].forEach(function (dx) {
      kit.box(root, [0.4, 0.55, 0.03], [vx + dx, 0.17, vz + 0.262], C.berryL, { r: 0.025 })
      kit.sphere(root, 0.024, [vx + dx * 0.3, 0.6, vz + 0.285], C.mustard, { seg: 8 })
    })
    kit.box(root, [0.96, 0.05, 0.54], [vx, 0.8, vz], pal.walnut, { r: 0.02 })
    kit.plane(root, [0.44, 0.3], [vx, 0.85, vz + 0.02], C.snow, { round: true })
    kit.plane(root, [0.32, 0.2], [vx, 0.856, vz + 0.02], C.water, { round: true, outline: false })
    kit.cyl(root, [0.03, 0.035, 0.04], [vx, 0.85, -1.53], C.mustard, { seg: 10 })
    rod(root, [vx, 0.89, -1.53], [vx, 1.02, -1.53], 0.016, C.mustard)
    rod(root, [vx, 1.02, -1.53], [vx, 1.02, -1.43], 0.016, C.mustard)
    S('sink', vx - 0.3, 0.85, vz + 0.06, { easy: true, r: 0.16 })
    S('sink', vx + 0.31, 0.85, vz + 0.06, { r: 0.16 })
    kit.box(root, [0.6, 0.6, 0.03], [vx, 1.32, -1.585], pal.walnut, { r: 0.012 })
    kit.cyl(root, [0.3, 0.3, 0.03], [vx, 1.92, -1.585], pal.walnut, { rot: [HALF, 0, 0], center: true, seg: 24 })
    kit.box(root, [0.5, 0.56, 0.012], [vx, 1.36, -1.567], C.ice, { r: 0.004, cast: false, outline: false })
    kit.cyl(root, [0.25, 0.25, 0.012], [vx, 1.92, -1.567], C.ice, { rot: [HALF, 0, 0], center: true, seg: 24, cast: false, outline: false })
    kit.box(root, [0.05, 0.36, 0.006], [vx - 0.12, 1.6, -1.558], C.snow, { center: true, rot: [0, 0, -0.5], cast: false, outline: false })

    // —— 斜靠的毛巾梯 + 两条毛巾 ——
    const lz = function (y) { return -1.3 - 0.26 * (y / 1.7) }
    ;[0.7, 0.98].forEach(function (x) { rod(root, [x, 0, -1.3], [x, 1.7, -1.56], 0.024, pal.walnut) })
    ;[0.35, 0.7, 1.05, 1.4].forEach(function (y) {
      rod(root, [0.7, y, lz(y)], [0.98, y, lz(y)], 0.016, pal.walnut, { seg: 6 })
    })
    kit.box(root, [0.22, 0.4, 0.025], [0.84, 0.66, lz(1.05) + 0.03], C.berry, { r: 0.012, rot: [0.08, 0, 0] })
    kit.box(root, [0.22, 0.05, 0.08], [0.84, 1.05, lz(1.05)], C.berry, { r: 0.02 })
    kit.box(root, [0.2, 0.28, 0.025], [0.84, 0.43, lz(0.7) + 0.03], C.cream, { r: 0.012, rot: [0.08, 0, 0] })
    kit.box(root, [0.2, 0.05, 0.08], [0.84, 0.7, lz(0.7)], C.cream, { r: 0.02 })

    // —— 木盖马桶（右后）+ 上方小木搁板 ——
    const kx = 1.52
    kit.box(root, [0.44, 0.42, 0.2], [kx, 0.42, -1.48], C.snow, { r: 0.05 })
    kit.box(root, [0.48, 0.04, 0.24], [kx, 0.84, -1.48], pal.walnut, { r: 0.015 })
    kit.cyl(root, [0.15, 0.11, 0.24], [kx, 0, -1.15], C.snow, { scale: [1, 1, 1.2], seg: 18 })
    kit.cyl(root, [0.17, 0.23, 0.17], [kx, 0.23, -1.15], C.snow, { scale: [1, 1, 1.3], seg: 20 })
    kit.cyl(root, [0.235, 0.235, 0.025], [kx, 0.4, -1.14], pal.wood, { scale: [1, 1, 1.28], seg: 20 })
    kit.cyl(root, [0.22, 0.2, 0.04], [kx, 0.425, -1.14], pal.woodLight, { scale: [1, 1, 1.28], seg: 20 })
    S('toilet', kx, 0.88, -1.48, { stand: true, deep: true, r: 0.16 })
    S('toilet', kx, 0.465, -1.08, { r: 0.18 })
    kit.box(root, [0.8, 0.04, 0.22], [1.55, 1.41, -1.49], pal.walnut, { r: 0.012 })
    ;[1.25, 1.85].forEach(function (x) { kit.box(root, [0.04, 0.12, 0.14], [x, 1.29, -1.53], pal.woodDark, { r: 0.01 }) })
    kit.plant(root, [1.86, 1.45, -1.5], 0.34, { pot: C.berry, leaf: C.pine, leaf2: C.pineL })
    S('shelf', 1.28, 1.45, -1.48, { r: 0.16 })
    S('shelf', 1.62, 1.45, -1.48, { r: 0.16 })

    // —— 右侧桑拿长条凳 ——
    ;[0.02, 0.88].forEach(function (z) { kit.box(root, [0.42, 0.4, 0.07], [1.65, 0, z], pal.wood, { r: 0.02 }) })
    ;[1.5, 1.65, 1.8].forEach(function (x) { kit.box(root, [0.13, 0.05, 1.05], [x, 0.4, 0.45], pal.woodLight, { r: 0.015 }) })
    S('bench', 1.65, 0.45, 0.2, { r: 0.18 })
    S('bench', 1.65, 0.45, 0.72, { r: 0.18 })

    // —— 藤编脏衣篓（左前） ——
    const hx = -1.62
    const hz = 0.48
    kit.cyl(root, [0.2, 0.23, 0.5], [hx, 0, hz], pal.wood, { seg: 16 })
    ;[0.16, 0.33].forEach(function (y) { kit.torus(root, 0.225, 0.018, [hx, y, hz], pal.woodDark, { rot: [HALF, 0, 0], cast: false }) })
    kit.torus(root, 0.23, 0.028, [hx, 0.5, hz], pal.woodDark, { rot: [HALF, 0, 0] })
    kit.cyl(root, [0.21, 0.21, 0.46], [hx, 0, hz], C.cream, { seg: 14, outline: false })
    S('hamper', hx, 0.46, hz, { r: 0.2 })

    // —— 莓粉圆浴室垫 + 角落盆栽 ——
    kit.plane(root, [1.3, 0.9], [-0.4, 0.004, 0.35], C.berryL, { round: true })
    kit.plane(root, [1.0, 0.66], [-0.4, 0.016, 0.35], C.snow, { round: true, outline: false })
    kit.plant(root, [1.65, 0, 1.35], 0.7, { pot: C.cream, leaf: C.pine, leaf2: C.pineL })

    // —— 地面空位（瓷砖地：放在砖块正中，平躺的贴纸别压在砖缝上） ——
    S('floor', -0.4, 0.03, 0.35, { easy: true })
    S('floor', 0.25, 0.02, -0.8)
    S('floor', 0.75, 0.02, -0.8)
    S('floor', -0.75, 0.02, 1.333, { easy: true })
    S('floor', 0.25, 0.02, 1.333, { easy: true })
    S('floor', 0.75, 0.02, 0.267)
    S('floor', -1.25, 0.02, 1.333)
    S('floor', 1.25, 0.02, 1.333)

    return spots
  },
}
