// 客厅组物品 3D 模型：台灯 闹钟 蜡烛 手电 遥控 雨伞 音箱 灯泡 地球仪 相框 花瓶 书本 报纸
// 写法同 index.js：单位米，最长边约 0.3，底面贴 y=0，水平居中，正面朝 +z。
const P = Math.PI

// 两点之间连一根圆棍（灯臂、花茎、伞柄弯钩）
function link(g, kit, a, b, r, color, o) {
  const V = kit.THREE.Vector3
  const d = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const m = kit.cyl(g, [r, r, d.length()], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color, Object.assign({ center: true, seg: 12 }, o))
  m.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
  return m
}
// 折线连成弯管，拐点补小球让弯处圆滑
function tube(g, kit, pts, r, color, o) {
  for (let i = 0; i < pts.length - 1; i++) link(g, kit, pts[i], pts[i + 1], r, color, o)
  for (let i = 1; i < pts.length - 1; i++) kit.sphere(g, r, pts[i], color, Object.assign({ seg: 12 }, o))
}
// 让网格的某根本地轴（默认 +z）指向 dir
function aim(kit, m, dir, axis) {
  const V = kit.THREE.Vector3
  const a = axis || [0, 0, 1]
  m.quaternion.setFromUnitVectors(new V(a[0], a[1], a[2]), new V(dir[0], dir[1], dir[2]).normalize())
  return m
}
// 小花：一圈椭圆花瓣 + 花心，花面朝 n
function flower(g, kit, c, n, petal, center, k, pr) {
  const f = kit.group(g, c)
  aim(kit, f, n)
  for (let i = 0; i < k; i++) {
    const a = (i / k) * 2 * P
    kit.sphere(f, pr, [Math.cos(a) * pr * 1.3, Math.sin(a) * pr * 1.3, 0], petal, { scale: [0.62, 1, 0.32], rot: [0, 0, a - P / 2], seg: 10 })
  }
  kit.sphere(f, pr * 0.85, [0, 0, pr * 0.2], center, { scale: [1, 1, 0.55], seg: 14 })
}

// 稀疏的轮廓点连成顺滑曲线：旋转体的侧影才圆润，不然是一段段折线（灯泡、花瓶看着像多边形）
function smooth(kit, pts, n) {
  const V = kit.THREE.Vector3
  const c = new kit.THREE.CatmullRomCurve3(pts.map(function (p) { return new V(p[0], p[1], 0) }), false, 'centripetal')
  return c.getPoints(n || 24).map(function (v) { return [Math.max(0.001, +v.x.toFixed(4)), +v.y.toFixed(4)] })
}
// 旋转体表面上的一点和朝外的法线（贴高光、花纹用）：prof=轮廓（高度递增的那一段），y=高度，az=方位角（0 朝 +z，正的往 +x 转）
function onLathe(prof, y, az) {
  let i = 1
  while (i < prof.length - 1 && prof[i][1] < y) i++
  const a = prof[i - 1]
  const b = prof[i]
  const dr = b[0] - a[0]
  const dy = b[1] - a[1]
  const r = a[0] + (dr * (y - a[1])) / (dy || 1)
  const L = Math.hypot(dr, dy)
  return { p: [r * Math.sin(az), y, r * Math.cos(az)], n: [(dy / L) * Math.sin(az), -dr / L, (dy / L) * Math.cos(az)] }
}

module.exports = {
  // 台灯：珊瑚红圆鼓底座（带黄开关）+ 浅蓝两节粗灯臂 + 黄色关节 + 红色喇叭灯罩；灯臂侧着摆（看得出两节折臂），
  // 灯头朝镜头这边扭过来，罩口斜着朝前下方，看得见罩里的奶黄内衬和亮着的灯泡
  lamp: function (root, kit) {
    const g = kit.group(root, [0.007, 0, -0.019])
    const red = '#F25A5A'
    const arm = '#B8D4EE'
    const joint = '#FFC93C'
    const navy = '#5B6FB5'
    const glow = { emissive: '#FFE680', emissiveIntensity: 0.6 }
    const bx = -0.035
    kit.lathe(g, [[0.001, 0]].concat(smooth(kit, [[0.074, 0], [0.086, 0.008], [0.085, 0.022], [0.068, 0.034], [0.036, 0.042], [0.001, 0.045]], 10)), [bx, 0, 0], red, { seg: 32, double: false })
    kit.cyl(g, [0.014, 0.012, 0.014], [bx + 0.05, 0.03, 0.03], joint, { seg: 14 }) // 开关
    kit.sphere(g, 0.025, [bx, 0.056, 0], navy, { seg: 18 }) // 肩关节
    const sh = [bx, 0.056, 0]
    const el = [-0.105, 0.172, 0]
    const hd = [-0.005, 0.25, 0]
    link(g, kit, sh, el, 0.014, arm, { seg: 14 })
    link(g, kit, el, hd, 0.013, arm, { seg: 14 })
    ;[el, hd].forEach(function (p) {
      kit.cyl(g, [0.023, 0.023, 0.044], p, joint, { rot: [P / 2, 0, 0], center: true, seg: 20 })
      kit.cyl(g, [0.01, 0.01, 0.05], p, '#FFF1B8', { rot: [P / 2, 0, 0], center: true, seg: 12, outline: false })
    })
    // 灯罩：罩顶接在上关节，喇叭口朝右前下方；罩口一圈黄边，里面奶黄内衬 + 亮灯泡
    const s = kit.group(g, [0.045, 0.217, 0.07])
    aim(kit, s, [-0.55, 0.36, -0.76], [0, 1, 0])
    const shade = smooth(kit, [[0.082, 0], [0.079, 0.014], [0.066, 0.04], [0.046, 0.066], [0.03, 0.084], [0.018, 0.096]], 10)
    kit.lathe(s, shade.concat([[0.001, 0.101]]), [0, 0, 0], red, { seg: 32 })
    kit.lathe(s, shade.map(function (q) { return [Math.max(0.001, q[0] - 0.005), q[1] + 0.002] }).concat([[0.001, 0.094]]), [0, 0, 0], '#FFF2A8', Object.assign({ seg: 24, outline: false }, glow))
    kit.torus(s, 0.08, 0.0065, [0, 0.001, 0], joint, { rot: [P / 2, 0, 0], outline: false })
    kit.sphere(s, 0.032, [0, 0.036, 0], '#FFFBE6', { seg: 20, outline: false, emissive: '#FFF4C0', emissiveIntensity: 0.9 })
    kit.sphere(s, 0.016, [0, 0.1, 0], red, { seg: 12 })
  },

  // 闹钟：立着的圆钟，奶白表盘 10:10，两个橙色铃铛、粉色提手、橙色小脚、两侧棕色旋钮
  clock: function (g, kit) {
    const body = '#FFDCA8'
    const orange = '#FF8A3D'
    const cy = 0.13
    // 圆鼓鼓的钟身：一条旋转轮廓做出圆润的前后边沿，前面凸起一圈表圈
    const b0 = kit.group(g, [0, cy, 0])
    b0.rotation.x = P / 2
    kit.lathe(b0, [[0.001, -0.036], [0.086, -0.036], [0.097, -0.031], [0.101, -0.02], [0.101, 0.018], [0.098, 0.03], [0.092, 0.038], [0.084, 0.04], [0.08, 0.034], [0.001, 0.034]], [0, 0, 0], body, { seg: 40, double: false })
    kit.cyl(g, [0.081, 0.081, 0.004], [0, cy, 0.035], '#FFFBF2', { rot: [P / 2, 0, 0], center: true, seg: 40, outline: false, emissive: '#FFF1D6', emissiveIntensity: 0.3 })
    for (let i = 0; i < 12; i++) {
      const a = (i * P) / 6
      if (i % 3 === 0) kit.sphere(g, 0.008, [Math.sin(a) * 0.064, cy + Math.cos(a) * 0.064, 0.037], orange, { scale: [1, 1, 0.6], seg: 10, outline: false })
      else kit.box(g, [0.004, 0.011, 0.003], [Math.sin(a) * 0.066, cy + Math.cos(a) * 0.066, 0.038], '#E9B98A', { r: 0.001, center: true, rot: [0, 0, -a], outline: false })
    }
    // 指针：时针指 10、分针指 2，秒针橙色
    function hand(len, w, a, color, z) {
      kit.box(g, [w, len, 0.004], [Math.sin(a) * len * 0.4, cy + Math.cos(a) * len * 0.4, z], color, { r: 0.002, center: true, rot: [0, 0, -a], outline: false })
    }
    hand(0.05, 0.011, (305 * P) / 180, kit.pal.ink, 0.039)
    hand(0.07, 0.008, (60 * P) / 180, kit.pal.ink, 0.041)
    hand(0.07, 0.003, (170 * P) / 180, orange, 0.043)
    kit.sphere(g, 0.009, [0, cy, 0.044], orange, { scale: [1, 1, 0.6], seg: 12, outline: false })
    ;[-1, 1].forEach(function (s) {
      const b = kit.group(g, [s * 0.0624, 0.2132, -0.006])
      b.rotation.z = -s * 0.6
      kit.cyl(b, [0.009, 0.009, 0.02], [0, -0.014, 0], orange, { seg: 12 })
      kit.lathe(b, [[0.001, 0], [0.046, 0], [0.047, 0.006], [0.042, 0.024], [0.028, 0.038], [0.012, 0.044], [0.001, 0.045]], [0, 0.002, 0], orange, { seg: 28, double: false })
      kit.lathe(b, [[0.0475, 0.004], [0.0478, 0.008], [0.0462, 0.012]], [0, 0.002, 0], '#FFB070', { seg: 28, outline: false })
      kit.sphere(b, 0.009, [0, 0.051, 0], orange, { seg: 12 })
      kit.sphere(g, 0.024, [s * 0.058, 0.03, 0], orange, { scale: [1, 1.25, 1], rot: [0, 0, s * 0.35], seg: 16 })
      kit.cyl(g, [0.013, 0.013, 0.02], [s * 0.105, cy, 0], '#8C5A2B', { rot: [0, 0, P / 2], center: true, seg: 16 })
    })
    kit.torus(g, 0.028, 0.009, [0, 0.232, -0.01], '#F0509A', {})
    kit.sphere(g, 0.012, [0, 0.262, -0.01], '#F0509A', { seg: 12 })
  },

  // 蜡烛：奶油色粗蜡烛，顶沿一圈化开的亮白蜡（鼓出来一道边），几道长短不一的亮白蜡泪顺着烛身淌下来，中间一汪暖色蜡池；
  // 黑烛芯，橙色火苗带亮黄火心
  candle: function (g, kit) {
    const wax = '#FFE9CC'
    const melt = '#FFFAF0'
    const lit = { emissive: '#FFE7C4', emissiveIntensity: 0.2 }
    kit.lathe(g, [[0.001, 0]].concat(smooth(kit, [[0.072, 0], [0.082, 0.007], [0.084, 0.022], [0.084, 0.1], [0.084, 0.178], [0.081, 0.195], [0.07, 0.204], [0.052, 0.2], [0.02, 0.193], [0.001, 0.192]], 20)), [0, 0, 0], wax, Object.assign({ seg: 32, double: false }, lit))
    kit.torus(g, 0.077, 0.0105, [0, 0.196, 0], melt, Object.assign({ rot: [P / 2, 0, 0] }, lit)) // 顶沿化开的蜡
    kit.sphere(g, 0.05, [0, 0.1975, 0], '#FFD9A8', { scale: [1, 0.12, 1], seg: 20, outline: false }) // 蜡池
    // 蜡泪：半埋在烛身里的水滴（上细下圆、压扁贴着烛身），长短不一，都在朝镜头的这半边
    ;[[-0.7, 0.07], [-0.12, 0.04], [0.5, 0.085], [1.05, 0.05]].forEach(function (d) {
      const a = d[0]
      const L = d[1]
      const drop = smooth(kit, [[0.001, -L], [0.011, -L + 0.003], [0.017, -L + 0.014], [0.015, -L + 0.028], [0.0105, -L * 0.35], [0.011, 0]], 9)
      kit.lathe(g, drop, [0.0835 * Math.sin(a), 0.197, 0.0835 * Math.cos(a)], melt, Object.assign({ scale: [1, 1, 0.6], rot: [0, a, 0], seg: 14, double: false }, lit))
    })
    link(g, kit, [0, 0.192, 0], [0.004, 0.228, 0], 0.005, kit.pal.ink, { seg: 8, outline: false })
    kit.lathe(g, [[0.001, 0], [0.018, 0.009], [0.027, 0.027], [0.025, 0.047], [0.016, 0.067], [0.006, 0.084], [0.001, 0.092]], [0.003, 0.214, 0], '#FF9F2E', { seg: 20, double: false, scale: [1, 1, 0.7], emissive: '#FF8A1A', emissiveIntensity: 0.55 })
    kit.lathe(g, [[0.001, 0], [0.012, 0.007], [0.016, 0.02], [0.012, 0.036], [0.005, 0.05], [0.001, 0.056]], [0.003, 0.217, 0.013], '#FFE45C', { seg: 16, double: false, scale: [1, 1, 0.45], emissive: '#FFD84A', emissiveIntensity: 0.7, outline: false })
  },

  // 手电：平躺，头朝右前方；黄筒身+防滑纹，橙尾盖和开关，银色灯头圈，亮白镜片
  flashlight: function (g, kit) {
    const yellow = '#FFD23A'
    const orange = '#FF7A1A'
    const silver = '#D5DBE4'
    const f = kit.group(g, [0, 0.0485, 0])
    f.rotation.set(0, -0.9, -P / 2 + 0.07)
    kit.lathe(f, [[0.001, -0.14], [0.028, -0.14], [0.036, -0.134], [0.038, -0.124], [0.038, -0.1], [0.034, -0.096]], [0, 0, 0], orange, { seg: 28 })
    ;[-0.128, -0.112].forEach(function (y) {
      kit.torus(f, 0.038, 0.003, [0, y, 0], '#E25E0C', { rot: [P / 2, 0, 0], outline: false })
    })
    kit.lathe(f, [[0.032, -0.1], [0.034, -0.098], [0.034, 0.02], [0.036, 0.03], [0.054, 0.07], [0.056, 0.076], [0.056, 0.118], [0.05, 0.124]], [0, 0, 0], yellow, { seg: 32 })
    ;[-0.075, -0.06, -0.045].forEach(function (y) {
      kit.torus(f, 0.034, 0.0035, [0, y, 0], '#F0B21C', { rot: [P / 2, 0, 0], outline: false })
    })
    kit.torus(f, 0.05, 0.008, [0, 0.122, 0], silver, { rot: [P / 2, 0, 0] })
    kit.cyl(f, [0.048, 0.048, 0.006], [0, 0.12, 0], '#E8EEF5', { seg: 28, outline: false })
    kit.lathe(f, [[0.046, 0], [0.032, 0.002], [0.017, 0.006]], [0, 0.12, 0], '#C9D2DE', { seg: 28, outline: false })
    kit.sphere(f, 0.02, [0, 0.124, 0], '#FFFBE0', { scale: [1, 0.5, 1], seg: 16, outline: false, emissive: '#FFF4C0', emissiveIntensity: 0.9 })
    kit.box(f, [0.016, 0.034, 0.022], [-0.032, -0.01, 0], orange, { r: 0.007, center: true })
  },

  // 遥控：平躺，薄荷绿圆角机身，上半截 6 颗彩色大圆键（黄/红/白两排），下面方向键和两颗长条键
  remote: function (g, kit) {
    const mint = '#6CD4B0'
    const colors = ['#FFD23F', '#FF6B6B', '#FFFFFF']
    kit.box(g, [0.112, 0.036, 0.29], [0, 0, 0], mint, { r: 0.017 })
    kit.box(g, [0.094, 0.008, 0.272], [0, 0.031, 0], '#A6EBD3', { r: 0.0035, outline: false })
    kit.box(g, [0.04, 0.006, 0.012], [0, 0.036, -0.128], '#3A3333', { r: 0.0025, outline: false })
    kit.cyl(g, [0.011, 0.01, 0.008], [0.03, 0.036, -0.105], '#FF5C5C', { seg: 16, outline: false })
    ;[-0.072, -0.034].forEach(function (z) {
      ;[-0.028, 0, 0.028].forEach(function (x, i) {
        kit.cyl(g, [0.0155, 0.0145, 0.01], [x, 0.036, z], colors[i], { seg: 20, outline: false })
      })
    })
    kit.torus(g, 0.021, 0.0065, [0, 0.04, 0.03], '#FFFFFF', { rot: [P / 2, 0, 0], outline: false })
    kit.cyl(g, [0.01, 0.0095, 0.009], [0, 0.036, 0.03], '#FFD23F', { seg: 16, outline: false })
    ;[-1, 1].forEach(function (s) {
      kit.box(g, [0.02, 0.009, 0.05], [s * 0.026, 0.035, 0.095], '#FFFFFF', { r: 0.0045, outline: false })
    })
  },

  // 雨伞：收起来的长柄伞平躺，伞面一侧着地；胖胖的红伞面（8 瓣收拢的伞布、波浪伞口、银伞尖），伞口下深红绑带蝴蝶结，奶黄 J 形弯钩柄垂下点地
  umbrella: function (g, kit) {
    const red = '#FF6363'
    const deep = '#E04452'
    const cream = '#F3D2A2'
    const metal = '#B8B0A8'
    const T = kit.THREE
    const t = 0.23
    const c = Math.cos(t)
    const sn = Math.sin(t)
    const u = kit.group(g, [0.03, 0.05, 0])
    u.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(sn, -c, 0), new T.Vector3(-c, -sn, 0), new T.Vector3(0, 0, -1)))
    // 本地坐标：+y 指向伞尖，+x 是弯钩垂下的方向（朝下），-z 朝镜头
    // 伞面：8 瓣收拢的伞布——每瓣一个上尖下圆的长水滴，朝伞尖并拢；瓣和瓣之间自然有折缝，伞口是一圈圆鼓鼓的波浪边
    kit.lathe(u, [[0.001, 0.002], [0.03, 0.006], [0.032, 0.03], [0.022, 0.09], [0.006, 0.165], [0.001, 0.176]], [0, 0, 0], deep, { seg: 12, double: false }) // 垫在中间的芯，折缝里露出深红
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * P
      const m = kit.lathe(u, [[0.001, -0.007], [0.012, -0.004], [0.02, 0.007], [0.022, 0.024], [0.019, 0.06], [0.012, 0.11], [0.005, 0.155], [0.001, 0.174]], [Math.cos(a) * 0.026, 0, Math.sin(a) * 0.026], red, { seg: 10, double: false })
      aim(kit, m, [-Math.cos(a) * 0.026, 0.172, -Math.sin(a) * 0.026], [0, 1, 0])
    }
    // 伞尖
    link(u, kit, [0, 0.172, 0], [0, 0.198, 0], 0.0055, metal, { seg: 10 })
    kit.sphere(u, 0.0075, [0, 0.2, 0], metal, { seg: 10 })
    // 伞杆 + 绑带蝴蝶结 + 柄
    link(u, kit, [0, -0.004, 0], [0, -0.036, 0], 0.008, metal, { seg: 12 })
    kit.cyl(u, [0.0125, 0.0125, 0.012], [0, -0.016, 0], deep, { center: true, seg: 16 })
    const bow = kit.group(u, [-0.009, -0.016, -0.009])
    aim(kit, bow, [-1, 0, -1])
    kit.sphere(bow, 0.0085, [0, 0, 0.004], deep, { seg: 10 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(bow, 0.016, [0, s * 0.016, 0.002], deep, { scale: [0.6, 1, 0.35], rot: [0, 0, s * 0.5], seg: 12 })
      kit.sphere(bow, 0.009, [s * 0.011, s * 0.005, 0], deep, { scale: [1.7, 0.6, 0.4], rot: [0, 0, 1.1], seg: 8, outline: false })
    })
    kit.cyl(u, [0.016, 0.016, 0.01], [0, -0.038, 0], '#D9A86A', { center: true, seg: 16 })
    // 弯钩：直段一根圆棍，弯处一串顺着弯拉长的椭球（挨得密、拉长后接缝几乎看不出），钩尖一颗圆头
    const hr = 0.028
    link(u, kit, [0, -0.04, 0], [0, -0.07, 0], 0.0115, cream, { seg: 14 })
    for (let i = 0; i <= 13; i++) {
      const a = (i / 13) * P
      const m = kit.sphere(u, 0.012, [hr - hr * Math.cos(a), -0.07 - hr * Math.sin(a), 0], cream, { scale: [1, 2.2, 1], seg: 12 })
      aim(kit, m, [Math.sin(a), -Math.cos(a), 0], [0, 1, 0])
    }
    kit.sphere(u, 0.0125, [2 * hr, -0.062, 0], cream, { seg: 12 })
  },

  // 音箱：立着的蓝色音箱，前面板浅蓝，上小下大两个喇叭（灰圈、深色振膜、亮灰防尘帽），四角螺丝，小绿灯，深蓝底脚
  speaker: function (g, kit) {
    const blue = '#5468C8'
    const dark = '#34407E'
    const rim = '#A9B1C2'
    ;[-1, 1].forEach(function (s) {
      kit.box(g, [0.04, 0.016, 0.11], [s * 0.056, 0, 0], dark, { r: 0.006 })
    })
    kit.box(g, [0.18, 0.27, 0.13], [0, 0.012, 0], blue, { r: 0.022 })
    kit.box(g, [0.156, 0.246, 0.014], [0, 0.024, 0.064], '#6E83DE', { r: 0.006 })
    ;[[0.095, 0.05, 0.046, 0.02], [0.215, 0.026, 0.024, 0.012]].forEach(function (w) {
      const y = w[0]
      kit.torus(g, w[1], w[1] * 0.2, [0, y, 0.075], rim, {})
      kit.cyl(g, [w[2], w[2], 0.006], [0, y, 0.073], '#5E6475', { rot: [P / 2, 0, 0], center: true, seg: 32, outline: false })
      kit.torus(g, w[2] * 0.62, 0.0035, [0, y, 0.076], '#7D8597', { outline: false })
      kit.sphere(g, w[3], [0, y, 0.075], '#D6DEEA', { scale: [1, 1, 0.5], seg: 20 })
    })
    ;[[-0.064, 0.04], [0.064, 0.04], [-0.064, 0.255], [0.064, 0.255]].forEach(function (p) {
      kit.sphere(g, 0.0055, [p[0], p[1], 0.071], dark, { seg: 8, outline: false })
    })
    kit.sphere(g, 0.006, [0.05, 0.168, 0.071], '#7CFF9A', { seg: 8, outline: false, emissive: '#3CE070', emissiveIntensity: 0.8 })
  },

  // 灯泡：立着，螺口朝下；圆润的亮黄玻璃泡（轮廓走顺滑曲线）带贴着玻璃的白高光，银色螺口三道亮螺纹，深色触点
  bulb: function (g, kit) {
    const y0 = 0.07
    kit.lathe(g, [[0.001, 0], [0.012, 0], [0.019, 0.005], [0.025, 0.013], [0.029, 0.021]], [0, 0, 0], '#4A4655', { seg: 20 })
    kit.cyl(g, [0.03, 0.031, 0.048], [0, 0.018, 0], '#AEB7C4', { seg: 24 })
    ;[0.028, 0.042, 0.056].forEach(function (y) {
      kit.torus(g, 0.0305, 0.0062, [0, y, 0], '#E2E7EE', { rot: [P / 2, 0, 0], outline: false })
    })
    kit.cyl(g, [0.034, 0.036, 0.012], [0, 0.062, 0], '#AEB7C4', { seg: 24 })
    const glass = smooth(kit, [[0.031, 0], [0.034, 0.016], [0.046, 0.044], [0.068, 0.08], [0.084, 0.118], [0.087, 0.152], [0.076, 0.186], [0.052, 0.21], [0.024, 0.222], [0.001, 0.225]], 24)
    kit.lathe(g, glass, [0, y0, 0], '#FFE16B', { seg: 32, double: false, emissive: '#FFC93C', emissiveIntensity: 0.35 })
    // 高光：贴在玻璃的左前上方，一长一短
    ;[[0.176, -0.38, 0.021, [0.5, 1.35, 0.22]], [0.128, -0.58, 0.009, [1, 1, 0.35]]].forEach(function (h) {
      const q = onLathe(glass, h[0], h[1])
      const m = kit.sphere(g, h[2], [q.p[0] - q.n[0] * 0.002, y0 + q.p[1] - q.n[1] * 0.002, q.p[2] - q.n[2] * 0.002], '#FFFFFF', { scale: h[3], seg: 14, outline: false })
      aim(kit, m, q.n)
    })
  },

  // 地球仪：蓝色海洋球带绿色大陆和白色北极，黄色半圈子午环，棕色木底座
  globe: function (g, kit) {
    const ocean = '#4AA3F0'
    const land = '#3DBE6E'
    const gold = '#FFC93C'
    const wood = '#B9773C'
    const C = [0, 0.175, 0]
    const R = 0.085
    const A = [Math.sin(0.38), Math.cos(0.38), 0]
    const B = [Math.cos(0.38), -Math.sin(0.38), 0]
    kit.lathe(g, [[0.001, 0], [0.078, 0], [0.082, 0.006], [0.079, 0.016], [0.06, 0.022], [0.025, 0.026], [0.001, 0.026]], [0, 0, 0], wood, { seg: 32, double: false })
    kit.lathe(g, [[0.0805, 0.007], [0.0805, 0.011], [0.0795, 0.015]], [0, 0, 0], '#8C5A2B', { seg: 32, outline: false })
    kit.cyl(g, [0.013, 0.011, 0.05], [0, 0.024, 0], wood, { seg: 16 })
    kit.cyl(g, [0.018, 0.018, 0.008], [0, 0.064, 0], gold, { seg: 16 })
    kit.sphere(g, R, C, ocean, { seg: 30 })
    // 贴着球面的一块圆补丁（球冠）：朝 n、张角 t0。几块拼成一片大陆，边缘干净、不鼓包
    let lift = 0.0015
    function cap(n, t0, color) {
      lift += 0.0001 // 每块高度错开一点点，叠着的地方不打架
      const Rr = R + lift
      const pts = []
      for (let i = 0; i <= 5; i++) {
        const t = t0 * (1 - i / 5)
        pts.push([Math.max(0.001, +(Rr * Math.sin(t)).toFixed(4)), +(Rr * Math.cos(t)).toFixed(4)])
      }
      aim(kit, kit.lathe(g, pts, C, color, { seg: 14, outline: false }), n, [0, 1, 0])
    }
    ;[
      [[-0.5, 0.6, 0.62], 0.42], [[-0.3, 0.3, 0.9], 0.3], [[-0.66, 0.22, 0.72], 0.27], // 左上一大片
      [[0.55, 0.38, 0.74], 0.33], [[0.64, 0.02, 0.77], 0.3], [[0.46, -0.3, 0.84], 0.23], // 右边一长条
      [[-0.36, -0.46, 0.81], 0.27], [[-0.14, -0.64, 0.76], 0.19], // 左下一小块
      [[0.2, 0.3, -0.93], 0.45], [[-0.7, -0.1, -0.7], 0.36], [[0.9, 0.25, -0.3], 0.3], // 背面
    ].forEach(function (b) { cap(b[0], b[1], land) })
    cap(A, 0.33, '#FFFFFF')
    // 黄色子午环（整圈、顺滑），两头的轴钉露出地轴倾斜
    kit.torus(g, 0.1, 0.0075, C, gold, {})
    ;[1, -1].forEach(function (s) {
      link(g, kit, [C[0] + s * A[0] * 0.08, C[1] + s * A[1] * 0.08, 0], [C[0] + s * A[0] * 0.1, C[1] + s * A[1] * 0.1, 0], 0.005, gold, { seg: 8 })
      kit.sphere(g, 0.011, [C[0] + s * A[0] * 0.1, C[1] + s * A[1] * 0.1, 0], gold, { seg: 12 })
    })
  },

  // 相框：立在桌上、略往后仰（背后有支脚）；橙木框四角螺丝，奶白卡纸，蓝天绿山、太阳和白云
  photo: function (g, kit) {
    const wood = '#E39A4E'
    const f = kit.group(g, [0, 0.003, 0])
    f.rotation.x = -0.17
    kit.box(f, [0.22, 0.19, 0.012], [0, 0.01, -0.006], '#C97E38', { r: 0.005 })
    kit.box(f, [0.24, 0.036, 0.03], [0, 0.174, 0], wood, { r: 0.012 })
    kit.box(f, [0.24, 0.036, 0.03], [0, 0, 0], wood, { r: 0.012 })
    kit.box(f, [0.036, 0.21, 0.03], [-0.102, 0, 0], wood, { r: 0.012 })
    kit.box(f, [0.036, 0.21, 0.03], [0.102, 0, 0], wood, { r: 0.012 })
    kit.box(f, [0.172, 0.142, 0.012], [0, 0.034, 0.002], '#FFF3DC', { r: 0.005, outline: false })
    kit.box(f, [0.15, 0.12, 0.006], [0, 0.045, 0.008], '#86D3FF', { r: 0.0025, outline: false })
    function hill(peak, top, amp, color, z) {
      const pts = [[-0.075, 0.045], [0.075, 0.045]]
      for (let i = 10; i >= 0; i--) {
        const x = -0.075 + i * 0.015
        pts.push([x, Math.max(0.05, 0.045 + top - amp * (x - peak) * (x - peak))])
      }
      kit.extrude(f, pts, 0.004, [0, 0, z], color, { bevel: false, outline: false })
    }
    hill(-0.035, 0.05, 3, '#3DBE6E', 0.011)
    hill(0.045, 0.032, 3.2, '#6FD98A', 0.013)
    kit.cyl(f, [0.015, 0.015, 0.004], [0.042, 0.13, 0.012], '#FFD23F', { rot: [P / 2, 0, 0], center: true, seg: 20, outline: false })
    ;[[-0.045, 0.13, 0.011], [-0.032, 0.135, 0.012], [-0.02, 0.129, 0.011]].forEach(function (p, i) {
      kit.sphere(f, i === 1 ? 0.011 : 0.008, [p[0], p[1], p[2] + 0.002], '#FFFFFF', { scale: [1, 0.85, 0.35], seg: 12, outline: false })
    })
    ;[[-0.102, 0.018], [0.102, 0.018], [-0.102, 0.192], [0.102, 0.192]].forEach(function (p) {
      kit.sphere(f, 0.006, [p[0], p[1], 0.015], kit.pal.ink, { scale: [1, 1, 0.5], seg: 10, outline: false })
    })
    // 背后支脚：从框背中间斜撑到桌面
    const top = [0, 0.1453, -0.0402]
    const foot = [0, 0.004, -0.11]
    const st = kit.box(g, [0.034, Math.hypot(top[1] - foot[1], top[2] - foot[2]), 0.01], [0, (top[1] + foot[1]) / 2, (top[2] + foot[2]) / 2], '#C97E38', { r: 0.004, center: true })
    aim(kit, st, [0, top[1] - foot[1], top[2] - foot[2]], [0, 1, 0])
  },

  // 花瓶：青绿的烧瓶形花瓶（肚子大、脖子细，轮廓走顺滑曲线），薄荷瓶口、肚子上一道黄腰带；插着粉郁金香、白雏菊、黄小花，粗绿茎绿叶
  vase: function (g, kit) {
    const teal = '#36BFA8'
    const green = '#4CB86A'
    const yellow = '#FFD23F'
    const side = smooth(kit, [[0.066, 0], [0.088, 0.01], [0.103, 0.036], [0.101, 0.062], [0.084, 0.088], [0.06, 0.11], [0.043, 0.132], [0.036, 0.152], [0.037, 0.166]], 20)
    kit.lathe(g, [[0.001, 0]].concat(side, [[0.001, 0.166]]), [0, 0, 0], teal, { seg: 28, double: false })
    kit.torus(g, 0.038, 0.009, [0, 0.166, 0], '#8FE3D1', { rot: [P / 2, 0, 0] })
    // 黄腰带：顺着瓶身轮廓、鼓出来一点点
    const band = side.filter(function (q) { return q[1] >= 0.03 && q[1] <= 0.062 })
    kit.lathe(g, [band[0]].concat(band.map(function (q) { return [q[0] + 0.0025, q[1]] }), [band[band.length - 1]]), [0, 0, 0], yellow, { seg: 28, outline: false })
    // 花茎、叶子
    link(g, kit, [-0.008, 0.16, 0], [-0.064, 0.24, 0.012], 0.0065, green, { seg: 8 })
    link(g, kit, [0, 0.16, 0], [0.004, 0.258, 0.014], 0.0065, green, { seg: 8 })
    link(g, kit, [0.008, 0.16, 0], [0.066, 0.232, 0.008], 0.0065, green, { seg: 8 })
    kit.sphere(g, 0.027, [-0.034, 0.204, 0.014], green, { scale: [0.45, 1, 0.22], rot: [0.2, 0.3, 0.78], seg: 12 })
    kit.sphere(g, 0.025, [0.04, 0.198, 0.014], green, { scale: [0.45, 1, 0.22], rot: [0.2, -0.3, -0.82], seg: 12 })
    // 郁金香：杯形花头 + 两片外翻花瓣
    const tu = kit.group(g, [-0.068, 0.258, 0.012])
    tu.rotation.z = 0.3
    kit.sphere(tu, 0.028, [0, 0, 0], '#FF6B8B', { scale: [1, 1.15, 1], seg: 16 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(tu, 0.018, [s * 0.019, 0.014, 0.004], '#FF6B8B', { scale: [0.7, 1.4, 0.7], rot: [0, 0, -s * 0.35], seg: 12 })
    })
    flower(g, kit, [0.004, 0.266, 0.018], [0.1, 0.45, 1], '#FFFFFF', yellow, 8, 0.0155)
    flower(g, kit, [0.07, 0.24, 0.01], [0.45, 0.5, 1], yellow, '#FF8A3D', 6, 0.0145)
  },

  // 书本：平躺的粉红精装书，圆书脊在左，三面露奶白书页，封面贴白标签，黄书签垂出来
  book: function (g, kit) {
    const pink = '#FF6F8A'
    const deep = '#E24F6D'
    kit.box(g, [0.22, 0.012, 0.28], [0, 0, 0], pink, { r: 0.006 })
    kit.box(g, [0.208, 0.034, 0.268], [0.004, 0.008, 0], '#FFF6E2', { r: 0.005 })
    ;[0.018, 0.028].forEach(function (y) {
      kit.box(g, [0.004, 0.002, 0.262], [0.108, y, 0], '#E6D6B8', { r: 0.001, outline: false })
      kit.box(g, [0.2, 0.002, 0.004], [0.006, y, 0.134], '#E6D6B8', { r: 0.001, outline: false })
    })
    kit.box(g, [0.22, 0.012, 0.28], [0, 0.04, 0], pink, { r: 0.006 })
    kit.cyl(g, [0.026, 0.026, 0.28], [-0.104, 0.026, 0], deep, { rot: [P / 2, 0, 0], center: true, seg: 24 })
    ;[-0.11, 0.11].forEach(function (z) {
      kit.torus(g, 0.026, 0.0035, [-0.104, 0.026, z], '#FFD23F', { outline: false })
    })
    kit.box(g, [0.004, 0.003, 0.27], [-0.074, 0.051, 0], deep, { r: 0.001, outline: false })
    kit.box(g, [0.11, 0.005, 0.06], [0.02, 0.051, -0.065], '#FFF8EA', { r: 0.0024, outline: false })
    ;[-0.075, -0.058].forEach(function (z, i) {
      kit.box(g, [i ? 0.06 : 0.08, 0.002, 0.006], [0.02, 0.055, z], '#D7C9B4', { r: 0.001, outline: false })
    })
    // 书签：从书页间伸出，垂到桌面，尾巴剪成燕尾
    kit.box(g, [0.022, 0.026, 0.003], [0.05, 0.004, 0.1355], '#FFC93C', { r: 0.001, outline: false })
    kit.extrude(g, [[-0.011, 0], [0.011, 0], [0.011, 0.045], [0, 0.036], [-0.011, 0.045]], 0.003, [0.05, 0.003, 0.136], '#FFC93C', { bevel: false, rot: [P / 2, 0, 0], outline: false })
  },

  // 报纸：平躺折好的报纸，三层纸错开；蓝色大标题条、蓝天绿山小图、灰色文字行
  newspaper: function (g, kit) {
    const paper = '#FBF8F1'
    const line = '#B9B2A6'
    kit.box(g, [0.24, 0.006, 0.29], [0.004, 0, 0.002], '#E4DED2', { r: 0.0025, rot: [0, 0.06, 0] })
    kit.box(g, [0.236, 0.006, 0.286], [0.002, 0.005, 0], '#EFEAE0', { r: 0.0025, rot: [0, -0.035, 0] })
    kit.box(g, [0.23, 0.006, 0.28], [0, 0.01, 0], paper, { r: 0.0025 })
    kit.cyl(g, [0.009, 0.009, 0.28], [-0.114, 0.009, 0], paper, { rot: [P / 2, 0, 0], center: true, seg: 16 })
    kit.box(g, [0.19, 0.004, 0.034], [0, 0.015, -0.105], '#4F6BD8', { r: 0.0015, outline: false })
    kit.box(g, [0.11, 0.003, 0.008], [-0.04, 0.015, -0.076], '#7A7368', { r: 0.001, outline: false })
    kit.box(g, [0.085, 0.004, 0.075], [-0.05, 0.015, -0.025], '#86D3FF', { r: 0.0015, outline: false })
    kit.extrude(g, [[-0.0425, 0], [0.0425, 0], [0.0425, 0.014], [0.022, 0.036], [0.004, 0.018], [-0.014, 0.042], [-0.0425, 0.012]], 0.003, [-0.05, 0.0175, 0.0125], '#3DBE6E', { bevel: false, rot: [-P / 2, 0, 0], outline: false })
    kit.cyl(g, [0.009, 0.009, 0.003], [-0.075, 0.018, -0.045], '#FFD23F', { seg: 16, outline: false })
    ;[-0.055, -0.04, -0.025, -0.01, 0.005].forEach(function (z) {
      kit.box(g, [0.085, 0.003, 0.007], [0.052, 0.015, z], line, { r: 0.001, outline: false })
    })
    ;[0.03, 0.047, 0.064, 0.081, 0.098, 0.115].forEach(function (z, i) {
      kit.box(g, [0.09, 0.003, 0.007], [-0.052, 0.015, z], line, { r: 0.001, outline: false })
      kit.box(g, [i === 5 ? 0.05 : 0.09, 0.003, 0.007], [i === 5 ? 0.032 : 0.052, 0.015, z], line, { r: 0.001, outline: false })
    })
  },
}
