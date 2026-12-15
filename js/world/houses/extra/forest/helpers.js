// 森林木屋的共用积木（只给 houses/forest 下的文件用）：原木墙、红绿格子布、树桩、编织地毯、松果、树叶、提灯。
// 房间局部坐标同 kit.js：后墙 z=-1.6（墙面朝 +z），左墙 x=-2，地板 y=0。
// 颜色都从 F 里取（同色同材质，整栋颜色数不爆）。

const F = {
  logA: '#EBA862', // 原木（浅）
  logB: '#D68D4A', // 原木（深）
  chink: '#FFE6BF', // 原木缝里的墙色
  trim: '#9A5E32', // 踢脚线、木框
  bark: '#8C5A2B', // 树皮（= pal.walnut）
  ring: '#F2CB8E', // 木头切面（= pal.woodLight）
  wood: '#E2A862', // = pal.wood
  woodD: '#B9773C', // = pal.woodDark
  red: '#EF5350',
  redD: '#C63F42',
  green: '#3DAA6B',
  greenD: '#2B8A55',
  greenL: '#A6E3A8',
  cream: '#FFF3DC',
  mustard: '#FFC54D',
  stone: '#DCD3C8',
  stoneD: '#BDB1A5',
  stoneL: '#EFE8DF',
  iron: '#4E3B3A',
  glow: '#FFD36A',
  water: '#8ED8F0',
}

// 原木横条墙：一根根圆木横着摞在墙面上。全屋同一套高度（相邻房间的木头接得上）：
// 第 k 根中心 y = 0.192 + 0.19k，木头之间的缝在 y = 0.1 + 0.19k。窗洞上下沿对齐缝（见 win）。
// o.side 'back'（贴后墙，沿 x 排）或 'left'（贴左墙，沿 z 排）；o.from/o.to 沿墙范围；o.holes [[a0,a1,y0,y1]] 挖掉；
// o.y0 从哪条缝开始往上摆（默认 0.1，踢脚线顶）。
const LOG_R = 0.092
const LOG_STEP = 0.19
function cutSegs(segs, a, b) {
  const out = []
  segs.forEach(function (s) {
    if (b <= s[0] || a >= s[1]) {
      out.push(s)
      return
    }
    if (a > s[0]) out.push([s[0], a])
    if (b < s[1]) out.push([b, s[1]])
  })
  return out
}
function logWall(root, kit, o) {
  const opt = o || {}
  const side = opt.side || 'back'
  const a0 = opt.from == null ? (side === 'back' ? -2 : -1.6) : opt.from
  const a1 = opt.to == null ? (side === 'back' ? 2 : 1.6) : opt.to
  const holes = opt.holes || []
  const tones = opt.tones || [F.logA, F.logB]
  const y0 = opt.y0 == null ? 0.1 : opt.y0
  for (let k = Math.round((y0 - 0.1) / LOG_STEP); ; k++) {
    const y = 0.192 + LOG_STEP * k
    if (y + LOG_R > 2.76) break
    let segs = [[a0, a1]]
    holes.forEach(function (h) { if (y + LOG_R > h[2] + 0.01 && y - LOG_R < h[3] - 0.01) segs = cutSegs(segs, h[0], h[1]) })
    segs.forEach(function (s) {
      const len = s[1] - s[0]
      if (len < 0.1) return
      const c = (s[0] + s[1]) / 2
      const pos = side === 'back' ? [c, y, -1.6 + 0.01] : [-2 + 0.01, y, c]
      const rot = side === 'back' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]
      kit.cyl(root, [LOG_R, LOG_R, len], pos, tones[k % tones.length], { rot: rot, center: true, seg: 14, cast: false })
    })
  }
}
// 原木最前沿在 z = -1.6 + 0.01 + LOG_R ≈ -1.498（贴后墙的家具从这里往前放）

// 窗：贴后墙，木框用绿色。外框上下沿对齐原木缝（yb、h 用 1.31/0.81 或 1.5/0.81），返回给 logWall 挖的洞。
// 窗台顶 y = yb - 0.06，窗台 z ∈ [-1.6, -1.4]。
function win(root, kit, x, yb, w, h, o) {
  const opt = o || {}
  kit.windowPane(root, [x, yb, -1.6], w, h, 'back', { frame: opt.frame || F.green })
  return [x - w / 2 - 0.07, x + w / 2 + 0.07, yb - 0.07, yb + h + 0.07]
}

// 平铺的格子布（地毯、桌布、野餐垫）。pos=底面中心；红底绿条，交叉处深一点，中间一道细奶油线。
function plaidFlat(root, kit, w, d, pos, o) {
  const opt = o || {}
  const g = kit.group(root, pos, opt.rot || 0)
  const t = 0.012
  const base = opt.base || F.red
  const band = opt.band || F.green
  const cross = opt.cross || F.greenD
  const gap = opt.gap || 0.45
  const bw = opt.bw || 0.14
  kit.plane(g, [w, d], [0, 0, 0], base, { r: 0.01 })
  const nx = Math.max(1, Math.round(w / gap))
  const nz = Math.max(1, Math.round(d / gap))
  const xs = []
  const zs = []
  for (let i = 0; i < nx; i++) xs.push(-w / 2 + (i + 0.5) * w / nx)
  for (let j = 0; j < nz; j++) zs.push(-d / 2 + (j + 0.5) * d / nz)
  const flat = { r: 0, cast: false, outline: false }
  xs.forEach(function (x) { kit.box(g, [bw, t + 0.003, d - 0.004], [x, 0, 0], band, flat) })
  zs.forEach(function (z) { kit.box(g, [w - 0.004, t + 0.003, bw], [0, 0, z], band, flat) })
  xs.forEach(function (x) { zs.forEach(function (z) { kit.box(g, [bw, t + 0.005, bw], [x, 0, z], cross, flat) }) })
  if (opt.line !== false) {
    const line = opt.line || F.cream
    xs.forEach(function (x) { kit.box(g, [0.018, t + 0.007, d - 0.004], [x, 0, 0], line, flat) })
    zs.forEach(function (z) { kit.box(g, [w - 0.004, t + 0.007, 0.018], [0, 0, z], line, flat) })
  }
  return { group: g, top: pos[1] + t + 0.007 }
}

// 立体格子布块（被子、靠垫、坐垫、窗帘）：底色块 + 两个方向绕一圈的色带。pos=底面中心。
// o.axis: 'xz'（默认，色带横竖都有）/ 'x'（只竖条）；o.r 圆角。返回顶面 y。
function plaidBox(root, kit, size, pos, o) {
  const opt = o || {}
  const w = size[0]
  const h = size[1]
  const d = size[2]
  const r = opt.r == null ? 0.04 : opt.r
  const g = kit.group(root, pos, opt.rotY || 0)
  if (opt.rot) g.rotation.set(opt.rot[0] || 0, opt.rot[1] || 0, opt.rot[2] || 0)
  const base = opt.base || F.red
  const band = opt.band || F.green
  const gap = opt.gap || 0.42
  const bw = opt.bw || Math.min(0.12, Math.min(w, d) * 0.22)
  kit.box(g, [w, h, d], [0, 0, 0], base, { r: r, cast: opt.cast })
  const e = 0.012
  const bo = { r: Math.min(r, bw / 2 - 0.002), cast: false, outline: false }
  const nx = Math.max(1, Math.round(w / gap))
  for (let i = 0; i < nx; i++) {
    kit.box(g, [bw, h + e, d + e], [-w / 2 + (i + 0.5) * w / nx, -e / 2, 0], band, bo)
  }
  if (opt.axis !== 'x') {
    const nz = Math.max(1, Math.round((opt.axis === 'y' ? h : d) / gap))
    for (let j = 0; j < nz; j++) {
      if (opt.axis === 'y') kit.box(g, [w + e, bw, d + e], [0, -h / 2 + (j + 0.5) * h / nz + h / 2 - bw / 2, 0], band, bo)
      else kit.box(g, [w + e, h + e, bw], [0, -e / 2, -d / 2 + (j + 0.5) * d / nz], band, bo)
    }
  }
  return pos[1] + h + e / 2
}

// 树桩（床头柜、凳子、小桌）：树皮外圈 + 浅色年轮顶面。pos=底面中心；返回顶面 y。
function stump(root, kit, pos, r, h, o) {
  const opt = o || {}
  const seg = opt.seg || 16
  kit.cyl(root, [r * 1.1, r, h], pos, opt.bark || F.bark, { seg: seg })
  kit.cyl(root, [r * 0.9, r * 0.9, 0.012], [pos[0], pos[1] + h, pos[2]], F.ring, { seg: seg, cast: false })
  kit.cyl(root, [r * 0.55, r * 0.55, 0.003], [pos[0], pos[1] + h + 0.012, pos[2]], F.wood, { seg: seg, cast: false, outline: false })
  kit.cyl(root, [r * 0.25, r * 0.25, 0.003], [pos[0], pos[1] + h + 0.015, pos[2]], F.ring, { seg: 10, cast: false, outline: false })
  // 三条小树根
  if (opt.roots !== false) {
    ;[0.4, 2.5, 4.4].forEach(function (a) {
      kit.sphere(root, 1, [pos[0] + Math.cos(a) * r * 0.95, pos[1] + 0.03, pos[2] + Math.sin(a) * r * 0.95], opt.bark || F.bark,
        { scale: [r * 0.32, r * 0.28, r * 0.32], seg: 8, cast: false })
    })
  }
  return pos[1] + h + 0.018
}

// 编织圆地毯：一圈圈颜色往里套。pos=中心（底面）；rx、rz=最外圈的宽和深；colors 从外到内。返回最上层顶面 y。
function braidRug(root, kit, pos, rx, rz, colors) {
  const n = colors.length
  colors.forEach(function (c, i) {
    const f = 1 - i / n * 0.82
    kit.plane(root, [rx * f, rz * f], [pos[0], pos[1] + 0.002 + i * 0.012, pos[2]], c, { round: true })
  })
  return pos[1] + 0.002 + n * 0.012
}

// 松果：一圈圈鳞片的旋转体（棕色），pos=底面中心，s=缩放（1 ≈ 12 厘米高）
const CONE_PROFILE = [[0.001, 0], [0.024, 0.006], [0.042, 0.022], [0.03, 0.03], [0.046, 0.045], [0.032, 0.054], [0.044, 0.068], [0.028, 0.078], [0.034, 0.09], [0.016, 0.104], [0.001, 0.116]]
function pinecone(root, kit, pos, s, o) {
  const k = s || 1
  const prof = CONE_PROFILE.map(function (p) { return [p[0] * k, p[1] * k] })
  return kit.lathe(root, prof, pos, F.bark, Object.assign({ seg: 10, double: false }, o || {}))
}

// 枫叶形扁片（贴墙装饰、叶子串）。pos=叶子中心，s=大小（1≈30 厘米），默认竖贴后墙（面朝 +z）
const LEAF = [[0, -0.5], [0.08, -0.16], [0.44, -0.26], [0.34, 0.04], [0.5, 0.24], [0.2, 0.2], [0.24, 0.5], [0, 0.3], [-0.24, 0.5], [-0.2, 0.2], [-0.5, 0.24], [-0.34, 0.04], [-0.44, -0.26], [-0.08, -0.16]]
function leaf(root, kit, pos, s, color, o) {
  const opt = o || {}
  const k = (s || 1) * 0.3
  const pts = LEAF.map(function (p) { return [p[0] * k, p[1] * k] })
  const m = kit.extrude(root, pts, 0.012, pos, color, Object.assign({ cast: false, bevel: false }, opt))
  if (opt.tilt) m.rotation.z = opt.tilt
  return m
}

// 小提灯（暖黄光）：铁底座 + 发光玻璃罩 + 尖顶 + 提环。pos=底面中心，s=缩放（1≈0.3 米高）
function lantern(root, kit, pos, s) {
  const k = s || 1
  const x = pos[0]
  const y = pos[1]
  const z = pos[2]
  kit.cyl(root, [0.075 * k, 0.075 * k, 0.03 * k], [x, y, z], F.iron, { seg: 12 })
  kit.cyl(root, [0.058 * k, 0.058 * k, 0.15 * k], [x, y + 0.03 * k, z], F.glow, { seg: 12, emissive: '#FFC53A', emissiveIntensity: 0.9 })
  ;[0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(function (a) {
    kit.box(root, [0.014 * k, 0.15 * k, 0.014 * k], [x + Math.cos(a) * 0.06 * k, y + 0.03 * k, z + Math.sin(a) * 0.06 * k], F.iron, { r: 0.003, cast: false })
  })
  kit.cyl(root, [0.08 * k, 0.025 * k, 0.07 * k], [x, y + 0.18 * k, z], F.iron, { seg: 12 })
  kit.torus(root, 0.04 * k, 0.009 * k, [x, y + 0.28 * k, z], F.iron)
}

// 小松树盆栽（尖塔形，矮）。pos=盆底中心，h=总高
function pinePot(root, kit, pos, h, pot) {
  const s = h || 0.7
  kit.cyl(root, [s * 0.13, s * 0.16, s * 0.24], pos, pot || F.red, { seg: 14 })
  kit.cyl(root, [s * 0.15, s * 0.15, 0.02], [pos[0], pos[1] + s * 0.24, pos[2]], F.bark, { seg: 14, cast: false })
  kit.cyl(root, [s * 0.3, 0.0001, s * 0.42], [pos[0], pos[1] + s * 0.24, pos[2]], F.green, { seg: 12 })
  kit.cyl(root, [s * 0.23, 0.0001, s * 0.36], [pos[0], pos[1] + s * 0.46, pos[2]], F.greenD, { seg: 12 })
}

// 半个旋转体（独木舟船身）：沿 x 方向躺着、开口朝上。profile=[[半径, 长度位置],…] 从一头到另一头；
// pos=船沿（轴线）中心，船底在 pos.y - 最大半径×o.depth。o.depth 把船身压浅（默认 1）。
function halfLathe(root, kit, profile, pos, color, o) {
  const opt = o || {}
  const THREE = kit.THREE
  const g = kit.group(root, pos, opt.rotY || 0)
  g.scale.set(1, opt.depth || 1, 1)
  const pts = profile.map(function (p) { return new THREE.Vector2(p[0], p[1]) })
  const geo = new THREE.LatheGeometry(pts, 16, Math.PI, Math.PI)
  const m = new THREE.Mesh(geo, kit.mat(color, { double: true }))
  m.rotation.z = Math.PI / 2
  m.castShadow = true
  m.receiveShadow = true
  g.add(m)
  return g
}

module.exports = { F, logWall, win, plaidFlat, plaidBox, stump, braidRug, pinecone, leaf, lantern, pinePot, halfLathe }
