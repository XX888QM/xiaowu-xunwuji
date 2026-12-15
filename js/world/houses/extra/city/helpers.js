// 城市公寓的共用积木：配色、几种地板花纹、黑色细框落地窗、细金属腿、大叶绿植、圆镜、几何装饰画。
// 坐标约定同 kit.js（房间局部坐标，后墙 z=-1.6 朝 +z）。颜色都从 C 里取，整栋房子材质数量才压得住。
const kit = require('../../../kit')
const { mulberry32 } = require('../../../../game/rng')
const THREE = kit.THREE
const pal = kit.pal

const C = {
  ink: pal.ink,
  white: '#FFFFFF',
  paper: pal.paper,
  // 墙：浅灰 / 雾蓝 / 鼠尾草绿，卧室童房暖一点
  wallSage: '#D6E8D4',
  wallMist: '#BFD8F2',
  wallGray: '#E8E5E1',
  wallAqua: '#DCEDEF',
  wallBlush: '#F8E0D6',
  wallButter: '#FBEFCF',
  // 家具点缀：芥末黄、赭橙、墨绿
  mustard: '#F7BE3C',
  mustardL: '#FFDB7E',
  ochre: '#F28C45',
  terra: '#E8735A',
  forest: '#2E9A78',
  forestL: '#5CC29E',
  sage: '#A7D3AC',
  mist: '#8FB9DF',
  slate: '#56708F',
  blush: '#FFB9B0',
  lilac: pal.lilac,
  // 中性
  metal: '#3F4657',
  steel: '#CBD5DE',
  concrete: '#D5D8DC',
  oak: pal.woodLight,
  wood: pal.wood,
  walnut: pal.woodDark,
  // 绿植
  leaf: pal.moss,
  leafL: '#7BDDA0',
  leafD: '#2FA866',
  soil: '#6B4A32',
  glass: pal.skyLight,
  glassGlow: '#9FDCFF',
  bulb: '#FFF3C4',
  glow: '#FFE07A',
}

const flat = { r: 0, outline: false, cast: false }

// —— 地板花纹（都铺在 house.js 画的素色地板上面，顶面 y≈0.01） ——

// 错缝长条砖（厨房）：tw×td 一块，隔行错开半块，两边切齐
function brickFloor(root, x0, x1, z0, z1, tw, td, c1, c2, seed) {
  const rng = mulberry32(seed || 7)
  const rows = Math.round((z1 - z0) / td)
  const dz = (z1 - z0) / rows
  for (let j = 0; j < rows; j++) {
    const off = j % 2 ? tw / 2 : 0
    for (let x = x0 - off; x < x1 - 0.01; x += tw) {
      const a = Math.max(x, x0)
      const b = Math.min(x + tw, x1)
      if (b - a < 0.04) continue
      kit.box(root, [b - a - 0.014, 0.01, dz - 0.014], [(a + b) / 2, 0, z0 + dz * (j + 0.5)], rng() < 0.3 ? c2 : c1, flat)
    }
  }
}

// 编篮纹拼花木地板（客厅）：cell 见方一格，三根木条，横竖交替
function parquet(root, x0, x1, z0, z1, cell, c1, c2) {
  const n = Math.round((x1 - x0) / cell)
  const m = Math.round((z1 - z0) / cell)
  const cw = (x1 - x0) / n
  const cd = (z1 - z0) / m
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const cx = x0 + cw * (i + 0.5)
      const cz = z0 + cd * (j + 0.5)
      const along = (i + j) % 2 === 0
      for (let k = 0; k < 3; k++) {
        const o = (k - 1) / 3
        if (along) kit.box(root, [cw - 0.014, 0.01, cd / 3 - 0.012], [cx, 0, cz + o * cd], k === 1 ? c2 : c1, flat)
        else kit.box(root, [cw / 3 - 0.012, 0.01, cd - 0.014], [cx + o * cw, 0, cz], k === 1 ? c2 : c1, flat)
      }
    }
  }
}

// 水磨石：素色地板上撒一把彩色小碎石片
function terrazzo(root, x0, x1, z0, z1, n, colors, seed) {
  const rng = mulberry32(seed || 11)
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.06 + rng() * (x1 - x0 - 0.12)
    const z = z0 + 0.06 + rng() * (z1 - z0 - 0.12)
    const s = 0.014 + rng() * 0.022
    kit.cyl(root, [1, 1, 0.006], [x, 0, z], colors[i % colors.length], { scale: [s * (0.8 + rng() * 0.6), 1, s], rot: rng() * 3, seg: 5, outline: false, cast: false })
  }
}

// 小方块马赛克（浴室）：s 见方，c1 为主，零星几块 c2 / accent
function mosaic(root, x0, x1, z0, z1, s, c1, c2, accent, seed) {
  const rng = mulberry32(seed || 5)
  const n = Math.round((x1 - x0) / s)
  const m = Math.round((z1 - z0) / s)
  const sw = (x1 - x0) / n
  const sd = (z1 - z0) / m
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const t = rng()
      kit.box(root, [sw - 0.016, 0.01, sd - 0.016], [x0 + sw * (i + 0.5), 0, z0 + sd * (j + 0.5)], t < 0.06 ? accent : t < 0.4 ? c2 : c1, flat)
    }
  }
}

// 墙面小砖（地铁砖，贴后墙 z=-1.6）：x0..x1、y0..y1 一片，错缝
function subway(root, x0, x1, y0, y1, tw, th, color, z) {
  const zz = z == null ? -1.594 : z
  const rows = Math.round((y1 - y0) / th)
  const dh = (y1 - y0) / rows
  for (let j = 0; j < rows; j++) {
    const off = j % 2 ? tw / 2 : 0
    for (let x = x0 - off; x < x1 - 0.01; x += tw) {
      const a = Math.max(x, x0)
      const b = Math.min(x + tw, x1)
      if (b - a < 0.04) continue
      kit.box(root, [b - a - 0.016, dh - 0.016, 0.014], [(a + b) / 2, y0 + dh * j + 0.008, zz], color, flat)
    }
  }
}

// —— 家具零件 ——

// 两点之间的圆棍（细金属腿、灯杆、梯子）
const UP = new THREE.Vector3(0, 1, 0)
function rod(parent, a, b, r, color, seg) {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const len = dir.length()
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg || 8), kit.mat(color))
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  m.quaternion.setFromUnitVectors(UP, dir.normalize())
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

// 细金属腿：底在 y0（默认地面），高 h，略微外撇时传 splay=[dx,dz]
function leg(parent, x, z, h, o) {
  const opt = o || {}
  const y0 = opt.y0 || 0
  const s = opt.splay || [0, 0]
  return rod(parent, [x + s[0], y0, z + s[1]], [x, y0 + h, z], opt.r || 0.018, opt.color || C.metal, 8)
}

// 黑色细框大窗（贴后墙）：cx 窗中心，y0 窗下沿，w×h；cols 竖格数，transom 横档高度（相对 y0，可不要）
// view:true 时玻璃上画一排淡淡的楼影（窗外是城市）
function cityWindow(parent, cx, y0, w, h, o) {
  const opt = o || {}
  const frame = opt.frame || C.metal
  const z = -1.6
  kit.box(parent, [w, h, 0.03], [cx, y0, z + 0.02], C.glass, { r: 0.004, emissive: C.glassGlow, emissiveIntensity: 0.55, cast: false })
  if (opt.view) {
    const towers = [[-0.42, 0.16, 0.34], [-0.27, 0.12, 0.5], [-0.1, 0.14, 0.28], [0.08, 0.1, 0.42], [0.24, 0.15, 0.6], [0.4, 0.12, 0.36]]
    towers.forEach(function (t, i) {
      kit.box(parent, [w * t[1], h * t[2], 0.01], [cx + w * t[0], y0, z + 0.04], i % 2 ? C.wallMist : C.wallAqua, { r: 0.004, outline: false, cast: false })
    })
  }
  const t = opt.t || 0.05
  kit.box(parent, [w + t * 2, t, 0.07], [cx, y0 + h, z + 0.035], frame, { r: 0.01 })
  kit.box(parent, [w + t * 2, t, 0.07], [cx, y0 - t, z + 0.035], frame, { r: 0.01 })
  kit.box(parent, [t, h, 0.07], [cx - w / 2 - t / 2, y0, z + 0.035], frame, { r: 0.01 })
  kit.box(parent, [t, h, 0.07], [cx + w / 2 + t / 2, y0, z + 0.035], frame, { r: 0.01 })
  const cols = opt.cols || 2
  for (let i = 1; i < cols; i++) {
    kit.box(parent, [0.025, h, 0.05], [cx - w / 2 + (w * i) / cols, y0, z + 0.045], frame, { r: 0.006 })
  }
  if (opt.transom) kit.box(parent, [w, 0.025, 0.05], [cx, y0 + opt.transom, z + 0.045], frame, { r: 0.006 })
}

// 大叶绿植（龟背竹那种）：pos=盆底中心，s=整体高度
function monstera(parent, pos, s, pot) {
  const x = pos[0]
  const y = pos[1]
  const z = pos[2]
  const ph = s * 0.3
  const pr = s * 0.17
  kit.cyl(parent, [pr * 0.8, pr, ph], [x, y, z], pot || C.terra, { seg: 16 })
  kit.cyl(parent, [pr * 0.92, pr * 0.92, 0.02], [x, y + ph, z], C.soil, { cast: false, seg: 14 })
  // 叶子：压扁的椭球，一圈往外斜着伸，每片一根细茎
  const leaves = [[0, 0.95, 0.55, 0.3], [2.1, 0.8, 0.5, 0.45], [4.2, 0.9, 0.52, 0.35], [1.0, 0.62, 0.62, 0.55], [3.2, 0.6, 0.6, 0.5], [5.3, 0.68, 0.58, 0.6]]
  leaves.forEach(function (l, i) {
    const a = l[0]
    const reach = l[2] * s * 0.55
    const lx = x + Math.cos(a) * reach
    const lz = z + Math.sin(a) * reach
    const ly = y + ph + l[1] * s * 0.62
    rod(parent, [x, y + ph, z], [lx * 0.7 + x * 0.3, ly - 0.05 * s, lz * 0.7 + z * 0.3], 0.012 * s + 0.004, C.leafD, 5)
    // 叶片长轴朝外（绕 y 转到角度 a），叶尖微微上翘
    const lf = kit.sphere(parent, 1, [lx, ly, lz], i % 2 ? C.leaf : C.leafD, { scale: [0.26 * s, 0.035 * s, 0.19 * s], seg: 12 })
    lf.rotation.order = 'YXZ'
    lf.rotation.set(0, -a, l[3])
  })
}

// 虎皮兰：一丛又尖又直的叶片
function snakePlant(parent, pos, s, pot) {
  const x = pos[0]
  const y = pos[1]
  const z = pos[2]
  const ph = s * 0.32
  const pr = s * 0.16
  kit.cyl(parent, [pr * 0.85, pr, ph], [x, y, z], pot || C.white, { seg: 16 })
  kit.cyl(parent, [pr * 0.9, pr * 0.9, 0.02], [x, y + ph, z], C.soil, { cast: false, seg: 14 })
  // 叶片：压扁的细长尖锥，略微往外撇
  const blades = [[0, 0, 1.0, 0], [0.07, 0.04, 0.8, 0.22], [-0.07, 0.03, 0.86, -0.2], [0.03, -0.07, 0.72, 0.16], [-0.05, -0.05, 0.76, -0.12], [0.05, 0.08, 0.66, 0.3]]
  blades.forEach(function (b, i) {
    const h = b[2] * s * 0.75
    kit.cyl(parent, [0.042 * s, 0.0001, h], [x + b[0] * s, y + ph, z + b[1] * s], i % 2 ? C.leafD : C.leaf,
      { scale: [1, 1, 0.4], rot: [b[3] * 0.5, i * 0.9, b[3]], seg: 6 })
  })
}

// 琴叶榕：细树干上一串圆圆的大叶子。pos=盆底中心，s=整体高度
function figTree(parent, pos, s, pot) {
  const x = pos[0]
  const y = pos[1]
  const z = pos[2]
  const ph = s * 0.22
  const pr = s * 0.13
  kit.cyl(parent, [pr * 0.8, pr, ph], [x, y, z], pot || C.white, { seg: 16 })
  kit.cyl(parent, [pr * 0.9, pr * 0.9, 0.02], [x, y + ph, z], C.soil, { cast: false, seg: 14 })
  rod(parent, [x, y + ph, z], [x + 0.03 * s, y + s * 0.8, z], 0.012 * s + 0.006, C.walnut, 6)
  const L = [[0.4, 0.3, 0.1], [0.48, 2.4, 0.12], [0.56, 4.5, 0.11], [0.64, 1.3, 0.14], [0.72, 3.4, 0.13], [0.8, 5.6, 0.12], [0.88, 0.6, 0.1], [0.95, 2.9, 0.08], [0.99, 4.9, 0.05]]
  L.forEach(function (l, i) {
    const a = l[1]
    const r = l[2] * s
    const lf = kit.sphere(parent, 1, [x + Math.cos(a) * r, y + l[0] * s, z + Math.sin(a) * r], i % 2 ? C.leaf : C.leafD, { scale: [0.1 * s, 0.14 * s, 0.025 * s], seg: 10 })
    lf.rotation.order = 'YXZ'
    lf.rotation.set(-0.5, Math.PI / 2 - a, 0)
  })
}

// 圆镜（贴后墙）：pos=镜心，r 半径，ring 镜框色
function roundMirror(parent, pos, r, ring) {
  kit.torus(parent, r, Math.max(0.025, r * 0.1), [pos[0], pos[1], pos[2] + 0.04], ring || C.mustard)
  kit.cyl(parent, [r, r, 0.02], [pos[0], pos[1], pos[2] + 0.025], C.glass, { rot: [Math.PI / 2, 0, 0], center: true, emissive: C.glassGlow, emissiveIntensity: 0.55, cast: false, seg: 28 })
  kit.box(parent, [r * 0.16, r * 0.9, 0.01], [pos[0] - r * 0.32, pos[1] - r * 0.45, pos[2] + 0.04], C.white, { rot: [0, 0, -0.6], outline: false, cast: false })
}

// 几何装饰画（贴后墙）：pos=底边中心；variant 0 太阳+山丘，1 拱门+圆点，2 色块
function geoArt(parent, pos, w, h, variant, o) {
  const opt = o || {}
  const g = kit.group(parent, pos, opt.rotY || 0)
  kit.box(g, [w, h, 0.035], [0, 0, 0.018], opt.frame || C.metal, { r: 0.008 })
  kit.box(g, [w - 0.07, h - 0.07, 0.02], [0, 0.035, 0.04], opt.paper || C.paper, { r: 0.004, cast: false })
  const z = 0.052
  const v = variant || 0
  if (v === 0) {
    kit.cyl(g, [w * 0.2, w * 0.2, 0.01], [-w * 0.1, h * 0.62, z], C.mustard, { rot: [Math.PI / 2, 0, 0], center: true, cast: false, seg: 22 })
    kit.sphere(g, 1, [w * 0.12, h * 0.12, z - 0.004], C.forest, { scale: [w * 0.36, h * 0.3, 0.01], cast: false, seg: 16 })
    kit.box(g, [w - 0.08, h * 0.1, 0.012], [0, 0.04, z], C.forest, flat)
  } else if (v === 1) {
    kit.box(g, [w * 0.44, h * 0.38, 0.012], [-w * 0.08, h * 0.12, z], C.terra, { r: 0.004, cast: false })
    kit.cyl(g, [w * 0.22, w * 0.22, 0.012], [-w * 0.08, h * 0.5, z], C.terra, { rot: [Math.PI / 2, 0, 0], center: true, cast: false, seg: 22 })
    kit.cyl(g, [w * 0.09, w * 0.09, 0.012], [w * 0.25, h * 0.72, z + 0.002], C.mustard, { rot: [Math.PI / 2, 0, 0], center: true, cast: false, seg: 16 })
  } else {
    kit.box(g, [w * 0.4, h * 0.42, 0.012], [-w * 0.18, h * 0.45, z], C.mist, flat)
    kit.box(g, [w * 0.42, h * 0.3, 0.012], [w * 0.17, h * 0.12, z], C.mustard, flat)
    kit.cyl(g, [w * 0.13, w * 0.13, 0.012], [w * 0.2, h * 0.68, z + 0.002], C.terra, { rot: [Math.PI / 2, 0, 0], center: true, cast: false, seg: 18 })
  }
  return g
}

module.exports = { C, flat, brickFloor, parquet, terrazzo, mosaic, subway, rod, leg, cityWindow, monstera, snakePlant, figTree, roundMirror, geoArt }
