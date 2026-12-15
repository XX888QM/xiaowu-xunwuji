// 森林木屋：原木横条墙、深浅木色、红绿格子布、石头壁炉、编织地毯、松果树叶、暖黄灯光。
// 屋外：深绿草地、墙后和左边一大片松树和圆冠树、长青苔的大石头、小溪 + 踏脚石 + 小木桥、木柴堆、树桩、篝火。
// 共用积木在 helpers.js；规则见 houses/index.js、kit.js 顶部。
const kit = require('../../../kit')
const { mulberry32 } = require('../../../../game/rng')
const { tree } = require('../../../scenery')
const { F } = require('./helpers')

const GRASS = '#56B865'
const GRASS_D = '#4AAA5A'
const GRASS_L = '#64C470'
const MOSS = '#7CC95E'
const FIR = '#237A4B'
const SAND = '#EADFBF'

module.exports = {
  id: 'forest',
  name: '森林木屋',
  // 每个物品位置提前量好的表（node tools/build-spots.mjs）
  spotData: require('./spots'),
  rooms: {
    kitchen: require('./kitchen'),
    living: require('./living'),
    study: require('./study'),
    bath: require('./bath'),
    bedroom: require('./bedroom'),
    kids: require('./kids'),
    hall: require('./hall'),
  },
  shell: { eave: F.greenD, base: F.stone, edge: F.trim },
  sky: ['#7DD3C6', '#DDF4EA', '#FFF1CF'],

  // 墙后（z < -9）和左边（x < -12）是密林；房子前面和右边（镜头那侧）只放矮东西：小溪、踏脚石、木桥、木柴堆、树桩、篝火、蕨草。
  scenery: function (root, H) {
    const gy = -0.22
    const rng = mulberry32(73310)
    const flat = { cast: false, recv: false, outline: false }

    // —— 地面：深绿草地（够大，拉到最远也看不到边） ——
    kit.box(root, [84, 0.7, 76], [4, gy - 1.17, 4], '#8A5A3A', { r: 0.25, cast: false })
    kit.box(root, [84.4, 0.3, 76.4], [4, gy - 0.3, 4], GRASS, { r: 0.2, cast: false })
    for (let i = 0; i < 30; i++) {
      const back = i % 2 === 0
      const x = back ? -30 + rng() * 46 : 6 + rng() * 16
      const z = back ? -30 + rng() * 22 : 8 + rng() * 14
      const r = 1.2 + rng() * 2.4
      kit.cyl(root, [1, 1, 0.02], [x, gy, z], i % 3 ? GRASS_D : GRASS_L, Object.assign({ scale: [r, 1, r * (0.6 + rng() * 0.4)], seg: 18 }, flat))
    }

    // —— 远处长满树的山包 ——
    ;[[-34, -32, 13, F.greenD], [-12, -38, 16, F.green], [10, -36, 13, F.greenD], [30, -34, 12, F.green], [-40, -12, 11, F.green], [-42, 10, 10, F.greenD]].forEach(function (h) {
      kit.sphere(root, 1, [h[0], gy - 0.6, h[1]], h[3], { scale: [h[2], h[2] * 0.42, h[2] * 0.8], cast: false, seg: 20 })
    })

    // 三层尖塔松树（深绿）
    function fir(x, z, s, tone) {
      kit.cyl(root, [0.14 * s, 0.18 * s, 0.8 * s], [x, gy, z], F.bark, { cast: false, seg: 8 })
      kit.cyl(root, [1.05 * s, 0.0001, 1.5 * s], [x, gy + 0.5 * s, z], tone, { cast: false, seg: 10 })
      kit.cyl(root, [0.82 * s, 0.0001, 1.3 * s], [x, gy + 1.25 * s, z], tone === FIR ? F.greenD : FIR, { cast: false, seg: 10 })
      kit.cyl(root, [0.58 * s, 0.0001, 1.1 * s], [x, gy + 1.95 * s, z], tone, { cast: false, seg: 10 })
    }
    function grove(x, z, s, i) {
      if (i % 5 === 2) tree(root, x, z, s * 0.95, i % 2 ? '#4DB36B' : F.green)
      else fir(x, z, s, i % 3 === 0 ? F.greenD : FIR)
    }

    // —— 墙后的密林：一排排往后，越远越大，前排离墙 4.5 米以上（单间视角只从墙后探出树尖） ——
    let n = 0
    ;[-9.8, -12.6, -15.6, -19, -23, -27.5].forEach(function (z, row) {
      for (let x = -30 + (row % 2) * 1.6; x <= 24; x += 2.9 + rng() * 0.8) {
        grove(x + (rng() - 0.5) * 1.0, z + (rng() - 0.5) * 1.4, 0.95 + row * 0.12 + rng() * 0.35, n++)
      }
    })
    // —— 左边的林子（x < -12.5） ——
    ;[-12.8, -15.6, -18.8, -22.5, -27].forEach(function (x, col) {
      for (let z = -7 + (col % 2) * 1.5; z <= 24; z += 3.0 + rng() * 0.8) {
        grove(x + (rng() - 0.5) * 1.2, z + (rng() - 0.5) * 1.0, 0.95 + col * 0.12 + rng() * 0.3, n++)
      }
    })

    // —— 长青苔的石头：墙后和左边大块，前面右边小块（< 1 米） ——
    function mossRock(x, z, s, tone) {
      kit.sphere(root, 1, [x, gy + 0.1 * s, z], tone || F.stoneD, { scale: [0.9 * s, 0.6 * s, 0.75 * s], cast: false, seg: 12 })
      kit.sphere(root, 1, [x - 0.08 * s, gy + 0.5 * s, z - 0.05 * s], MOSS, { scale: [0.72 * s, 0.25 * s, 0.6 * s], cast: false, seg: 12 })
    }
    ;[[-10.5, -8.2, 1.8], [6.5, -8.4, 1.5], [-13.5, 6, 1.6], [-11.2, 13.5, 1.3], [12, -8, 1.4]].forEach(function (r, i) { mossRock(r[0], r[1], r[2], i % 2 ? F.stone : F.stoneD) })
    ;[[10.2, 5.4, 0.8], [15.8, 6.2, 0.6], [-5.2, 10.8, 0.7], [8.6, 16.5, 0.75], [17.5, 12.5, 0.9], [1.2, 18, 0.6]].forEach(function (r, i) { mossRock(r[0], r[1], r[2], i % 2 ? F.stone : F.stoneD) })

    // —— 小溪：从右后方的林子流出来，绕过房子右边和前面，流进左边林子。三层圆片：墨边、沙岸、水 ——
    const path = [[24, -24], [17.5, -13], [13.6, -5], [13.2, 2.5], [11.6, 8.6], [6, 12.4], [-2, 14.4], [-10, 16.4], [-19, 20.5], [-30, 25]]
    const samples = []
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i]
      const b = path[i + 1]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const m = Math.ceil(len / 0.75)
      for (let j = 0; j < m; j++) {
        const t = j / m
        samples.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.78 + 0.18 * Math.sin(samples.length * 0.7)])
      }
    }
    samples.forEach(function (p) {
      kit.cyl(root, [1, 1, 0.03], [p[0], gy, p[1]], kit.pal.ink, Object.assign({ scale: [p[2] + 0.3, 1, p[2] + 0.3], seg: 16 }, flat))
      kit.cyl(root, [1, 1, 0.045], [p[0], gy, p[1]], SAND, Object.assign({ scale: [p[2] + 0.27, 1, p[2] + 0.27], seg: 16 }, flat))
      kit.cyl(root, [1, 1, 0.06], [p[0], gy, p[1]], F.water, Object.assign({ scale: [p[2], 1, p[2]], seg: 16 }, flat))
    })
    // 水里几片小卵石
    ;[[12.9, -1.5], [13.8, 4.6], [3.5, 13.2], [-6.5, 15.8]].forEach(function (p, i) {
      kit.sphere(root, 1, [p[0], gy + 0.07, p[1]], F.stoneL, { scale: [0.2 + i * 0.03, 0.06, 0.16], cast: false, seg: 8 })
    })

    // —— 门前石板小路 → 踏脚石过小溪 ——
    for (let i = 0; i < 9; i++) {
      const u = i / 8
      const x = 3.2 + u * 2.6 + Math.sin(u * Math.PI) * 0.8
      const z = H.z1 + 0.9 + u * 9.4
      const r = 0.36 + (i % 2) * 0.06
      const inStream = z > 11.2 && z < 13.6
      kit.cyl(root, [1, 1, inStream ? 0.12 : 0.06], [x, gy, z], inStream ? F.stoneD : F.stone, { scale: [r * 1.25, 1, r], rot: rng() * 3, cast: false, seg: 12 })
    }

    // —— 右边的小木桥（跨过小溪，矮） ——
    const bridge = kit.group(root, [13.3, gy, 0.5], 0.04)
    for (let i = 0; i < 9; i++) {
      const x = -1.2 + i * 0.3
      const lift = 0.32 * Math.sin((i / 8) * Math.PI)
      kit.box(bridge, [0.27, 0.07, 1.1], [x, 0.1 + lift, 0], i % 2 ? F.wood : F.woodD, { r: 0.02, cast: false })
    }
    ;[-0.5, 0.5].forEach(function (z) {
      kit.box(bridge, [2.6, 0.1, 0.12], [0, 0.0, z], F.bark, { r: 0.03, cast: false })
      ;[-1.2, 0, 1.2].forEach(function (x) {
        const lift = 0.32 * Math.sin(((x + 1.2) / 2.4) * Math.PI)
        kit.cyl(bridge, [0.05, 0.05, 0.5], [x, 0.1 + lift, z], F.bark, { cast: false, seg: 8 })
      })
      kit.cyl(bridge, [0.04, 0.04, 2.5], [0, 0.6 + 0.28, z], F.woodD, { rot: [0, 0, Math.PI / 2], center: true, cast: false, seg: 8, scale: [1, 1, 1] })
    })

    // —— 木柴堆（房子右边，原木一头朝镜头）+ 劈柴树桩 ——
    const pile = kit.group(root, [10.4, gy, -2.6], 0.12)
    ;[[5, 0], [4, 1], [3, 2]].forEach(function (row) {
      for (let i = 0; i < row[0]; i++) {
        const z = (i - (row[0] - 1) / 2) * 0.29
        const y = 0.14 + row[1] * 0.25
        kit.cyl(pile, [0.14, 0.14, 1.5], [0, y, z], i % 2 ? F.woodD : F.bark, { rot: [0, 0, Math.PI / 2], center: true, cast: false, seg: 10 })
        ;[-0.755, 0.755].forEach(function (x) {
          kit.cyl(pile, [0.11, 0.11, 0.012], [x, y, z], F.ring, { rot: [0, 0, Math.PI / 2], center: true, cast: false, seg: 10, outline: false })
        })
      }
    })
    function stumpOut(x, z, r, h) {
      kit.cyl(root, [r * 1.12, r, h], [x, gy, z], F.bark, { cast: false, seg: 14 })
      kit.cyl(root, [r * 0.88, r * 0.88, 0.02], [x, gy + h, z], F.ring, { cast: false, seg: 14 })
      kit.cyl(root, [r * 0.45, r * 0.45, 0.024], [x, gy + h, z], F.wood, Object.assign({ seg: 12 }, flat))
    }
    stumpOut(10.6, 0.6, 0.36, 0.45)
    ;[[9.4, 9.2, 0.3, 0.32], [15.4, 9.6, 0.34, 0.4], [-6.2, 8.6, 0.32, 0.36], [17.2, -3.2, 0.3, 0.35], [-9.5, 10.8, 0.26, 0.3], [4.2, 16.8, 0.3, 0.3]].forEach(function (s) {
      stumpOut(s[0], s[1], s[2], s[3])
    })

    // —— 前右方的篝火圈：石头围一圈，交叉的柴，暖色小火苗；旁边两根横木当凳子 ——
    const fx = 11.2
    const fz = 14.2
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      kit.sphere(root, 1, [fx + Math.cos(a) * 0.62, gy + 0.06, fz + Math.sin(a) * 0.62], i % 2 ? F.stone : F.stoneD, { scale: [0.17, 0.12, 0.15], cast: false, seg: 8 })
    }
    ;[0.4, 2.0, 3.5].forEach(function (a) {
      kit.cyl(root, [0.06, 0.06, 0.8], [fx, gy + 0.1, fz], F.bark, { rot: [0, a, 1.25], center: true, cast: false, seg: 8 })
    })
    kit.cyl(root, [0.24, 0.0001, 0.55], [fx, gy + 0.08, fz], '#FF8A3D', { emissive: '#FF6A1A', emissiveIntensity: 0.85, cast: false, seg: 10 })
    kit.cyl(root, [0.13, 0.0001, 0.38], [fx + 0.02, gy + 0.1, fz + 0.04], F.glow, { emissive: '#FFC53A', emissiveIntensity: 0.9, cast: false, seg: 10 })
    ;[[-1.5, 0.3, 0.3], [0.6, 1.5, 1.6]].forEach(function (b) {
      kit.cyl(root, [0.2, 0.2, 1.4], [fx + b[0], gy + 0.18, fz + b[1]], F.bark, { rot: [0, b[2], Math.PI / 2], center: true, cast: false, seg: 10 })
    })

    // —— 蕨草丛（矮，前面右面点缀） ——
    function fern(x, z, s) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + s
        const m = kit.sphere(root, 1, [x + Math.sin(a) * 0.26 * s, gy + 0.16 * s, z + Math.cos(a) * 0.26 * s], i % 2 ? F.green : F.greenD,
          { scale: [0.09 * s, 0.035 * s, 0.36 * s], cast: false, seg: 8 })
        m.rotation.order = 'YXZ'
        m.rotation.set(-0.5, a, 0)
      }
    }
    ;[[9.2, 3.2, 1.2], [12.1, -5.6, 1.0], [15.6, 3.8, 1.1], [7.8, 9.6, 1.0], [-3.2, 9.4, 1.1], [-8.6, 7.2, 1.2], [2.0, 11.0, 0.9], [14.2, 11.6, 1.0], [6.4, 18.6, 1.2], [-1.5, 17.5, 1.0]].forEach(function (f) {
      fern(f[0], f[1], f[2])
    })
    // 灌木丛：几团深浅绿球，零星几颗红浆果
    function bush(x, z, n) {
      for (let i = 0; i < n; i++) {
        const r = 0.3 + rng() * 0.22
        const bx = x + (rng() - 0.5) * 1.5
        const bz = z + (rng() - 0.5) * 1.1
        kit.sphere(root, 1, [bx, gy + r * 0.7, bz], i % 2 ? F.green : F.greenD, { scale: [r * 1.3, r * 0.85, r], cast: false, seg: 12 })
        if (i % 2 === 0) kit.sphere(root, 1, [bx + r * 0.5, gy + r * 1.2, bz + r * 0.6], F.red, { scale: [0.08, 0.08, 0.08], cast: false, seg: 6, outline: false })
      }
    }
    ;[[-7.5, 12.5, 3], [16.8, 0.6, 3], [9.6, -6.6, 2], [18.6, 8.2, 3], [0.5, 9.0, 2]].forEach(function (b) { bush(b[0], b[1], b[2]) })

    // —— 零星野花（一小簇一小簇） ——
    ;[[7.2, 7.6], [9.6, 6.2], [-2.2, 11.6], [3.6, 16.6], [9.4, 12.2], [16.2, 14.4], [-6.4, 13.6], [15.8, -1.8], [-10.2, 5.0]].forEach(function (f, k) {
      for (let i = 0; i < 6; i++) {
        const x = f[0] + (rng() - 0.5) * 1.3
        const z = f[1] + (rng() - 0.5) * 1.0
        kit.cyl(root, [0.022, 0.022, 0.22], [x, gy, z], F.greenD, Object.assign({ seg: 5 }, flat))
        kit.sphere(root, 1, [x, gy + 0.24, z], [F.mustard, F.cream, F.red][(i + k) % 3], { scale: [0.09, 0.07, 0.09], cast: false, seg: 7 })
      }
    })

    // —— 云（柔和） ——
    ;[[-22, 12, -30, 1.3], [-4, 14, -36, 1.0], [12, 11, -28, 0.9], [26, 13, -36, 1.2], [-34, 14, -30, 1.3], [-30, 10, -4, 1.0], [30, 12, -12, 1.1]].forEach(function (c) {
      const s = c[3]
      kit.sphere(root, 1.0 * s, [c[0], c[1], c[2]], '#FFFFFF', { scale: [1.3, 0.8, 0.8], cast: false, recv: false })
      kit.sphere(root, 0.8 * s, [c[0] + 1.1 * s, c[1] - 0.12, c[2]], '#FFFFFF', { scale: [1.2, 0.8, 0.8], cast: false, recv: false })
      kit.sphere(root, 0.7 * s, [c[0] - 1.1 * s, c[1] - 0.2, c[2]], '#FFFFFF', { scale: [1.2, 0.75, 0.8], cast: false, recv: false })
    })
  },
}
