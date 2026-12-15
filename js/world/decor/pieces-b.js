// 客厅装修（第二组）：落地灯 lamp / 大盆栽 plant / 墙饰 art，每个槽位三种风格：
//   cozy 温馨原木 · beach 海边清新 · candy 甜品糖果。
// 每个函数 (g, kit) 往组 g 里搭一件，只用 kit 的积木；单位米，x 右 y 上 z 朝玩家。
//   lamp、plant：原点 = 占地中心、地面 y=0（灯 ≈0.5 占地、≈1.6 高；盆栽 ≈0.6 占地、≈1.1 高）。
//   art：原点 = 贴后墙的底边中心，墙面是 z=0，往 +z 凸出 ≤0.08；约 1.0 宽 × 0.75 高。
// 别做成可找物品的样子（花瓶、蜡烛、钟、镜子、相框、灯泡、贝壳、海星、蘑菇、雪人……）。
const PI = Math.PI

const COZY = {
  walnut: '#9A6233',
  woodLight: '#F2CB8E',
  cream: '#FFF3E0',
  terra: '#E8765A',
  mustard: '#F6BE4F',
  blush: '#F9B9A3',
  soil: '#6B4A32',
  leaf: '#4CC77F',
  leafDark: '#2F9E63',
  vein: '#A6EBC0',
}
const BEACH = {
  white: '#FFFFFF',
  sea: '#4FB8E6',
  navy: '#3F6FC0',
  sky: '#CDEEFF',
  sand: '#F6E1B5',
  rope: '#EED7A6',
  rattan: '#E4B46E',
  coral: '#FF7D5E',
  sun: '#FFD45C',
  palm: '#46C27A',
  palmLight: '#7EDB9E',
}
const CANDY = {
  pink: '#FF9EC4',
  berry: '#FF7FA8',
  cream: '#FFF7EC',
  mint: '#8FE3C0',
  rose: '#FFC4DA',
  lilac: '#C9B2FF',
  butter: '#FFE07A',
  white: '#FFFFFF',
}

// 两点之间的圆棍（a 端半径 r，b 端 o.r2）
function rod(kit, g, a, b, r, color, o) {
  const opt = o || {}
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const dz = b[2] - a[2]
  const sub = kit.group(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.atan2(-dz, dx))
  const dims = [r, opt.r2 == null ? r : opt.r2, Math.hypot(dx, dy, dz)]
  return kit.cyl(sub, dims, [0, 0, 0], color, Object.assign({}, opt, { center: true, rot: [0, 0, -Math.atan2(Math.hypot(dx, dz), dy)] }))
}

// 面朝 +z 的圆片（墙上的太阳、小圆窗）。pos = 圆心
function disc(kit, g, r, t, pos, color, o) {
  return kit.cyl(g, [r, r, t], pos, color, Object.assign({ rot: [PI / 2, 0, 0], center: true }, o))
}

// 躺平的圆环。pos = 圆心
function ring(kit, g, r, tube, pos, color, o) {
  return kit.torus(g, r, tube, pos, color, Object.assign({ rot: [PI / 2, 0, 0] }, o))
}

// 拐杖糖条纹：沿竖杆缠一圈圈螺旋小棍
function helix(kit, g, y0, y1, r, tube, pitch, color) {
  const step = PI / 4
  const n = Math.round(((y1 - y0) / pitch) * 8)
  let prev = null
  for (let i = 0; i <= n; i++) {
    const a = i * step
    const p = [Math.cos(a) * r, y0 + ((y1 - y0) * i) / n, -Math.sin(a) * r]
    if (prev) rod(kit, g, prev, p, tube, color, { seg: 5, cast: false })
    prev = p
  }
}

// 叶子坐标系：在 base 处朝 yaw 方向（局部 +z = 向外），抬起 elev，绕叶长轴转 roll。叶长沿局部 +y。
function leafFrame(kit, g, base, yaw, elev, roll) {
  const f = kit.group(kit.group(g, base, yaw), [0, 0, 0])
  f.rotation.set(PI / 2 - elev, roll || 0, 0)
  return f
}

// 龟背竹叶：心形 + 两侧各两道豁口（右半边，x∈[0,1]、y∈[-0.05,1]，左边镜像）
const MONSTERA = [[0, 0.07], [0.25, -0.05], [0.6, -0.03], [0.86, 0.09], [1, 0.25], [0.36, 0.3], [0.98, 0.46], [0.92, 0.6], [0.34, 0.57], [0.78, 0.76], [0.56, 0.89], [0.28, 0.97], [0, 1]]
function monsteraOutline(L, W) {
  const right = MONSTERA.map(function (p) { return [(p[0] * W) / 2, p[1] * L] })
  const left = right.slice(1, -1).reverse().map(function (p) { return [-p[0], p[1]] })
  return right.concat(left)
}

// 棕榈叶的一段（叶梢方向 +x）：整片叶长 L，取 t∈[ta,tb] 这一段，n 对锯齿小叶（叶尖朝叶梢）
function frondPart(L, W, n, ta, tb) {
  const env = function (t) { return Math.pow(Math.sin(PI * (0.1 + 0.9 * t)), 0.6) * (W / 2) }
  const vein = function (t) { return Math.max(0.012, env(t) * 0.28) }
  const x = function (t) { return L * (t - ta) }
  const bot = [[0, -vein(ta)]]
  for (let i = 0; i < n; i++) {
    const t0 = ta + ((tb - ta) * i) / n
    const t1 = ta + ((tb - ta) * (i + 0.85)) / n
    if (i > 0) bot.push([x(t0), -vein(t0)])
    bot.push([x(t1), -env(t1)])
  }
  const end = tb >= 1 ? [[x(1) + 0.02, 0]] : [[x(tb), -vein(tb)], [x(tb), vein(tb)]]
  const top = bot.slice().reverse().map(function (p) { return [p[0], -p[1]] })
  return bot.concat(end, top)
}

// 椭圆里、某条波浪线以下的一块（海、沙滩）。椭圆半轴 a,b，波浪基线 y0、振幅 amp、waves 个浪
function seaPatch(a, b, y0, amp, waves) {
  const s = Math.asin(y0 / b)
  const xe = a * Math.cos(s)
  const tL = PI - s
  const tR = s + 2 * PI
  const pts = []
  const m = 18
  for (let i = 0; i <= m; i++) {
    const t = tL + ((tR - tL) * i) / m
    pts.push([a * Math.cos(t), b * Math.sin(t)])
  }
  const k = waves * 6
  for (let j = 1; j < k; j++) {
    const x = xe - (2 * xe * j) / k
    pts.push([x, y0 + amp * Math.sin((PI * waves * (x + xe)) / xe)])
  }
  return pts
}

// 半圆彩虹带：内半径 r0、外半径 r1；bumps>0 时外沿是一串圆花边
function archBand(r0, r1, bumps) {
  const n = bumps ? bumps * 6 : 20
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = (PI * i) / n
    const r = bumps ? r1 - 0.025 + 0.025 * Math.abs(Math.sin(t * bumps)) : r1
    pts.push([r * Math.cos(t), r * Math.sin(t)])
  }
  for (let i = 20; i >= 0; i--) {
    const t = (PI * i) / 20
    pts.push([r0 * Math.cos(t), r0 * Math.sin(t)])
  }
  return pts
}

// 小爱心（尖朝下），s = 宽度的一半左右
function heartOutline(s) {
  const pts = []
  for (let i = 0; i < 24; i++) {
    const t = (-i / 24) * 2 * PI
    const x = 16 * Math.pow(Math.sin(t), 3)
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    pts.push([(x / 17) * s, (y / 17) * s])
  }
  return pts
}

// 一团毛茸茸的球（中心球 + 一圈鼓包），用来做造型树
function fluffBall(kit, g, c, R, n, colors) {
  kit.sphere(g, R * 0.84, c, colors[0], { seg: 14 })
  const ga = PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 1.7
    const rr = Math.sqrt(Math.max(0, 1 - y * y))
    const a = i * ga
    kit.sphere(g, R * 0.46, [c[0] + Math.cos(a) * rr * R * 0.54, c[1] + y * R * 0.54, c[2] + Math.sin(a) * rr * R * 0.54], colors[i % colors.length], { seg: 10 })
  }
}

// ———————————————————————————— 落地灯 ————————————————————————————
const lamp = {
  // 原木三脚落地灯：胖胖的胡桃木三脚架（原木圆脚、圆球关节）+ 中间一层圆托板，奶油色鼓形灯罩，
  // 下摆一圈陶土红宽边 + 上下滚边
  cozy: function (g, kit) {
    const C = COZY
    const hub = 1.0
    for (let i = 0; i < 3; i++) {
      const a = PI + (i * 2 * PI) / 3
      const foot = [Math.sin(a) * 0.21, 0.042, Math.cos(a) * 0.21]
      rod(kit, g, foot, [Math.sin(a) * 0.025, hub, Math.cos(a) * 0.025], 0.032, C.walnut, { r2: 0.024, seg: 10 })
      kit.sphere(g, 0.042, foot, C.woodLight, { seg: 12 })
    }
    kit.cyl(g, [0.155, 0.155, 0.045], [0, 0.37, 0], C.woodLight, { seg: 24 })
    kit.sphere(g, 0.058, [0, hub, 0], C.woodLight, { seg: 14 })
    kit.cyl(g, [0.026, 0.026, 0.2], [0, hub + 0.03, 0], C.walnut, { seg: 10 })
    const y0 = 1.2
    kit.cyl(g, [0.26, 0.22, 0.36], [0, y0, 0], C.cream, { seg: 28, emissive: '#FFD9A0', emissiveIntensity: 0.45 })
    kit.cyl(g, [0.263, 0.252, 0.08], [0, y0, 0], C.terra, { seg: 28 })
    ring(kit, g, 0.262, 0.026, [0, y0, 0], C.terra)
    ring(kit, g, 0.221, 0.022, [0, y0 + 0.36, 0], C.terra)
  },

  // 灯塔落地灯：沙色圆座缠麻绳，白/海蓝相间的塔身（拱门 + 发光小圆窗），海军蓝走廊和栏杆，
  // 发光灯室，海蓝尖顶 + 珊瑚色小旗
  beach: function (g, kit) {
    const B = BEACH
    const glow = { emissive: '#FFD86A', emissiveIntensity: 0.75 }
    kit.cyl(g, [0.25, 0.235, 0.08], [0, 0, 0], B.sand, { seg: 28 })
    ring(kit, g, 0.245, 0.02, [0, 0.045, 0], B.rope)
    const y0 = 0.08
    const y1 = 1.04
    const n = 4
    const R = function (y) { return 0.2 - ((y - y0) / (y1 - y0)) * 0.065 }
    for (let i = 0; i < n; i++) {
      const a = y0 + ((y1 - y0) * i) / n
      const b = y0 + ((y1 - y0) * (i + 1)) / n
      kit.cyl(g, [R(a), R(b), b - a], [0, a, 0], i % 2 ? B.sea : B.white, { seg: 24 })
    }
    // 拱门、小圆窗
    kit.box(g, [0.1, 0.17, 0.05], [0, y0, R(0.16) - 0.012], B.navy, { r: 0.045, rot: [-0.07, 0, 0] })
    disc(kit, g, 0.04, 0.03, [0, 0.66, R(0.66) + 0.002], '#FFF4C2', Object.assign({ seg: 16 }, glow))
    ring(kit, g, 0.04, 0.012, [0, 0.66, R(0.66) + 0.012], B.navy, { rot: [0, 0, 0] })
    // 走廊 + 栏杆
    kit.cyl(g, [0.19, 0.19, 0.045], [0, y1, 0], B.navy, { seg: 24 })
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI
      kit.cyl(g, [0.009, 0.009, 0.08], [Math.sin(a) * 0.172, y1 + 0.045, Math.cos(a) * 0.172], B.white, { seg: 6, cast: false })
    }
    ring(kit, g, 0.172, 0.013, [0, y1 + 0.125, 0], B.white)
    // 灯室
    kit.cyl(g, [0.12, 0.12, 0.2], [0, y1 + 0.045, 0], '#FFF4C2', Object.assign({ seg: 20 }, glow))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI + PI / 6
      kit.box(g, [0.024, 0.2, 0.024], [Math.sin(a) * 0.12, y1 + 0.045, Math.cos(a) * 0.12], B.navy, { r: 0.008, rot: a, cast: false })
    }
    // 尖顶 + 小旗
    const top = y1 + 0.245
    kit.cyl(g, [0.165, 0.165, 0.035], [0, top, 0], B.navy, { seg: 24 })
    kit.cone(g, 0.155, 0.17, [0, top + 0.035, 0], B.sea, { seg: 24 })
    kit.sphere(g, 0.03, [0, top + 0.215, 0], B.navy, { seg: 12 })
    kit.cyl(g, [0.007, 0.007, 0.12], [0, top + 0.23, 0], B.navy, { seg: 6, cast: false })
    kit.extrude(g, [[0, 0], [0.09, 0.03], [0, 0.06]], 0.006, [0.006, top + 0.28, -0.003], B.coral, { cast: false })
  },

  // 甜品落地灯：香芋马卡龙底座，奶油色拐杖糖灯杆（草莓粉螺旋），粉色“蛋糕”灯罩：奶油圆点、
  // 顶上一层奶油往下滴、撒几粒彩针糖，下摆一圈奶油花边，顶上一坨冰淇淋似的奶油尖（不做圆顶，免得像伞/蘑菇）
  candy: function (g, kit) {
    const C = CANDY
    kit.sphere(g, 1, [0, 0.05, 0], C.lilac, { scale: [0.21, 0.05, 0.21], seg: 18 })
    kit.cyl(g, [0.19, 0.19, 0.045], [0, 0.065, 0], C.cream, { seg: 24 })
    kit.sphere(g, 1, [0, 0.125, 0], C.lilac, { scale: [0.21, 0.06, 0.21], seg: 18 })
    kit.cyl(g, [0.03, 0.03, 0.98], [0, 0.17, 0], C.cream, { seg: 12 })
    helix(kit, g, 0.2, 1.12, 0.028, 0.012, 0.14, C.berry)
    const y0 = 1.12
    const h = 0.32
    const rb = 0.26
    const rt = 0.21
    kit.cyl(g, [rb, rt, h], [0, y0, 0], C.pink, { seg: 28, emissive: '#FFB5D2', emissiveIntensity: 0.4 })
    // 奶油圆点（两排错开）
    for (let i = 0; i < 12; i++) {
      const a = (i / 6) * PI + (i % 2) * (PI / 6)
      const y = i % 2 ? 0.1 : 0.19
      const r = rb + ((rt - rb) * y) / h + 0.002
      const sub = kit.group(g, [Math.sin(a) * r, y0 + y, Math.cos(a) * r], a)
      disc(kit, sub, 0.026, 0.01, [0, 0, 0], C.cream, { seg: 10, cast: false, outline: false })
    }
    // 下摆花边
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI
      kit.sphere(g, 0.04, [Math.sin(a) * rb, y0 + 0.005, Math.cos(a) * rb], C.cream, { seg: 8, cast: false })
    }
    // 顶上奶油层 + 滴 + 奶油尖
    const top = y0 + h
    kit.cyl(g, [rt + 0.014, rt + 0.014, 0.05], [0, top - 0.03, 0], C.cream, { seg: 28 })
    // 顶面几粒彩针糖
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      const r = 0.13 + (i % 3) * 0.022
      kit.box(g, [0.032, 0.012, 0.012], [Math.sin(a) * r, top + 0.02, Math.cos(a) * r], i % 2 ? C.mint : C.butter, { r: 0, rot: a * 1.7, cast: false, outline: false })
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI + 0.2
      const L = [2.2, 3.0, 2.6, 3.4][i % 4]
      kit.lathe(g, [[0.001, -L], [0.7, -L + 0.3], [0.97, -L + 0.9], [0.72, -L + 1.6], [0.62, -0.35], [0.85, 0.05], [0.001, 0.08]],
        [Math.sin(a) * (rt + 0.008), top - 0.03, Math.cos(a) * (rt + 0.008)], C.cream, { scale: [0.022, 0.022, 0.016], rot: a, seg: 6, double: false, cast: false })
    }
    kit.sphere(g, 0.1, [0, top + 0.03, 0], C.cream, { scale: [1, 0.45, 1], seg: 16 })
    kit.sphere(g, 0.065, [0, top + 0.085, 0], C.cream, { scale: [1, 0.6, 1], seg: 14 })
    kit.cone(g, 0.035, 0.07, [0, top + 0.11, 0], C.cream, { seg: 10 })
  },
}

// ———————————————————————————— 大盆栽 ————————————————————————————
const plant = {
  // 龟背竹：陶土红盆（奶油色腰线）坐在原木托盘上，七片带豁口的大心形叶子，叶脉浅绿
  cozy: function (g, kit) {
    const C = COZY
    kit.cyl(g, [0.21, 0.21, 0.035], [0, 0, 0], C.woodLight, { seg: 28 })
    kit.cyl(g, [0.16, 0.2, 0.3], [0, 0.035, 0], C.terra, { seg: 28 })
    kit.cyl(g, [0.178, 0.183, 0.045], [0, 0.13, 0], C.cream, { seg: 28 })
    kit.cyl(g, [0.222, 0.222, 0.075], [0, 0.31, 0], C.terra, { seg: 28 })
    kit.cyl(g, [0.2, 0.2, 0.02], [0, 0.37, 0], C.soil, { seg: 24, cast: false })
    const soil = 0.38
    // [朝向, 叶基高度, 离中心, 抬起, 绕叶轴转, 叶长, 颜色]
    const leaves = [
      [0.3, 0.6, 0.04, 1.08, 0, 0.4, C.leaf],
      [-0.55, 0.56, 0.05, 0.72, -0.45, 0.38, C.leafDark],
      [1.35, 0.55, 0.04, 0.6, 0.55, 0.36, C.leafDark],
      [-1.5, 0.6, 0.04, 0.58, -0.55, 0.36, C.leaf],
      [2.35, 0.72, 0.05, 0.72, 0.35, 0.4, C.leaf],
      [-2.45, 0.7, 0.05, 0.68, -0.35, 0.38, C.leafDark],
      [3.1, 0.8, 0.02, 1.15, 0, 0.36, C.leafDark],
    ]
    leaves.forEach(function (l) {
      const base = [Math.sin(l[0]) * l[2], l[1], Math.cos(l[0]) * l[2]]
      rod(kit, g, [Math.sin(l[0]) * 0.02, soil - 0.01, Math.cos(l[0]) * 0.02], base, 0.014, C.leafDark, { seg: 6, cast: false })
      const f = leafFrame(kit, g, base, l[0], l[3], l[4])
      kit.extrude(f, monsteraOutline(l[5], l[5] * 0.95), 0.006, [0, 0, -0.003], l[6])
      kit.box(f, [0.014, l[5] * 0.82, 0.008], [0, 0.04, 0.016], C.vein, { r: 0.003, cast: false, outline: false })
      kit.box(f, [0.014, l[5] * 0.82, 0.008], [0, 0.04, -0.016], C.vein, { r: 0.003, cast: false, outline: false })
    })
  },

  // 小棕榈树：白色胖盆 + 海蓝波浪腰线 + 麻绳盆沿，盆面铺细沙；一节节的棕榈树干，
  // 顶上七片先扬起再垂下的锯齿长叶，叶下挂三颗小椰子
  beach: function (g, kit) {
    const B = BEACH
    kit.cyl(g, [0.17, 0.205, 0.34], [0, 0, 0], B.white, { seg: 28 })
    kit.cyl(g, [0.178, 0.186, 0.08], [0, 0.04, 0], B.sea, { seg: 28 })
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI
      const sub = kit.group(g, [Math.sin(a) * 0.184, 0.12, Math.cos(a) * 0.184], a)
      kit.sphere(sub, 0.04, [0, 0, 0], B.sea, { scale: [1, 1, 0.35], seg: 10, cast: false })
    }
    ring(kit, g, 0.205, 0.027, [0, 0.335, 0], B.rope)
    kit.cyl(g, [0.19, 0.19, 0.02], [0, 0.325, 0], B.sand, { seg: 24, cast: false })
    // 树干：一节节，微微歪
    const n = 5
    let prev = [0, 0.33, 0]
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const p = [0.05 * t * t, 0.33 + 0.52 * t, -0.02 * t * t]
      rod(kit, g, prev, p, 0.05 - 0.012 * t, i % 2 ? B.rattan : B.rope, { r2: 0.05 - 0.012 * (t + 0.15), seg: 10 })
      prev = p
    }
    const crown = prev
    kit.sphere(g, 0.05, crown, B.palm, { seg: 12 })
    ;[[0.04, 0.03], [-0.035, 0.035], [0.0, -0.045]].forEach(function (c) {
      kit.sphere(g, 0.034, [crown[0] + c[0], crown[1] - 0.04, crown[2] + c[1]], B.rattan, { seg: 10 })
    })
    const L = 0.43
    const W = 0.18
    for (let i = 0; i < 7; i++) {
      const yaw = 0.6 + (i / 7) * 2 * PI
      const up = i % 2 ? 0.55 : 0.8
      const yawG = kit.group(g, crown, yaw)
      const p1 = kit.group(yawG, [0, 0, 0])
      p1.rotation.z = up
      const c = i % 2 ? B.palmLight : B.palm
      const roll = { rot: [-PI / 2 + (i % 2 ? 0.2 : -0.2), 0, 0] }
      kit.extrude(p1, frondPart(L, W, 4, 0, 0.42), 0.005, [0, 0, 0], c, roll)
      const p2 = kit.group(p1, [L * 0.42, 0, 0])
      p2.rotation.z = -1.0
      kit.extrude(p2, frondPart(L, W, 6, 0.42, 1), 0.005, [0, 0, 0], c, roll)
    }
  },

  // 棉花糖花树：薄荷绿纸杯蛋糕盆（奶油竖纹、香芋盆沿、奶油“土”），奶油树干两道草莓粉箍、系香芋蝴蝶结，
  // 上下两团粉色绒球（中间露出树干，别像雪人；不用绿色疙瘩，免得像仙人掌），点缀黄油色/奶油色小花
  candy: function (g, kit) {
    const C = CANDY
    const rb = 0.17
    const rt = 0.225
    const h = 0.31
    kit.cyl(g, [rb, rt, h], [0, 0, 0], C.mint, { seg: 24 })
    const tilt = Math.atan2(rt - rb, h)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI
      const sub = kit.group(g, [Math.sin(a) * (rb + rt) / 2, 0, Math.cos(a) * (rb + rt) / 2], a)
      kit.box(sub, [0.03, h * 0.96, 0.02], [0, h * 0.02, 0.004], C.cream, { r: 0, rot: [tilt, 0, 0], cast: false })
    }
    ring(kit, g, rt + 0.005, 0.03, [0, h + 0.005, 0], C.lilac)
    kit.cyl(g, [rt - 0.01, rt - 0.01, 0.02], [0, h - 0.01, 0], C.cream, { seg: 24, cast: false })
    kit.cyl(g, [0.028, 0.028, 0.72], [0, h, 0], C.cream, { seg: 10 })
    ;[0.37, 0.875].forEach(function (y) { kit.cyl(g, [0.032, 0.032, 0.025], [0, y, 0], C.berry, { seg: 10, cast: false }) })
    // 蝴蝶结（朝前）
    const bz = 0.035
    const by = 0.4
    kit.sphere(g, 1, [-0.055, by, bz], C.lilac, { scale: [0.06, 0.035, 0.022], rot: [0, 0, 0.35], seg: 10 })
    kit.sphere(g, 1, [0.055, by, bz], C.lilac, { scale: [0.06, 0.035, 0.022], rot: [0, 0, -0.35], seg: 10 })
    kit.box(g, [0.022, 0.07, 0.012], [-0.022, by - 0.075, bz], C.lilac, { r: 0.005, rot: [0, 0, -0.35] })
    kit.box(g, [0.022, 0.07, 0.012], [0.022, by - 0.075, bz], C.lilac, { r: 0.005, rot: [0, 0, 0.35] })
    kit.sphere(g, 0.024, [0, by, bz + 0.006], C.lilac, { seg: 10 })
    // 两团毛球 + 小花
    fluffBall(kit, g, [0, 0.66, 0], 0.2, 9, [C.pink, C.rose, C.pink])
    fluffBall(kit, g, [0, 1.02, 0], 0.125, 7, [C.pink, C.pink, C.rose])
    const dots = [[0.66, 0.2, 0.4, 0.5], [0.66, 0.2, 1.5, 0.1], [0.66, 0.2, -0.6, -0.3], [0.66, 0.2, 2.6, 0.4], [0.66, 0.2, -2.0, 0.2], [1.02, 0.125, 0.7, 0.3], [1.02, 0.125, -1.0, 0.5], [1.02, 0.125, 2.4, 0.6], [1.02, 0.125, 0, 1.4]]
    dots.forEach(function (d, i) {
      const r = d[1] * 1.02
      const cy = Math.cos(d[3])
      kit.sphere(g, 0.027, [Math.sin(d[2]) * cy * r, d[0] + Math.sin(d[3]) * r, Math.cos(d[2]) * cy * r], i % 2 ? C.cream : C.butter, { seg: 6, cast: false })
    })
    // 绒球底下探出几片薄荷小叶子
    ;[[0.66, 0.2, 0.5], [0.66, 0.2, 2.6], [0.66, 0.2, -1.6], [1.02, 0.125, 1.4], [1.02, 0.125, -0.6]].forEach(function (l) {
      const f = kit.group(g, [Math.sin(l[2]) * l[1] * 0.8, l[0] - l[1] * 0.45, Math.cos(l[2]) * l[1] * 0.8], l[2] - PI / 2)
      kit.sphere(f, 1, [0.04, 0, 0], C.mint, { scale: [0.065, 0.016, 0.034], rot: [0, 0, -0.45], seg: 6, cast: false })
    })
  },
}

// ———————————————————————————— 墙饰 ————————————————————————————
const art = {
  // 编织挂毯：胡桃木挂杆（两头原木圆球）+ 挂绳，奶油色织布上是芥末黄太阳和陶土红/腮红粉两座小山，底下一排流苏
  cozy: function (g, kit) {
    const C = COZY
    const dy = 0.625
    rod(kit, g, [-0.42, dy + 0.01, 0.03], [0, 0.73, 0.014], 0.007, C.woodLight, { seg: 5, cast: false })
    rod(kit, g, [0.42, dy + 0.01, 0.03], [0, 0.73, 0.014], 0.007, C.woodLight, { seg: 5, cast: false })
    kit.sphere(g, 0.016, [0, 0.733, 0.016], C.walnut, { seg: 8 })
    kit.cyl(g, [0.021, 0.021, 0.92], [0, dy, 0.032], C.walnut, { rot: [0, 0, PI / 2], center: true, seg: 12 })
    kit.sphere(g, 0.036, [-0.47, dy, 0.037], C.woodLight, { seg: 14 })
    kit.sphere(g, 0.036, [0.47, dy, 0.037], C.woodLight, { seg: 14 })
    // 布 + 挂环
    kit.box(g, [0.74, 0.42, 0.02], [0, 0.185, 0.024], C.cream, { r: 0.01 })
    ;[-0.3, -0.15, 0, 0.15, 0.3].forEach(function (x) {
      kit.box(g, [0.05, 0.075, 0.058], [x, dy - 0.04, 0.032], C.cream, { r: 0.022 })
    })
    kit.box(g, [0.7, 0.022, 0.008], [0, 0.535, 0.036], C.terra, { r: 0.004, cast: false })
    kit.box(g, [0.7, 0.012, 0.008], [0, 0.51, 0.036], C.mustard, { r: 0.004, cast: false })
    // 太阳和山
    disc(kit, g, 0.07, 0.014, [0.15, 0.405, 0.038], C.mustard, { seg: 24, cast: false })
    const dome = function (w, hh) {
      const pts = [[-w / 2, 0], [w / 2, 0]]
      for (let i = 1; i < 16; i++) {
        const t = (PI * i) / 16
        pts.push([(w / 2) * Math.cos(t), hh * Math.sin(t)])
      }
      return pts
    }
    kit.extrude(g, dome(0.44, 0.2), 0.004, [-0.13, 0.22, 0.03], C.terra, { cast: false })
    kit.extrude(g, dome(0.38, 0.14), 0.004, [0.15, 0.22, 0.036], C.blush, { cast: false })
    // 流苏：粗粗一排、中间长两边短（V 字）
    for (let i = 0; i < 19; i++) {
      const x = -0.351 + (i * 0.702) / 18
      const len = 0.16 - Math.abs(x) * 0.27
      kit.box(g, [0.034, len, 0.016], [x, 0.2 - len, 0.024], i % 3 === 1 ? C.woodLight : C.cream, { r: 0.008, cast: false })
    }
  },

  // 海景椭圆挂画：藤编椭圆框 + 白色内圈，里面天空、太阳、白云，海浪 + 一道白浪花 + 沙滩，海上一条小帆船
  beach: function (g, kit) {
    const B = BEACH
    const cy = 0.37
    const sy = 0.74
    kit.torus(g, 0.46, 0.04, [0, cy, 0.04], B.rattan, { scale: [1, sy, 1] })
    kit.torus(g, 0.42, 0.012, [0, cy, 0.05], B.white, { scale: [1, sy * 0.99, 1], cast: false })
    const a = 0.44
    const b = 0.31
    disc(kit, g, a, 0.02, [0, cy, 0.012], B.sky, { scale: [1, 1, b / a], seg: 32, cast: false })
    disc(kit, g, 0.065, 0.012, [0.2, cy + 0.14, 0.03], B.sun, { seg: 20, cast: false })
    ;[[-0.2, 0.15, 0.045], [-0.14, 0.16, 0.055], [-0.08, 0.15, 0.04]].forEach(function (c) {
      kit.sphere(g, c[2], [c[0], cy + c[1], 0.03], B.white, { scale: [1.3, 0.8, 0.3], seg: 12, cast: false })
    })
    kit.extrude(g, seaPatch(a, b, 0.02, 0.022, 3), 0.003, [0, cy, 0.035], B.sea, { cast: false })
    kit.extrude(g, seaPatch(a, b, -0.12, 0.018, 4), 0.003, [0, cy, 0.04], B.white, { cast: false })
    kit.extrude(g, seaPatch(a, b, -0.16, 0.014, 4), 0.003, [0, cy, 0.045], B.sand, { cast: false })
    // 小帆船
    const bx = -0.05
    const by = cy
    kit.extrude(g, [[-0.075, 0.02], [0.075, 0.02], [0.05, -0.02], [-0.05, -0.02]], 0.003, [bx, by, 0.055], B.coral, { cast: false })
    kit.box(g, [0.01, 0.14, 0.006], [bx, by + 0.02, 0.06], B.rattan, { r: 0.003, cast: false, outline: false })
    kit.extrude(g, [[0.012, 0.045], [0.08, 0.045], [0.012, 0.15]], 0.003, [bx, by, 0.055], B.white, { cast: false })
    kit.extrude(g, [[-0.012, 0.06], [-0.012, 0.14], [-0.06, 0.06]], 0.003, [bx, by, 0.055], B.white, { cast: false })
  },

  // 糖果彩虹：四道圆滚滚的彩虹（最外圈粉色带花边、缀糖珠），两头白云，云下各垂两颗小爱心
  candy: function (g, kit) {
    const C = CANDY
    const cy = 0.27
    const bands = [[0.35, 0.44, C.pink, 8], [0.27, 0.35, C.butter, 0], [0.19, 0.27, C.mint, 0], [0.12, 0.19, C.lilac, 0]]
    bands.forEach(function (bd, i) {
      kit.extrude(g, archBand(bd[0] + 0.006, bd[1] - 0.006, bd[3]), 0.016, [0, cy, 0.016 + i * 0.002], bd[2])
    })
    // 粉带上的糖珠
    for (let i = 0; i < 5; i++) {
      const t = 0.3 + (i * (PI - 0.6)) / 4
      kit.sphere(g, 0.016, [Math.cos(t) * 0.385, cy + Math.sin(t) * 0.385, 0.05], C.cream, { seg: 8, cast: false })
    }
    // 云
    ;[-1, 1].forEach(function (s) {
      const x = s * 0.34
      ;[[0, 0.02, 0.085], [s * 0.09, -0.01, 0.065], [-s * 0.09, -0.015, 0.06], [s * 0.03, 0.08, 0.06]].forEach(function (c) {
        kit.sphere(g, c[2], [x + c[0], cy + c[1], 0.042], C.white, { scale: [1.15, 0.9, 0.42], seg: 14 })
      })
      // 云下两颗小爱心
      ;[[-0.05, 0.1, C.berry], [0.05, 0.06, C.lilac]].forEach(function (h) {
        const hx = x + h[0]
        kit.cyl(g, [0.004, 0.004, cy - 0.06 - h[1]], [hx, h[1] + 0.02, 0.03], C.cream, { seg: 5, cast: false, outline: false })
        kit.extrude(g, heartOutline(0.04), 0.008, [hx, h[1], 0.024], h[2], { cast: false })
      })
    })
  },
}

module.exports = { lamp: lamp, plant: plant, art: art }
