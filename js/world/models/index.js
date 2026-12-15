// 要找的物品的 3D 模型（黏土风格，和家具同一套积木 kit）。没有模型的物品照旧用 2D 贴纸。
// 规矩：
//   - 单位米，按游戏里的大小做：最长的一边约 0.3 米（view.js 会再按物品大小档精确缩放到位）。
//   - 底面贴着 y=0（物品就“坐”在家具台面上），水平居中在 x=z=0；正面朝 +z（镜头那边）。
//   - 小零件传 seg 8~16，别用默认的高段数；颜色饱和明快，和贴纸图里的配色一致，玩家一眼认得出。
// 每个 builder(g, kit) 往 g 里加积木，view.js 合并网格、加描边、缓存成模板，关卡里每件物品克隆一份。
const P = Math.PI

const MODELS = {
  // 苹果：圆滚滚的红苹果（上下微凹，旋转体）、左上两点高光、歪歪的木柄、一片翘起来的大绿叶（带叶脉）
  apple: function (g, kit) {
    kit.lathe(g, [[0.001, 0.014], [0.02, 0.006], [0.045, 0.001], [0.07, 0.005], [0.095, 0.022], [0.113, 0.048], [0.124, 0.082], [0.128, 0.118], [0.124, 0.152], [0.112, 0.182], [0.092, 0.204], [0.066, 0.216], [0.04, 0.217], [0.02, 0.21], [0.008, 0.2], [0.001, 0.196]], [0, 0, 0], '#EE2B2B', { seg: 32, double: false })
    kit.sphere(g, 0.025, [-0.068, 0.182, 0.089], '#FF9288', { scale: [0.5, 1.3, 0.18], rot: [-0.69, -0.52, 0.55], seg: 12, outline: false })
    kit.sphere(g, 0.0085, [-0.03, 0.211, 0.071], '#FFFFFF', { scale: [1.2, 1, 0.25], rot: [-0.9, -0.25, 0], seg: 8, outline: false })
    kit.cyl(g, [0.01, 0.0075, 0.07], [0.006, 0.196, 0], '#7A4A23', { rot: [0, 0, -0.22], seg: 10 })
    // 叶子：两头尖的扁叶片，从柄上往右上翘，叶面朝镜头
    const leaf = kit.group(g, [0.016, 0.243, 0.004])
    leaf.rotation.set(-0.55, 0, -1.02)
    kit.lathe(leaf, [[0.001, 0], [0.014, 0.01], [0.025, 0.03], [0.029, 0.052], [0.024, 0.076], [0.012, 0.096], [0.001, 0.108]], [0, 0, 0], '#63C63A', { scale: [1, 1, 0.24], seg: 14, double: false })
    kit.box(leaf, [0.0045, 0.082, 0.003], [0, 0.012, 0.007], '#3E9E2A', { r: 0, outline: false })
  },

  // 小熊：坐着的棕色泰迪熊——大圆脑袋、奶白口鼻、深棕内耳，浅棕鼓肚皮，胳膊顺着身子垂下，两只脚掌朝前（奶白脚垫 + 棕色肉球）
  bear: function (g, kit) {
    const fur = '#C98A4E'
    const tummy = '#E6B479'
    const pale = '#F8E3C0'
    const brown = '#8F5628'
    const ink = kit.pal.ink
    kit.sphere(g, 0.094, [0, 0.097, 0], fur, { scale: [1, 1.03, 0.9], seg: 22 })
    // 肚皮：一块鼓起来的圆垫（边沿是立着的，和身子交出来的边干净，不会锯齿打架）
    kit.lathe(g, [[0.05, 0], [0.05, 0.004], [0.0485, 0.008], [0.044, 0.012], [0.034, 0.017], [0.02, 0.0205], [0.001, 0.022]], [0, 0.092, 0.068], tummy, { rot: [P / 2, 0, 0], scale: [1, 1, 1.1], seg: 24, double: false })
    kit.sphere(g, 0.09, [0, 0.232, 0.006], fur, { scale: [1.08, 0.95, 0.98], seg: 22 })
    ;[-1, 1].forEach(function (s) {
      // 耳朵 + 内耳
      kit.sphere(g, 0.034, [s * 0.074, 0.303, -0.002], fur, { scale: [1, 1, 0.7], seg: 12 })
      kit.sphere(g, 0.02, [s * 0.074, 0.302, 0.013], brown, { scale: [1, 1, 0.5], seg: 8, outline: false })
      // 胳膊：从肩膀顺着身子垂到肚子两边
      kit.sphere(g, 0.03, [s * 0.09, 0.128, 0.034], fur, { scale: [1, 1.95, 1.05], rot: [-0.25, 0, s * 0.4], seg: 12 })
      // 腿朝前外撇，脚底一块奶白脚垫 + 棕色肉球（一大三小）
      const th = s * 0.32
      const d = [Math.sin(th), Math.cos(th)]
      const c = [s * 0.064, 0.043, 0.058]
      const at = function (f, side, up) { return [c[0] + d[0] * f + d[1] * side, c[1] + up, c[2] + d[1] * f - d[0] * side] }
      kit.sphere(g, 0.044, c, fur, { scale: [1, 0.96, 1.3], rot: [0, th, 0], seg: 14 })
      kit.sphere(g, 0.031, at(0.045, 0, 0), pale, { scale: [1, 1, 0.45], rot: [0, th, 0], seg: 12 })
      const bean = { rot: [P / 2, 0, -th], center: true, seg: 8, outline: false }
      kit.cyl(g, [0.012, 0.01, 0.005], at(0.0585, 0, -0.006), brown, Object.assign({ scale: [1.15, 1, 0.9] }, bean))
      ;[[-0.013, 0.01], [0, 0.015], [0.013, 0.01]].forEach(function (q) {
        kit.cyl(g, [0.0058, 0.005, 0.005], at(0.056, q[0], q[1]), brown, bean)
      })
      // 眼睛 + 高光、腮红
      kit.sphere(g, 0.0125, [s * 0.036, 0.248, 0.086], ink, { scale: [1, 1.1, 0.6], seg: 10, outline: false })
      kit.sphere(g, 0.0042, [s * 0.036 + 0.004, 0.253, 0.093], '#FFFFFF', { seg: 6, outline: false })
      kit.sphere(g, 0.014, [s * 0.062, 0.222, 0.073], '#F58E8E', { scale: [1, 0.6, 0.4], rot: [0, s * 0.6, 0], seg: 8, outline: false })
    })
    // 口鼻 + 鼻头
    kit.sphere(g, 0.036, [0, 0.212, 0.074], pale, { scale: [1.18, 0.86, 0.8], seg: 14 })
    kit.sphere(g, 0.0105, [0, 0.225, 0.1], ink, { scale: [1.3, 0.85, 0.7], seg: 10, outline: false })
  },

  // 玩具车：圆滚滚的红色甲壳虫小车（车头朝左）——椭球车身、一圈浅蓝车窗的圆顶车厢（红车顶 + 六根窗柱）、四个鼓鼓的轮拱、奶白胖轮子、奶白圆车灯
  car: function (g, kit) {
    const red = '#F0312F'
    const glass = '#A5DCF7'
    const cream = '#FFF1D6'
    const tyre = '#F5DFB6'
    kit.sphere(g, 0.15, [0, 0.078, 0], red, { scale: [1, 0.36, 0.52], seg: 24 })
    // 车厢：整个是玻璃色的圆顶，上面扣一个红车顶，再箍三道红窗柱（比玻璃鼓一点点的薄圆片；不描边，免得墨线从车顶透出来）
    const cab = [0.02, 0.112, 0]
    const ax = [0.088, 0.074, 0.07]
    kit.sphere(g, 1, cab, glass, { scale: ax, seg: 24 })
    // 车顶：一片带檐的薄壳（比玻璃大一圈，檐口压出一道干净的边）
    const roof = [[0.78, 0.04]]
    for (let k = 0; k <= 7; k++) {
      const t = 0.6 + ((P / 2 - 0.6) * k) / 7
      roof.push([Math.max(0.001, Math.cos(t) + (k < 7 ? 0.045 : 0)), ax[1] * Math.sin(t) + 0.006])
    }
    kit.lathe(g, roof, cab, red, { scale: [ax[0], 1, ax[2]], seg: 24, double: false })
    ;[[0.012, 0], [0, 0.87], [0, -0.87]].forEach(function (q) {
      const h = kit.group(g, [cab[0] + q[0], cab[1], 0], q[1])
      const hz = 1 / Math.hypot(Math.sin(q[1]) / ax[0], Math.cos(q[1]) / ax[2])
      kit.cyl(h, [1, 1, 0.012], [0, 0, 0], red, { rot: [0, 0, P / 2], center: true, scale: [ax[1] * 1.018, 1, hz * 1.018], seg: 24, outline: false })
    })
    ;[[-0.09, 1], [-0.09, -1], [0.092, 1], [0.092, -1]].forEach(function (w) {
      // 轮拱 + 轮子（圆肩的胖轮胎、浅色轮毂、中心小钮）
      kit.sphere(g, 0.056, [w[0], 0.058, w[1] * 0.056], red, { scale: [1.02, 0.9, 0.5], seg: 16 })
      const wz = w[1] * 0.07
      const rot = [w[1] * P / 2, 0, 0]
      kit.lathe(g, [[0.001, 0], [0.034, 0], [0.041, 0.005], [0.043, 0.012], [0.041, 0.019], [0.034, 0.023], [0.001, 0.023]], [w[0], 0.043, wz], tyre, { rot: rot, seg: 18, double: false })
      kit.cyl(g, [0.023, 0.02, 0.005], [w[0], 0.043, wz + w[1] * 0.025], cream, { rot: rot, center: true, seg: 14, outline: false })
      kit.cyl(g, [0.008, 0.007, 0.004], [w[0], 0.043, wz + w[1] * 0.029], tyre, { rot: rot, center: true, seg: 8, outline: false })
    })
    ;[-1, 1].forEach(function (s) {
      // 圆车灯、小尾灯
      kit.sphere(g, 0.018, [-0.128, 0.086, s * 0.04], cream, { scale: [0.7, 1, 1], seg: 10 })
      kit.cyl(g, [0.01, 0.009, 0.006], [0.134, 0.08, s * 0.036], '#FFB02E', { rot: [0, 0, -P / 2], center: true, seg: 8, outline: false })
    })
    // 车顶、引擎盖高光
    kit.sphere(g, 0.02, [-0.005, 0.189, 0.018], '#FF8A84', { scale: [1.5, 0.2, 0.6], rot: [0.3, 0.2, 0], seg: 12, outline: false })
    kit.sphere(g, 0.014, [-0.095, 0.118, 0.022], '#FF8A84', { scale: [1.5, 0.25, 0.7], rot: [0.3, 0, 0.35], seg: 12, outline: false })
  },

  // 茶壶：圆肚子带底座和壶口沿、弯壶嘴、粗把手、两层盖子和钮，白圆点和高光
  teapot: function (g, kit) {
    const c = '#5BC8D9'
    kit.lathe(g, [[0.001, 0], [0.06, 0], [0.065, 0.012], [0.105, 0.045], [0.12, 0.095], [0.108, 0.145], [0.075, 0.175], [0.068, 0.18]], [0, 0, 0], c, { seg: 32, double: false })
    kit.cyl(g, [0.064, 0.064, 0.008], [0, 0.0, 0], '#3FA9BB', { seg: 32, outline: false })
    kit.torus(g, 0.066, 0.006, [0, 0.18, 0], '#FFFFFF', { rot: [P / 2, 0, 0] })
    kit.lathe(g, [[0.062, 0], [0.058, 0.01], [0.04, 0.025], [0.012, 0.03], [0.001, 0.03]], [0, 0.18, 0], '#FFFFFF', { seg: 28, double: false })
    kit.sphere(g, 0.018, [0, 0.222, 0], c, { scale: [1, 0.85, 1], seg: 14 })
    kit.cyl(g, [0.024, 0.014, 0.075], [0.11, 0.075, 0], c, { rot: [0, 0, -0.75], seg: 16 })
    kit.cyl(g, [0.014, 0.011, 0.05], [0.158, 0.13, 0], c, { rot: [0, 0, -1.15], seg: 14 })
    kit.torus(g, 0.048, 0.016, [-0.118, 0.1, 0], c, { rot: [0, 0, 0] })
    ;[[-0.05, 0.11, 0.098], [0.0, 0.07, 0.112], [0.05, 0.12, 0.098], [-0.02, 0.15, 0.085], [0.07, 0.07, 0.085]].forEach(function (d) {
      kit.sphere(g, 0.013, d, '#FFFFFF', { scale: [1, 1, 0.4], seg: 10, outline: false })
    })
    kit.sphere(g, 0.022, [-0.06, 0.13, 0.085], '#BFF0F6', { scale: [0.6, 1.4, 0.3], rot: [0, 0.6, 0.2], seg: 12, outline: false })
  },

  // 橡皮鸭：黄鸭子——胖身子、翅膀、翘尾巴、上下两片橙嘴、带高光的眼睛
  duck: function (g, kit) {
    const y = '#FFD23F'
    kit.sphere(g, 0.1, [-0.01, 0.085, 0], y, { scale: [1.25, 0.85, 1], seg: 28 })
    kit.sphere(g, 0.042, [-0.125, 0.135, 0], y, { scale: [1, 0.8, 0.8], rot: [0, 0, 0.7], seg: 16 })
    kit.sphere(g, 0.074, [0.07, 0.2, 0], y, { seg: 28 })
    kit.sphere(g, 0.036, [0.14, 0.196, 0], '#FF8A34', { scale: [1.25, 0.38, 1], seg: 16 })
    kit.sphere(g, 0.03, [0.132, 0.18, 0], '#F06A1F', { scale: [1.15, 0.3, 0.9], seg: 14 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.013, [0.108, 0.225, s * 0.045], kit.pal.ink, { seg: 10, outline: false })
      kit.sphere(g, 0.004, [0.114, 0.229, s * 0.05], '#FFFFFF', { seg: 6, outline: false })
      kit.sphere(g, 0.014, [0.1, 0.198, s * 0.058], '#FF9F8A', { scale: [1, 0.6, 0.4], seg: 8, outline: false })
      kit.sphere(g, 0.048, [-0.02, 0.1, s * 0.086], '#FFC21A', { scale: [1.25, 0.6, 0.38], rot: [0, 0, 0.25], seg: 16 })
    })
    kit.sphere(g, 0.03, [0.03, 0.235, 0.04], '#FFF2B0', { scale: [1, 0.7, 0.4], seg: 10, outline: false })
  },

  // 相机：珊瑚红机身、奶白顶盖、取景器、两层镜头圈 + 玻璃高光、闪光灯、快门钮、背带扣
  camera: function (g, kit) {
    kit.box(g, [0.27, 0.15, 0.12], [0, 0, 0], '#FF6F61', { r: 0.03 })
    kit.box(g, [0.272, 0.06, 0.124], [0, 0.1, 0], '#FFF1DC', { r: 0.022 })
    kit.box(g, [0.27, 0.012, 0.121], [0, 0.03, 0], '#E5564A', { r: 0.004, outline: false })
    kit.box(g, [0.075, 0.04, 0.08], [-0.065, 0.155, 0], '#FF6F61', { r: 0.014 })
    kit.box(g, [0.04, 0.02, 0.006], [-0.065, 0.168, 0.04], '#3A3333', { r: 0.004, outline: false })
    kit.cyl(g, [0.066, 0.066, 0.03], [0.02, 0.08, 0.06], '#FFF1DC', { rot: [P / 2, 0, 0], center: true, seg: 32 })
    kit.cyl(g, [0.055, 0.055, 0.05], [0.02, 0.08, 0.08], '#3A3333', { rot: [P / 2, 0, 0], center: true, seg: 32 })
    kit.cyl(g, [0.038, 0.038, 0.054], [0.02, 0.08, 0.082], '#5BB8E8', { rot: [P / 2, 0, 0], center: true, seg: 28, outline: false })
    kit.cyl(g, [0.022, 0.022, 0.056], [0.02, 0.08, 0.083], '#2C6E9A', { rot: [P / 2, 0, 0], center: true, seg: 20, outline: false })
    kit.sphere(g, 0.01, [0.006, 0.094, 0.11], '#FFFFFF', { seg: 8, outline: false })
    kit.sphere(g, 0.005, [0.032, 0.07, 0.11], '#FFFFFF', { seg: 6, outline: false })
    kit.box(g, [0.05, 0.03, 0.01], [0.09, 0.105, 0.062], '#FFFFFF', { r: 0.006 })
    kit.box(g, [0.04, 0.02, 0.004], [0.09, 0.11, 0.068], '#FFF8C4', { r: 0.004, outline: false })
    kit.cyl(g, [0.018, 0.018, 0.016], [0.085, 0.16, -0.01], '#3A3333', { seg: 16 })
    kit.cyl(g, [0.012, 0.012, 0.008], [0.085, 0.176, -0.01], '#FF4D5E', { seg: 12, outline: false })
    ;[-1, 1].forEach(function (s) {
      kit.box(g, [0.012, 0.02, 0.03], [s * 0.138, 0.12, 0], '#3A3333', { r: 0.004 })
    })
  },
}

// 其余物品按类分文件（每个文件导出 { 物品id: builder }），在这里并进来
// 文件名带 -items：别和房间文件（kitchen.js 等）重名，开发工具按文件名认房间
const GROUPS = [
  require('./kitchen-items'),
  require('./toys-items'),
  require('./office-items'),
  require('./living-items'),
  require('./clothes-items'),
  require('./nature-items'),
  require('./foreign-items'),
  require('./bath-items'),
]
GROUPS.forEach(function (g) { Object.assign(MODELS, g) })

// 每件物品模型的长宽高（米，模型自己的 x / y / z）。量一件要把模型搭一遍，手机上慢：提前量好存在 dims.js
// （`node tools/build-spots.mjs` 生成，models.test.js 查是不是最新的）。运行时摆放、选朝向、定大小都只查这张表。
const DIMS = require('./dims')
// { x, y, z, span（看上去多大：和 view.js 模板的算法一样）, height, width }
function dimsOf(id) {
  const d = DIMS[id]
  if (!d) return null
  const sorted = d.slice().sort(function (a, b) { return b - a })
  return { x: d[0], y: d[1], z: d[2], span: Math.max(sorted[0] * 0.75, (sorted[0] + sorted[1]) / 2), height: d[1], width: Math.max(d[0], d[2]) }
}
// 细长的东西（水平最长边比“看上去多大”长一成半以上：尺子、笔、伞、扫帚、勺子…）：
// 关卡只把它放在横着够长的位置（level.js），在窗台、架子这类窄位置上顺着墙摆
function isLong(id) {
  const d = dimsOf(id)
  return !!d && d.width / d.span >= 1.15
}
// 物品模型的精细度（见 kit.withDetail）：圆柱 / 球的段数打七五折，三角形少四分之一多，手机上画得快、加载也快，
// 30 厘米的小东西缩小了看不出差别。游戏里搭模型、量尺寸都走 buildModel，保证是同一个形状
const ITEM_DETAIL = 0.75
function buildModel(id, g) {
  const build = MODELS[id] || BONUS[id]
  if (!build) return false
  const kit = require('../kit')
  kit.withDetail(ITEM_DETAIL, function () { build(g, kit) })
  return true
}
function measureDims(id) {
  const kit = require('../kit')
  const g = new kit.THREE.Group()
  buildModel(id, g)
  // precise = true：按顶点算（零件转过角度的话，按零件的包围盒算会偏大）
  g.updateMatrixWorld(true)
  const size = new kit.THREE.Box3().setFromObject(g, true).getSize(new kit.THREE.Vector3())
  return [size.x, size.y, size.z].map(function (n) { return Math.round(n * 10000) / 10000 })
}

// 一件东西放在某个位置：朝哪边、最多能放多大（不戳进墙、不伸到台面外）。纯算术。
//   d = dimsOf(id)；clear = 位置四周的空 [后, 前, 左, 右]（房间自己的方向，house.js 量的）；rot = 房间转了多少；
//   camYaw = 镜头朝向；jitter = 这件东西随手放的小角度；want = 想要的缩放倍数；wall = 优先顺着墙摆（细长的东西）
// 返回 { face, scale }：face 不给 = 朝镜头；给了 = 朝这个方向（正面朝房间前方，或者侧过来）；scale = 这样摆最多放多大
function fitItem(d, clear, rot, camYaw, jitter, want, wall) {
  const hx = d.x / 2
  const hz = d.z / 2
  const minZ = Math.min(clear[0], clear[1])
  const minX = Math.min(clear[2], clear[3])
  const cap = function (theta) {
    const c = Math.abs(Math.cos(theta))
    const s = Math.abs(Math.sin(theta))
    return Math.min(minX / Math.max(1e-3, hx * c + hz * s), minZ / Math.max(1e-3, hx * s + hz * c))
  }
  const cam = cap(camYaw + jitter - rot)
  if (!wall && cam >= want) return { scale: cam }
  const front = cap(jitter * 0.25)
  const side = cap(Math.PI / 2 + jitter * 0.25)
  // 正面朝前够用就朝前；不够再看侧过来是不是明显宽裕
  if (front >= want || front >= side * 0.9) return front > cam * 1.05 || wall ? { face: rot, scale: front } : { scale: cam }
  // 顺时针、逆时针侧放所需的空间相同，选正面更接近镜头的一侧，西墙的摆件也不再背对玩家。
  const sideYaw = rot + (Math.sin(camYaw - rot) < 0 ? -Math.PI / 2 : Math.PI / 2)
  return side > cam * 1.05 ? { face: sideYaw, scale: side } : { scale: cam }
}

// 不在物品表里的特别模型：大关的彩蛋宝箱（level.js 摆，play.js 点开）
const BONUS = {
  chest: function (g, kit) {
    const wood = '#C97B3A'
    const dark = '#8C5A2B'
    const gold = '#FFD84A'
    kit.box(g, [0.3, 0.14, 0.2], [0, 0, 0], wood, { r: 0.02 })
    // 拱形的盖：横放的圆柱，下半截埋在箱体里
    kit.cyl(g, [0.1, 0.1, 0.3], [0, 0.14, 0], wood, { rot: [0, 0, Math.PI / 2], center: true, seg: 20 })
    kit.box(g, [0.304, 0.014, 0.204], [0, 0.133, 0], dark, { r: 0.004, outline: false })
    ;[-0.1, 0.1].forEach(function (x) {
      kit.box(g, [0.036, 0.145, 0.208], [x, 0, 0], gold, { r: 0.008 })
      kit.cyl(g, [0.104, 0.104, 0.036], [x, 0.14, 0], gold, { rot: [0, 0, Math.PI / 2], center: true, seg: 20 })
    })
    // 锁
    kit.box(g, [0.066, 0.076, 0.03], [0, 0.092, 0.097], gold, { r: 0.014 })
    kit.sphere(g, 0.013, [0, 0.128, 0.128], dark, { outline: false, seg: 8 })
    // 盖上一颗星
    kit.sphere(g, 0.022, [0, 0.243, 0], '#FFF3B0', { scale: [1, 0.5, 1], outline: false, seg: 10 })
  },
}

module.exports = { MODELS, BONUS, DIMS, ITEM_DETAIL, buildModel, dimsOf, isLong, measureDims, fitItem }
