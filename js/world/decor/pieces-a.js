// 客厅换装家具（A 组）：沙发 / 茶几 / 地毯，每种三款——cozy 温馨原木、beach 海边清新、candy 甜品糖果。
// 每个函数 (g, kit) 往 g 里搭一件，单位≈米，以自身为原点：x 右、y 上、z 朝玩家，地面 y=0，靠背朝 -z。
// 只用 kit 的积木；每件 ≤6000 三角面、≤7 种颜色。别做成物品的样子（杯子、书、篮子、毛巾、贝壳……）。
// 尺寸：沙发 ≈2.0×0.85×0.9（坐面 ≈0.5）；茶几 ≈1.2×0.65，台面 0.42；地毯 ≈2.6×1.8，高 ≤0.03。
const PI = Math.PI

// 椭圆薄片（地毯花样）：比 kit.plane 段数少。pos=底面中心；o.rim 在下面垫一圈墨色边（同 kit.plane 的做法）。
// 同色片互相叠时顶面错开零点几毫米（花边圈比中心低），不然侧壁会在顶面上透出细线。
function disc(g, kit, rx, rz, pos, t, color, o) {
  const opt = o || {}
  const seg = opt.seg || 16
  if (opt.rim) {
    const w = rx + 0.02
    kit.cyl(g, [w, w, t - 0.002], pos, kit.pal.ink, { seg: seg, scale: [1, 1, (rz + 0.02) / w], cast: false, outline: false })
  }
  return kit.cyl(g, [rx, rx, t], pos, color, { seg: seg, scale: [1, 1, rz / rx], cast: false, outline: false })
}

// 沿椭圆 (a,b) 均匀摆 n 个东西：fn(x, z, 角度, i)
function ring(n, a, b, fn, shift) {
  for (let i = 0; i < n; i++) {
    const t = ((i + (shift || 0)) / n) * PI * 2
    fn(Math.cos(t) * a, Math.sin(t) * b, t, i)
  }
}

// ================= 沙发 =================

// 温馨原木：外露的原木底框 + 木扶手 + 木靠板，燕麦奶油色大坐垫，陶土/珊瑚/芥末黄抱枕，四只锥形木脚。
function sofaCozy(g, kit) {
  const woodL = '#F2CB8E'
  const wood = '#E2A862'
  const woodD = '#B9773C'
  const cream = '#F7EBDD'
  const terra = '#E0785A'
  const coral = '#FF9A80'
  const mustard = '#F6C35B'
  ;[[-0.86, -0.3], [0.86, -0.3], [-0.86, 0.3], [0.86, 0.3]].forEach(function (p) {
    kit.cyl(g, [0.035, 0.05, 0.12], [p[0], 0, p[1]], woodD, { seg: 10 })
  })
  kit.box(g, [2.0, 0.13, 0.84], [0, 0.1, 0], wood, { r: 0.045 })
  kit.box(g, [1.76, 0.6, 0.1], [0, 0.2, -0.37], wood, { r: 0.04 })
  kit.box(g, [1.8, 0.05, 0.13], [0, 0.78, -0.37], woodL, { r: 0.02 })
  ;[-1, 1].forEach(function (s) {
    kit.box(g, [0.14, 0.46, 0.82], [s * 0.93, 0.18, 0], wood, { r: 0.05 })
    kit.box(g, [0.18, 0.06, 0.85], [s * 0.93, 0.62, 0], woodL, { r: 0.028 })
    kit.box(g, [0.85, 0.26, 0.68], [s * 0.43, 0.23, 0.06], cream, { r: 0.08 })
    kit.box(g, [0.83, 0.46, 0.2], [s * 0.43, 0.42, -0.25], cream, { r: 0.09, rot: [-0.14, 0, 0] })
  })
  kit.box(g, [0.42, 0.4, 0.13], [-0.52, 0.45, -0.1], terra, { r: 0.07, rot: [-0.26, 0.22, 0.08] })
  kit.box(g, [0.36, 0.34, 0.12], [0.58, 0.45, -0.1], mustard, { r: 0.065, rot: [-0.26, -0.2, -0.08] })
  kit.box(g, [0.5, 0.2, 0.12], [0.06, 0.47, -0.12], coral, { r: 0.06, rot: [-0.22, 0, 0] })
}

// 海边清新：白漆木框 + 三条横板镂空靠背（透得见墙），藤编扶手板和藤编底座，
// 白底海蓝竖条坐垫，天蓝靠垫配藏青横条，一根太阳黄圆筒枕。
function sofaBeach(g, kit) {
  const white = '#FFFFFF'
  const sea = '#4FC3EA'
  const seaL = '#BDEBF7'
  const navy = '#3F6FC0'
  const rattan = '#E4B46E'
  const rattanD = '#B98242'
  const sun = '#FFD45C'
  ;[-1, 1].forEach(function (s) {
    kit.box(g, [0.1, 0.64, 0.1], [s * 0.95, 0, 0.37], white, { r: 0.03 })
    kit.box(g, [0.1, 0.9, 0.1], [s * 0.95, 0, -0.37], white, { r: 0.03 })
    kit.box(g, [0.14, 0.06, 0.86], [s * 0.95, 0.62, 0.005], white, { r: 0.025 })
    kit.box(g, [0.05, 0.4, 0.66], [s * 0.95, 0.2, 0], rattan, { r: 0.015 })
    ;[0.3, 0.4, 0.5].forEach(function (y) {
      kit.box(g, [0.058, 0.014, 0.64], [s * 0.95, y, 0], rattanD, { r: 0, outline: false, cast: false })
    })
  })
  kit.box(g, [1.8, 0.2, 0.78], [0, 0.1, 0], rattan, { r: 0.04 })
  ;[0.155, 0.2, 0.245].forEach(function (y) {
    kit.box(g, [1.74, 0.014, 0.784], [0, y, 0], rattanD, { r: 0, outline: false, cast: false })
  })
  ;[0.44, 0.6].forEach(function (y) {
    kit.box(g, [1.82, 0.1, 0.05], [0, y, -0.385], white, { r: 0.02 })
  })
  kit.box(g, [2.0, 0.08, 0.12], [0, 0.8, -0.37], white, { r: 0.03 })
  // 坐垫：白底，竖条纹像沙滩椅布
  kit.box(g, [1.78, 0.18, 0.72], [0, 0.3, 0.03], white, { r: 0.06 })
  ;[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].forEach(function (x) {
    kit.box(g, [0.12, 0.186, 0.726], [x, 0.297, 0.03], sea, { r: 0.03, outline: false })
  })
  // 两个靠垫：往后靠（整组绕 x 转），横两道藏青条
  ;[-0.44, 0.44].forEach(function (x) {
    const c = kit.group(g, [x, 0.46, -0.27])
    c.rotation.x = -0.16
    kit.box(c, [0.82, 0.4, 0.15], [0, 0, 0], seaL, { r: 0.06 })
    ;[0.13, 0.25].forEach(function (y) {
      kit.box(c, [0.7, 0.05, 0.156], [0, y, 0], navy, { r: 0.02, outline: false })
    })
  })
  kit.cyl(g, [0.095, 0.095, 0.4], [-0.6, 0.575, -0.04], sun, { rot: [0, 0.25, PI / 2], center: true, seg: 16 })
  kit.cyl(g, [0.1, 0.1, 0.04], [-0.6, 0.575, -0.04], white, { rot: [0, 0.25, PI / 2], center: true, seg: 16, outline: false })
}

// 甜品糖果：圆鼓鼓的草莓粉沙发，靠背顶是四个半圆“云朵”波浪边，棉花糖扶手顶一排奶油裱花，
// 薄荷坐垫，奶黄小圆球脚，一个爱心抱枕 + 一个香芋马卡龙抱枕。
function sofaCandy(g, kit) {
  const pink = '#FFB8CC'
  const pinkD = '#FF8DB0'
  const mint = '#A6EBCF'
  const lilac = '#CDB8FF'
  const butter = '#FFE48A'
  const cream = '#FFF7EC'
  ;[[-0.8, -0.27], [0.8, -0.27], [-0.8, 0.27], [0.8, 0.27]].forEach(function (p) {
    kit.sphere(g, 0.075, [p[0], 0.0675, p[1]], butter, { seg: 12, scale: [1, 0.9, 1] })
  })
  kit.box(g, [1.9, 0.3, 0.8], [0, 0.1, 0.01], pink, { r: 0.13 })
  kit.box(g, [1.84, 0.36, 0.22], [0, 0.36, -0.3], pink, { r: 0.1 })
  ;[-0.69, -0.23, 0.23, 0.69].forEach(function (x) {
    kit.cyl(g, [0.235, 0.235, 0.22], [x, 0.66, -0.3], pink, { rot: [PI / 2, 0, 0], center: true, seg: 24 })
  })
  kit.box(g, [1.44, 0.14, 0.6], [0, 0.36, 0.07], mint, { r: 0.065 })
  ;[-1, 1].forEach(function (s) {
    kit.box(g, [0.28, 0.5, 0.82], [s * 0.82, 0.12, 0.01], pinkD, { r: 0.13 })
    ;[-0.27, -0.09, 0.09, 0.27].forEach(function (z) {
      kit.sphere(g, 0.065, [s * 0.82, 0.61, z + 0.02], cream, { seg: 10, scale: [1, 0.75, 1] })
    })
  })
  // 奶油裱花：坐垫前沿一排小奶油点
  for (let i = 0; i < 7; i++) {
    kit.sphere(g, 0.032, [-0.6 + i * 0.2, 0.36, 0.415], cream, { seg: 8 })
  }
  // 爱心抱枕（挤出的心形，往后靠）
  const heart = []
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * PI * 2
    const x = Math.pow(Math.sin(t), 3)
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16
    heart.push([x * 0.19, y * 0.19])
  }
  heart.reverse()
  kit.extrude(g, heart, 0.07, [-0.45, 0.68, -0.2], pinkD, { rot: [-0.25, 0.15, 0] })
  // 马卡龙抱枕：两片壳 + 奶油夹心，立着往后靠
  const m = kit.group(g, [0.5, 0.69, -0.14], -0.45)
  m.rotation.x = -0.25
  kit.sphere(m, 1, [0, 0, -0.055], lilac, { scale: [0.19, 0.19, 0.065], seg: 16 })
  kit.sphere(m, 1, [0, 0, 0.055], lilac, { scale: [0.19, 0.19, 0.065], seg: 16 })
  kit.cyl(m, [0.175, 0.175, 0.06], [0, 0, 0], cream, { rot: [PI / 2, 0, 0], center: true, seg: 16 })
}

// ================= 茶几 =================

// 温馨原木：厚实原木台面（两道木缝）+ 深色裙边、四条锥形木腿、下层隔板，台面横搭一条陶土色桌旗。
function tableCozy(g, kit) {
  const woodL = '#F2CB8E'
  const wood = '#E2A862'
  const woodD = '#B9773C'
  const terra = '#E0785A'
  const cream = '#F7EBDD'
  ;[[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.22], [0.5, 0.22]].forEach(function (p) {
    kit.cyl(g, [0.035, 0.05, 0.3], [p[0], 0, p[1]], woodD, { seg: 10 })
  })
  kit.box(g, [1.04, 0.035, 0.5], [0, 0.1, 0], wood, { r: 0.015 })
  kit.box(g, [1.1, 0.08, 0.56], [0, 0.27, 0], woodD, { r: 0.025 })
  kit.box(g, [1.2, 0.07, 0.65], [0, 0.35, 0], woodL, { r: 0.03 })
  ;[-0.108, 0.108].forEach(function (z) {
    kit.box(g, [1.12, 0.004, 0.01], [0, 0.418, z], wood, { r: 0, outline: false, cast: false })
  })
  // 桌旗：台面上一条 + 前后两头垂下来，两端一道奶油边
  kit.box(g, [0.32, 0.008, 0.66], [-0.22, 0.418, 0], terra, { r: 0.003, outline: false, cast: false })
  ;[-1, 1].forEach(function (s) {
    kit.box(g, [0.32, 0.09, 0.008], [-0.22, 0.335, s * 0.329], terra, { r: 0.003, outline: false, cast: false })
    kit.box(g, [0.322, 0.018, 0.01], [-0.22, 0.345, s * 0.329], cream, { r: 0, outline: false, cast: false })
  })
}

// 海边清新：一块冲浪板当台面（白板身 + 海蓝/藏青横条 + 中线），架在两副浮木交叉腿上，
// 交叉处缠麻绳，中间一根浮木横撑。
function tableBeach(g, kit) {
  const white = '#FFFFFF'
  const sea = '#4FC3EA'
  const navy = '#3F6FC0'
  const drift = '#EBD6B2'
  const driftD = '#CFAA7C'
  const rope = '#EED7A6'
  const lean = PI / 4
  ;[-0.33, 0.33].forEach(function (x) {
    ;[lean, -lean].forEach(function (a) {
      kit.cyl(g, [0.038, 0.038, 0.44], [x, 0.185, 0], drift, { rot: [a, 0, 0], center: true, seg: 10 })
    })
    kit.cyl(g, [0.05, 0.05, 0.1], [x, 0.185, 0], rope, { rot: [0, 0, PI / 2], center: true, seg: 12 })
  })
  kit.cyl(g, [0.026, 0.026, 0.62], [0, 0.185, 0], driftD, { rot: [0, 0, PI / 2], center: true, seg: 10 })
  // 板形：尾巴方圆、头尖圆；挤出后躺平，上表面正好 0.42
  const L = 0.585
  const hw = function (u) {
    return u > 0.45 ? 0.29 * Math.pow(Math.max(0, 1 - Math.pow((u - 0.45) / 0.55, 2)), 0.6)
      : 0.29 * Math.sqrt(1 - Math.pow((0.45 - u) / 0.45, 2) * 0.6)
  }
  const pts = []
  const N = 32
  for (let i = 0; i <= N; i++) pts.push([-L + (2 * L * i) / N, -hw(i / N)])
  for (let i = N - 1; i >= 0; i--) pts.push([-L + (2 * L * i) / N, hw(i / N)])
  kit.extrude(g, pts, 0.05, [0, 0.355, 0], white, { rot: [-PI / 2, 0, 0] })
  const band = function (x, w, color) {
    const half = hw((x + L) / (2 * L)) - 0.02
    kit.box(g, [w, 0.006, half * 2], [x, 0.417, 0], color, { r: 0, outline: false, cast: false })
  }
  band(0.2, 0.1, sea)
  band(0.31, 0.04, navy)
  band(-0.38, 0.04, sea)
  kit.box(g, [1.02, 0.006, 0.012], [-0.03, 0.418, 0], driftD, { r: 0, outline: false, cast: false })
}

// 甜品糖果：椭圆奶黄蛋糕胚 + 草莓粉糖霜台面，边上一圈往下滴的糖霜和奶油小点，
// 四条薄荷/香芋相间的糖果旋柱腿。
function tableCandy(g, kit) {
  const pink = '#FFB8CC'
  const mint = '#A6EBCF'
  const lilac = '#CDB8FF'
  const butter = '#FFE48A'
  const cream = '#FFF7EC'
  const leg = [[0, 0], [0.065, 0.005], [0.075, 0.035], [0.05, 0.09], [0.042, 0.15], [0.055, 0.21], [0.06, 0.24], [0, 0.26]]
  ;[[-0.38, -0.13], [0.38, -0.13], [-0.38, 0.13], [0.38, 0.13]].forEach(function (p, i) {
    kit.lathe(g, leg, [p[0], 0, p[1]], i === 0 || i === 3 ? mint : lilac, { seg: 12 })
  })
  const A = 0.58
  const ZS = 0.315 / A
  kit.cyl(g, [0.55, 0.55, 0.13], [0, 0.245, 0], butter, { seg: 32, scale: [1, 1, ZS] })
  kit.cyl(g, [A, A, 0.05], [0, 0.37, 0], pink, { seg: 32, scale: [1, 1, ZS] })
  // 糖霜往下滴：贴着台面边缘，长短交替，扁的一面朝外
  ring(20, A - 0.005, (A - 0.005) * ZS, function (x, z, t, i) {
    const len = i % 2 ? 1.5 : 2.1
    kit.sphere(g, 0.042, [x, 0.375 - 0.042 * len * 0.6, z], pink, {
      seg: 8, scale: [1, len, 0.6], rot: [0, Math.atan2(Math.cos(t) / A, Math.sin(t) / (A * ZS)), 0], outline: false,
    })
  }, 0.5)
  ring(16, 0.49, 0.49 * ZS, function (x, z, t, i) {
    kit.sphere(g, 0.026, [x, 0.42, z], i % 2 ? cream : butter, { seg: 8, scale: [1, 0.8, 1] })
  })
}

// ================= 地毯 =================

// 温馨原木：长方形基里姆毯——陶土宽边、奶油色底，长边一排陶土锯齿，中间珊瑚长菱形套奶油菱形、芥末菱心，
// 两侧芥末小菱形，左右两头奶油流苏。
function rugCozy(g, kit) {
  const terra = '#E0785A'
  const cream = '#F7EBDD'
  const coral = '#FF9A80'
  const mustard = '#F6C35B'
  const woodD = '#B9773C'
  const flat = { r: 0, outline: false, cast: false }
  kit.plane(g, [2.36, 1.8], [0, 0.002, 0], terra, { r: 0.05, thick: 0.008 })
  kit.plane(g, [2.06, 1.5], [0, 0.009, 0], cream, { r: 0.03, thick: 0.008 })
  // 锯齿：平躺的小三角，尖朝毯子中间
  const tri = [[-0.07, 0], [0.07, 0], [0, 0.11]]
  for (let i = 0; i < 12; i++) {
    const x = -0.935 + i * 0.17
    kit.extrude(g, tri, 0.007, [x, 0.016, -0.745], terra, { bevel: false, rot: [-PI / 2, 0, PI], outline: false, cast: false })
    kit.extrude(g, tri, 0.007, [x, 0.016, 0.745], terra, { bevel: false, rot: [-PI / 2, 0, 0], outline: false, cast: false })
  }
  // 中间长菱形：方块转 45° 再沿 x 拉长
  const mid = kit.group(g, [0, 0, 0])
  mid.scale.set(1.7, 1, 1)
  kit.plane(mid, [0.56, 0.56], [0, 0.016, 0], coral, { rot: PI / 4, thick: 0.007 })
  kit.plane(mid, [0.3, 0.3], [0, 0.022, 0], cream, { rot: PI / 4, thick: 0.007 })
  kit.box(mid, [0.1, 0.006, 0.1], [0, 0.024, 0], mustard, Object.assign({ rot: PI / 4 }, flat))
  ;[-0.84, 0.84].forEach(function (x) {
    kit.plane(g, [0.2, 0.2], [x, 0.016, 0], mustard, { rot: PI / 4, thick: 0.007 })
    kit.box(g, [0.06, 0.006, 0.06], [x, 0.022, 0], woodD, Object.assign({ rot: PI / 4 }, flat))
  })
  ;[-1, 1].forEach(function (s) {
    for (let i = 0; i < 17; i++) {
      kit.box(g, [0.14, 0.006, 0.028], [s * 1.23, 0.002, -0.8 + i * 0.1], cream, flat)
    }
  })
}

// 海边清新：椭圆麻编毯——沙色外圈压一道藤色编绳，海蓝宽边，白色浪花圈（花边是一个个浪头），
// 中间浅天蓝，绕一圈藏青虚线针脚。
function rugBeach(g, kit) {
  const rope = '#EED7A6'
  const rattan = '#E4B46E'
  const sea = '#4FC3EA'
  const white = '#FFFFFF'
  const seaL = '#BDEBF7'
  const navy = '#3F6FC0'
  disc(g, kit, 1.3, 0.9, [0, 0.002, 0], 0.008, rope, { rim: true, seg: 40 })
  kit.torus(g, 1.0, 0.03, [0, 0.009, 0], rattan, { rot: [PI / 2, 0, 0], scale: [1.19, 0.81, 0.12], cast: false, outline: false })
  disc(g, kit, 1.1, 0.72, [0, 0.009, 0], 0.008, sea, { rim: true, seg: 40 })
  disc(g, kit, 0.86, 0.52, [0, 0.016, 0], 0.008, white, { rim: true, seg: 32 })
  ring(18, 0.86, 0.52, function (x, z) {
    disc(g, kit, 0.1, 0.1, [x, 0.016, z], 0.0076, white, { rim: true, seg: 12 })
  })
  disc(g, kit, 0.7, 0.38, [0, 0.022, 0], 0.004, seaL, { seg: 32 })
  ring(22, 0.56, 0.28, function (x, z, t) {
    kit.box(g, [0.07, 0.005, 0.022], [x, 0.025, z], navy, { r: 0, rot: Math.atan2(0.28 * Math.cos(t), 0.56 * Math.sin(t)), outline: false, cast: false })
  })
}

// 甜品糖果：一朵花边云朵毯——草莓粉大波浪边，里面一圈奶油小波浪，薄荷芯，撒奶黄/香芋/粉色圆点。
function rugCandy(g, kit) {
  const pink = '#FFB8CC'
  const pinkD = '#FF8DB0'
  const cream = '#FFF7EC'
  const mint = '#A6EBCF'
  const lilac = '#CDB8FF'
  const butter = '#FFE48A'
  disc(g, kit, 1.12, 0.72, [0, 0.002, 0], 0.008, pink, { rim: true, seg: 36 })
  ring(16, 1.1, 0.7, function (x, z, t, i) {
    disc(g, kit, 0.2, 0.2, [x, 0.002, z], i % 2 ? 0.0076 : 0.0072, pink, { rim: true, seg: 16 })
  })
  disc(g, kit, 0.88, 0.52, [0, 0.009, 0], 0.008, cream, { rim: true, seg: 32 })
  ring(14, 0.86, 0.5, function (x, z) {
    disc(g, kit, 0.12, 0.12, [x, 0.009, z], 0.0076, cream, { rim: true, seg: 14 })
  }, 0.5)
  disc(g, kit, 0.6, 0.32, [0, 0.016, 0], 0.008, mint, { rim: true, seg: 32 })
  const dots = [butter, lilac, pinkD]
  ring(14, 0.76, 0.42, function (x, z, t, i) {
    disc(g, kit, 0.05, 0.05, [x, 0.016, z], 0.006, dots[i % 3], { seg: 12 })
  }, 0.25)
  ;[[-0.3, -0.06, 0], [0.02, 0.1, 1], [0.32, -0.05, 2], [-0.08, -0.14, 1]].forEach(function (d) {
    disc(g, kit, 0.045, 0.045, [d[0], 0.023, d[1]], 0.006, d[2] === 0 ? cream : dots[d[2]], { seg: 12 })
  })
}

module.exports = {
  sofa: { cozy: sofaCozy, beach: sofaBeach, candy: sofaCandy },
  table: { cozy: tableCozy, beach: tableBeach, candy: tableCandy },
  rug: { cozy: rugCozy, beach: rugBeach, candy: rugCandy },
}
