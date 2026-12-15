// 城市公寓：现代简约又可爱——浅灰/雾蓝/鼠尾草绿的墙，水磨石、拼花木地板，芥末黄/赭橙/墨绿的家具，
// 黑色细框大窗、细金属腿、大叶绿植、圆镜和几何画。屋外是城市街区：人行道地砖、马路斑马线、路灯长椅花坛，
// 墙后和左边一排排彩色圆角楼房（越远越高），马路对面一小片街心公园。
const kit = require('../../../kit')
const { mulberry32 } = require('../../../../game/rng')
const { tree } = require('../../../scenery')
const { C } = require('./helpers')

const GY = -0.22
const PAVE = '#E9E1D4'
const TILE_A = '#F2ECE3'
const TILE_B = '#DCD3C5'
const ROAD = '#6A7185'
const GRASS = '#8EDB7B'
const WIN = '#CDEEFF'
const WIN_LIT = C.wallButter
const TOWN = [C.blush, C.mustardL, C.mist, C.sage, C.lilac, C.wallBlush, C.wallMist, C.forestL, C.wallButter, C.terra]
const flat = { r: 0, outline: false, cast: false }

// 一栋圆角方块楼：x,z 底面中心，w 宽(x) d 深(z) h 高。窗只开在镜头看得见的 +z 面和 +x 面。
// style 0 方格窗，1 横向带窗（写字楼），2 竖条窗
function building(root, rng, x, z, w, d, h, color, style, o) {
  const opt = o || {}
  kit.box(root, [w, h, d], [x, GY, z], color, { r: 0.32, cast: false })
  kit.box(root, [w + 0.16, 0.22, d + 0.16], [x, GY + h - 0.06, z], opt.cap || C.white, { r: 0.1, cast: false })
  const fz = z + d / 2 + 0.01
  const fx = x + w / 2 + 0.01
  const y0 = GY + (opt.shop ? 2.6 : 1.0)
  const top = GY + h - 0.7
  const lit = function () { return rng() < 0.22 ? WIN_LIT : WIN }
  if (style === 1) {
    for (let y = y0; y < top - 0.5; y += 1.25) {
      kit.box(root, [w - 0.7, 0.6, 0.06], [x, y, fz], WIN, flat)
      kit.box(root, [0.06, 0.6, d - 0.7], [fx, y, z], WIN, flat)
    }
  } else if (style === 2) {
    const nx = Math.max(1, Math.floor((w - 0.5) / 0.9))
    const nz = Math.max(1, Math.floor((d - 0.5) / 0.9))
    for (let i = 0; i < nx; i++) kit.box(root, [0.36, top - y0, 0.06], [x - w / 2 + (w / nx) * (i + 0.5), y0, fz], WIN, flat)
    for (let i = 0; i < nz; i++) kit.box(root, [0.06, top - y0, 0.36], [fx, y0, z - d / 2 + (d / nz) * (i + 0.5)], WIN, flat)
  } else {
    const nx = Math.max(1, Math.floor((w - 0.4) / 1.0))
    const nz = Math.max(1, Math.floor((d - 0.4) / 1.0))
    for (let y = y0; y < top - 0.6; y += 1.15) {
      for (let i = 0; i < nx; i++) kit.box(root, [0.5, 0.66, 0.06], [x - w / 2 + (w / nx) * (i + 0.5), y, fz], lit(), flat)
      for (let i = 0; i < nz; i++) kit.box(root, [0.06, 0.66, 0.5], [fx, y, z - d / 2 + (d / nz) * (i + 0.5)], lit(), flat)
    }
  }
  // 底层小店：雨棚 + 门窗（朝 face 那面：'z' 朝房子后墙，'x' 朝房子左墙）
  if (opt.shop) {
    const awn = opt.awning || C.terra
    if (opt.shop === 'z') {
      kit.box(root, [w - 0.6, 1.2, 0.06], [x, GY + 0.05, fz], WIN, flat)
      kit.box(root, [w - 0.4, 0.12, 0.7], [x, GY + 1.75, fz + 0.3], awn, { r: 0.05, rot: [0.35, 0, 0], cast: false })
    } else {
      kit.box(root, [0.06, 1.2, d - 0.6], [fx, GY + 0.05, z], WIN, flat)
      kit.box(root, [0.7, 0.12, d - 0.4], [fx + 0.3, GY + 1.75, z], awn, { r: 0.05, rot: [0, 0, -0.35], cast: false })
    }
  }
  // 楼顶：水箱 / 屋顶小花园 / 空调外机
  const roof = GY + h + 0.16
  const k = opt.roof == null ? Math.floor(rng() * 4) : opt.roof
  if (k === 0) {
    const tx = x + (rng() - 0.5) * w * 0.4
    const tz = z + (rng() - 0.5) * d * 0.4
    ;[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(function (p) {
      kit.cyl(root, [0.04, 0.04, 0.5], [tx + p[0], roof, tz + p[1]], C.walnut, { cast: false, seg: 6 })
    })
    kit.cyl(root, [0.5, 0.5, 0.8], [tx, roof + 0.5, tz], C.oak, { cast: false, seg: 14 })
    kit.cyl(root, [0.56, 0.0001, 0.4], [tx, roof + 1.3, tz], C.walnut, { cast: false, seg: 14 })
  } else if (k === 1) {
    kit.box(root, [w * 0.7, 0.25, d * 0.6], [x, roof, z], C.oak, { r: 0.05, cast: false })
    ;[[-0.25, 0], [0.1, 0.15], [0.3, -0.1]].forEach(function (p, i) {
      kit.sphere(root, 1, [x + p[0] * w, roof + 0.45, z + p[1] * d], i % 2 ? C.leafL : C.leaf, { scale: [0.5, 0.4, 0.5], cast: false, seg: 10 })
    })
  } else if (k === 2) {
    kit.box(root, [0.8, 0.5, 0.6], [x - w * 0.2, roof, z], C.steel, { r: 0.06, cast: false })
    kit.box(root, [0.6, 0.9, 0.6], [x + w * 0.22, roof, z - d * 0.15], C.concrete, { r: 0.08, cast: false })
  }
}

// 细路灯：杆 + 弯臂 + 暖黄灯罩（朝 dir 那边伸出去）
function lamp(root, x, z, dir) {
  const h = 3.2
  kit.cyl(root, [0.1, 0.12, 0.12], [x, GY, z], C.metal, { cast: false, seg: 10 })
  kit.cyl(root, [0.045, 0.045, h], [x, GY, z], C.metal, { cast: false, seg: 8 })
  const ax = x + dir[0] * 0.5
  const az = z + dir[1] * 0.5
  kit.box(root, [Math.abs(dir[0]) * 0.5 + 0.06, 0.06, Math.abs(dir[1]) * 0.5 + 0.06], [(x + ax) / 2, GY + h - 0.04, (z + az) / 2], C.metal, { r: 0.02, cast: false })
  kit.sphere(root, 0.2, [ax, GY + h - 0.12, az], C.bulb, { scale: [1, 0.7, 1], emissive: C.glow, emissiveIntensity: 0.7, cast: false, seg: 12 })
  kit.cyl(root, [0.24, 0.12, 0.1], [ax, GY + h - 0.08, az], C.metal, { cast: false, seg: 12 })
}

// 街边长椅（矮）：rotY=0 时朝 +z
function bench(root, x, z, rotY) {
  const g = kit.group(root, [x, GY, z], rotY || 0)
  ;[-0.12, 0, 0.12].forEach(function (dz) { kit.box(g, [1.6, 0.05, 0.1], [0, 0.42, dz], C.oak, { r: 0.02, cast: false }) })
  kit.box(g, [1.6, 0.3, 0.06], [0, 0.55, -0.2], C.oak, { r: 0.02, cast: false, rot: [-0.15, 0, 0] })
  ;[-0.65, 0.65].forEach(function (dx) { kit.box(g, [0.06, 0.42, 0.4], [dx, 0, -0.02], C.metal, { r: 0.015, cast: false }) })
}

// 方形水泥花槽 + 灌木小花（高 < 1 米）
function planter(root, rng, x, z, w, d) {
  kit.box(root, [w, 0.42, d], [x, GY, z], C.concrete, { r: 0.06, cast: false })
  kit.box(root, [w - 0.14, 0.04, d - 0.14], [x, GY + 0.4, z], C.soil, { r: 0.02, cast: false, outline: false })
  const n = Math.max(2, Math.round(w / 0.55))
  for (let i = 0; i < n; i++) {
    const bx = x - w / 2 + (w / n) * (i + 0.5)
    const r = 0.2 + rng() * 0.08
    kit.sphere(root, 1, [bx, GY + 0.5 + r * 0.4, z], i % 2 ? C.leafL : C.leaf, { scale: [r * 1.2, r, Math.min(r, d * 0.45)], cast: false, seg: 10 })
    if (rng() < 0.7) kit.sphere(root, 1, [bx + 0.08, GY + 0.62 + r * 0.6, z + 0.06], [C.terra, C.mustard, C.blush, C.white][i % 4], { scale: [0.07, 0.07, 0.07], cast: false, seg: 6, outline: false })
  }
}

// 一丛灌木（2–4 团绿球，零星小花；颜色都取 C 里的，不另加材质）
function bush(root, rng, x, z, n) {
  for (let i = 0; i < n; i++) {
    const r = 0.28 + rng() * 0.24
    const bx = x + (rng() - 0.5) * 1.6
    const bz = z + (rng() - 0.5) * 1.2
    kit.sphere(root, 1, [bx, GY + r * 0.7, bz], i % 2 ? C.leafL : C.leaf, { scale: [r * 1.3, r * 0.85, r], cast: false, seg: 12 })
    if (rng() < 0.6) kit.sphere(root, 1, [bx + r * 0.5, GY + r * 1.25, bz + r * 0.6], [C.terra, C.mustard, C.blush, C.white][i % 4], { scale: [0.1, 0.1, 0.1], cast: false, seg: 6, outline: false })
  }
}

// 行道树：圆树坑 + scenery 的圆冠树
function streetTree(root, x, z, s, tone) {
  kit.cyl(root, [0.6, 0.6, 0.04], [x, GY, z], C.soil, { cast: false, seg: 12, outline: false })
  tree(root, x, z, s, tone)
}

module.exports = {
  id: 'city',
  name: '城市公寓',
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
  // 外壳：石板蓝屋檐（楼顶女儿墙那种感觉）、浅水泥地基、灰色前缘
  shell: { eave: C.slate, base: C.wallGray, edge: C.concrete },
  // 午后：上面浅蓝，往下变暖黄、橙
  sky: ['#7CC8F0', '#FFE7C2', '#FFC48F'],

  // 屋外：人行道（地砖）、两条马路（斑马线、黄色中线）、路灯长椅花槽；墙后和左边是一排排楼，
  // 越远越高；马路对面一片街心公园（草坪、喷泉、矮树篱，左边才有高树）。
  // 房子前面和右边只放矮东西（< 1 米，细路灯除外），楼和树只在墙后（z < -9）和左边（x < -12）。
  scenery: function (root, H) {
    const X1 = H.x1
    const Z1 = H.z1
    const rng = mulberry32(7731)
    // 地面：一整块浅色铺地（镜头拉到最远也看不到边）
    kit.box(root, [84, 0.7, 76], [4, GY - 1.17, 4], C.concrete, { r: 0.25, cast: false })
    kit.box(root, [84.4, 0.3, 76.4], [4, GY - 0.3, 4], PAVE, { r: 0.2, cast: false })

    // —— 马路：前面一条（沿 x），右边一条（沿 z），在右前角交成十字口 ——
    const FR0 = Z1 + 5.0 // 前路靠房子这边的路沿 z
    const FR1 = FR0 + 5.2
    const RR0 = X1 + 5.0 // 右路靠房子这边的路沿 x
    const RR1 = RR0 + 5.2
    kit.box(root, [84, 0.03, FR1 - FR0], [4, GY - 0.01, (FR0 + FR1) / 2], ROAD, { r: 0, cast: false })
    kit.box(root, [RR1 - RR0, 0.03, FR0 + 34], [(RR0 + RR1) / 2, GY - 0.01, (FR0 - 34) / 2], ROAD, { r: 0, cast: false })
    // 路沿石
    kit.box(root, [RR0 + 38, 0.08, 0.22], [(RR0 - 38) / 2, GY, FR0 - 0.11], C.concrete, { r: 0.02, cast: false })
    kit.box(root, [0.22, 0.08, FR0 + 34], [RR0 - 0.11, GY, (FR0 - 34) / 2], C.concrete, { r: 0.02, cast: false })
    kit.box(root, [84, 0.08, 0.22], [4, GY, FR1 + 0.11], C.concrete, { r: 0.02, cast: false })
    kit.box(root, [0.22, 0.08, FR0 + 34], [RR1 + 0.11, GY, (FR0 - 34) / 2], C.concrete, { r: 0.02, cast: false })
    // 黄色中线（虚线），斑马线和路口处断开
    const FC = (FR0 + FR1) / 2
    const RC = (RR0 + RR1) / 2
    for (let x = -36; x < 45; x += 3) {
      if (x > RR0 - 4.6 && x < RR1 + 0.5) continue
      kit.box(root, [1.5, 0.02, 0.14], [x, GY + 0.02, FC], C.mustard, flat)
    }
    for (let z = -33; z < FR0 - 4.2; z += 3) {
      if (z > 4.6 && z < 9.4) continue
      kit.box(root, [0.14, 0.02, 1.5], [RC, GY + 0.02, z], C.mustard, flat)
    }
    // 斑马线：前路（靠路口，从人行道走到对面公园），右路（靠前）
    for (let i = 0; i < 6; i++) {
      kit.box(root, [2.6, 0.02, 0.42], [RR0 - 2.4, GY + 0.02, FR0 + 0.45 + i * 0.86], C.white, flat)
      kit.box(root, [0.42, 0.02, 2.6], [RR0 + 0.45 + i * 0.86, GY + 0.02, 7.0], C.white, flat)
    }

    // —— 房子四周的人行道地砖（前、右、后、左各一条） ——
    const tile = function (x0, x1, z0, z1, s) {
      for (let x = x0; x < x1 - 0.01; x += s) {
        for (let z = z0; z < z1 - 0.01; z += s) {
          const w = Math.min(s, x1 - x)
          const d = Math.min(s, z1 - z)
          kit.box(root, [w - 0.05, 0.03, d - 0.05], [x + w / 2, GY, z + d / 2], (Math.round(x / s) + Math.round(z / s)) % 2 ? TILE_A : TILE_B, flat)
        }
      }
    }
    tile(-12, RR0 - 0.22, Z1 + 0.35, FR0 - 0.22, 1.0)
    tile(X1 + 0.35, RR0 - 0.22, -9.5, Z1 + 0.35, 1.0)
    tile(-12, X1 + 0.35, -9.5, H.z0 - 0.35, 1.0)
    tile(-12, -8.35, H.z0 - 0.35, Z1 + 0.35, 1.0)

    // —— 近处的矮东西：路灯、长椅、花槽、消防栓 ——
    ;[-9, -1.5, 6].forEach(function (x) { lamp(root, x, FR0 - 0.55, [0, 1]) })
    ;[-5, 3].forEach(function (z) { lamp(root, RR0 - 0.55, z, [1, 0]) })
    bench(root, -5.2, FR0 - 1.4, 0)
    bench(root, 2.4, FR0 - 1.4, 0)
    bench(root, RR0 - 1.4, -1.0, -Math.PI / 2)
    planter(root, rng, -11.2, FR0 - 1.4, 2.0, 0.7)
    planter(root, rng, -0.6, Z1 + 1.1, 2.4, 0.6)
    planter(root, rng, 5.0, Z1 + 1.1, 2.4, 0.6)
    planter(root, rng, RR0 - 1.4, -6.5, 0.7, 2.0)
    planter(root, rng, X1 + 1.1, 3.2, 0.6, 2.4)
    planter(root, rng, X1 + 1.1, -3.0, 0.6, 2.4)
    // 消防栓（赭红小矮个）
    kit.cyl(root, [0.16, 0.18, 0.5], [RR0 - 0.6, GY, 8.6], C.terra, { cast: false, seg: 12 })
    kit.sphere(root, 0.16, [RR0 - 0.6, GY + 0.52, 8.6], C.terra, { cast: false, seg: 10 })
    kit.cyl(root, [0.06, 0.06, 0.36], [RR0 - 0.6, GY + 0.32, 8.6], C.mustard, { rot: [Math.PI / 2, 0, 0], center: true, cast: false, seg: 8 })

    // —— 马路对面（前方）：街心公园，只有矮的（草坪、树篱、花坛、喷泉），左边才种高树 ——
    const P0 = FR1 + 1.6
    kit.box(root, [56, 0.04, 22], [-8, GY, P0 + 11], GRASS, { r: 0.1, cast: false })
    for (let x = -35; x < 20; x += 2.3) {
      if (x > -2 && x < 3) continue
      kit.sphere(root, 1, [x, GY + 0.28, P0 + 0.6], x % 2 ? C.leaf : C.leafD, { scale: [1.15, 0.42, 0.5], cast: false, seg: 10 })
    }
    // 小路 + 圆形喷泉
    kit.box(root, [3.4, 0.05, 22], [0.5, GY + 0.01, P0 + 11], TILE_A, { r: 0.02, cast: false })
    kit.cyl(root, [2.2, 2.2, 0.06], [0.5, GY + 0.02, P0 + 6], TILE_B, { cast: false, seg: 28 })
    kit.cyl(root, [1.6, 1.7, 0.45], [0.5, GY, P0 + 6], C.concrete, { cast: false, seg: 28 })
    kit.cyl(root, [1.45, 1.45, 0.05], [0.5, GY + 0.38, P0 + 6], '#9FDCF5', { cast: false, seg: 28, outline: false })
    kit.cyl(root, [0.3, 0.4, 0.45], [0.5, GY + 0.3, P0 + 6], C.concrete, { cast: false, seg: 14 })
    kit.sphere(root, 0.28, [0.5, GY + 0.78, P0 + 6], C.glass, { cast: false, seg: 12, scale: [1, 0.6, 1] })
    ;[[-6, P0 + 4.5, 1.6], [7, P0 + 4, 1.4], [-12, P0 + 9, 1.2], [9, P0 + 10, 1.5]].forEach(function (f) {
      kit.cyl(root, [f[2], f[2], 0.12], [f[0], GY, f[1]], C.oak, { cast: false, seg: 20 })
      for (let i = 0; i < 9; i++) {
        const a = rng() * Math.PI * 2
        const d = Math.sqrt(rng()) * f[2] * 0.8
        kit.sphere(root, 1, [f[0] + Math.cos(a) * d, GY + 0.22, f[1] + Math.sin(a) * d], [C.terra, C.mustard, C.blush, C.white, C.lilac][i % 5], { scale: [0.16, 0.12, 0.16], cast: false, seg: 7 })
      }
    })
    ;[[-8, P0 + 7], [5, P0 + 7.5], [13, P0 + 6], [-3, P0 + 13], [16, P0 + 12]].forEach(function (b) { bush(root, rng, b[0], b[1], 3) })
    bench(root, -3.2, P0 + 3.2, Math.PI)
    bench(root, 4.2, P0 + 3.2, Math.PI)
    // 公园左半边（x < -12）的大树
    ;[[-14, P0 + 3, 1.0], [-18, P0 + 6, 1.15], [-23, P0 + 3.5, 1.05], [-15.5, P0 + 10, 1.2], [-21, P0 + 12, 1.3], [-27, P0 + 8, 1.2], [-31, P0 + 3, 1.1], [-26, P0 + 15, 1.3]].forEach(function (t, i) {
      tree(root, t[0], t[1], t[2], i % 2 ? C.leafD : C.leaf)
    })
    // 右路对面：矮花槽 + 长椅
    planter(root, rng, RR1 + 1.6, -4, 0.7, 2.6)
    planter(root, rng, RR1 + 1.6, 3, 0.7, 2.6)
    bench(root, RR1 + 1.7, -0.5, Math.PI / 2)
    bush(root, rng, RR1 + 6, 6, 3)
    bush(root, rng, RR1 + 5, -8, 3)

    // —— 行道树：后面一排（z≈-10.4）、左边一排（x≈-12.6） ——
    ;[-10, -5, 0, 5, 10, 15].forEach(function (x, i) { streetTree(root, x, -10.4, 0.8 + (i % 2) * 0.1, i % 2 ? C.leafD : C.leaf) })
    ;[-6, -1, 4, 9].forEach(function (z, i) { streetTree(root, -12.6, z, 0.8 + (i % 2) * 0.12, i % 2 ? C.leaf : C.leafD) })

    // —— 楼：墙后三排（z 越小越高）、左边三排（x 越小越高） ——
    const rows = [
      { back: true, at: -14.2, d: 4.0, h: [4.6, 7.0], from: -12.5, to: 30, shop: true },
      { back: true, at: -20.2, d: 5.0, h: [7.5, 10.5], from: -16, to: 36 },
      { back: true, at: -27.0, d: 6.0, h: [11, 15.5], from: -30, to: 42 },
      { back: false, at: -15.6, d: 4.0, h: [4.6, 7.0], from: -11.5, to: 10.5, shop: true },
      { back: false, at: -21.6, d: 5.0, h: [7.5, 10.5], from: -16, to: 10.5 },
      { back: false, at: -28.4, d: 6.0, h: [11, 15.5], from: -23, to: 10.5 },
    ]
    let ci = 0
    rows.forEach(function (r) {
      let p = r.from
      while (p < r.to - 2) {
        const len = Math.min(3.4 + rng() * 2.2, r.to - p)
        const h = r.h[0] + rng() * (r.h[1] - r.h[0])
        const color = TOWN[ci % TOWN.length]
        const style = ci % 5 === 2 ? 1 : ci % 7 === 4 ? 2 : 0
        const shop = r.shop && ci % 2 === 0 ? (r.back ? 'z' : 'x') : null
        const awning = [C.terra, C.forest, C.mustard][ci % 3]
        if (r.back) building(root, rng, p + len / 2, r.at, len, r.d, h, color, style, { shop: shop, awning: awning })
        else building(root, rng, r.at, p + len / 2, r.d, len, h, color, style, { shop: shop, awning: awning })
        ci += 3
        p += len + 0.35 + rng() * 0.4
      }
    })
    // 左后角：一栋高一点的拐角楼
    building(root, rng, -16, -15.0, 5, 5, 9.5, C.forest, 0, { roof: 0 })

    // 云（午后暖白）
    ;[[-22, 19, -36, 1.4], [-4, 21, -40, 1.1], [14, 18, -36, 1.2], [30, 20, -32, 1.4], [-38, 17, -10, 1.2]].forEach(function (c) {
      const s = c[3]
      kit.sphere(root, 1.0 * s, [c[0], c[1], c[2]], C.paper, { scale: [1.3, 0.8, 0.8], cast: false, recv: false, seg: 14 })
      kit.sphere(root, 0.8 * s, [c[0] + 1.1 * s, c[1] - 0.12, c[2]], C.paper, { scale: [1.2, 0.8, 0.8], cast: false, recv: false, seg: 14 })
      kit.sphere(root, 0.7 * s, [c[0] - 1.1 * s, c[1] - 0.2, c[2]], C.paper, { scale: [1.2, 0.75, 0.8], cast: false, recv: false, seg: 14 })
    })
  },
}
