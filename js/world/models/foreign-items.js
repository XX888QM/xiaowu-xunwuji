// 不速之客：混进屋里的小动物玩偶/小摆件。圆滚滚、两颗小黑豆眼睛（带白高光），配色照贴纸。
// 角色正面朝 +z；侧身的（鲨鱼、骆驼、蜗牛）头朝 -x，和贴纸一样（鲨鱼再往镜头转一点，露出咧开的嘴）。
// 面数：主体曲面 24–32 段，小零件 6–16 段；每件控制在 5000 三角形以内。
const P = Math.PI
const INK = '#3A2A22'
const SHINE = '#FFFFFF'

// 小黑豆眼睛 + 白高光。p = 眼睛中心（放在脸的表面上）
function eye(g, kit, p, r) {
  kit.sphere(g, r, p, INK, { scale: [1, 1.18, 0.7], seg: 10, outline: false })
  kit.sphere(g, r * 0.34, [p[0] + r * 0.32, p[1] + r * 0.42, p[2] + r * 0.6], SHINE, { seg: 6, outline: false })
}

// 贴在椭球表面的一片圆斑（花纹、斑点、腮红）。c 球心，R 半径，s 椭球缩放，d 方向（不用归一化）
function patch(g, kit, c, R, s, d, r, color, o) {
  const opt = o || {}
  const n = Math.hypot(d[0], d[1], d[2])
  const u = [d[0] / n, d[1] / n, d[2] / n]
  let nx = u[0] / s[0]
  let ny = u[1] / s[1]
  let nz = u[2] / s[2]
  const m = Math.hypot(nx, ny, nz)
  nx /= m
  ny /= m
  nz /= m
  const k = R * (opt.lift == null ? 1 : opt.lift)
  kit.sphere(g, r, [c[0] + u[0] * k * s[0], c[1] + u[1] * k * s[1], c[2] + u[2] * k * s[2]], color, {
    scale: [1, opt.sy || 1, opt.flat || 0.3],
    rot: [Math.atan2(-ny, nz), Math.asin(nx), opt.spin || 0],
    seg: opt.seg || 12,
    outline: false,
  })
}

// 弯弯的笑嘴（薄片月牙）。p = 嘴巴最低点（x, y, 薄片背面 z），w = 宽
function smile(g, kit, p, w, color) {
  const R = w * 0.59
  const t = w * 0.13
  const pts = []
  for (let i = 0; i <= 10; i++) {
    const a = -P * 0.82 + P * 0.64 * i / 10
    pts.push([Math.cos(a) * R, Math.sin(a) * R + R])
  }
  for (let i = 10; i >= 0; i--) {
    const a = -P * 0.82 + P * 0.64 * i / 10
    pts.push([Math.cos(a) * (R - t), Math.sin(a) * (R - t) + R])
  }
  kit.extrude(g, pts, 0.008, p, color || INK, { bevel: false, outline: false })
}

// 省面数的圆环（旋转体画的，kit.torus 固定 560 面）：默认平躺绕 y 轴，pos = 圆心
function ring(g, kit, R, t, pos, color, o) {
  const pts = []
  for (let i = 0; i <= 8; i++) {
    const a = -P / 2 + i / 8 * P * 2
    pts.push([R + Math.cos(a) * t, Math.sin(a) * t])
  }
  kit.lathe(g, pts, pos, color, Object.assign({ seg: 16, double: false }, o))
}

module.exports = {
  // 鲨鱼：胖鲨鱼玩偶，头朝左前（稍微转向镜头，看得见咧开的嘴）。上蓝下白的鱼雷身子、尖吻、往后掠的大背鳍、
  // 上大下小的月牙尾、深蓝胸鳍，嘴缝里一排小白牙，眼睛后面三道鳃纹
  shark: function (g, kit) {
    const blue = '#6CAEE8'
    const deep = '#4A8BCB'
    const white = '#F7FAFD'
    const s = kit.group(g, [0.012, 0, -0.012], 0.42)
    const X0 = -0.15
    const CY = 0.1
    const W = 0.9
    // 身子：横放的旋转体，h 从吻尖(0)到尾柄(0.245)：前 0.1 是圆尖的头，后面平滑收到尾柄
    const prof = [[0.001, 0]]
    for (let i = 1; i <= 10; i++) prof.push([0.09 * Math.pow(Math.sin((i / 10) * P / 2), 0.6), i * 0.01])
    for (let i = 1; i <= 8; i++) prof.push([0.016 + 0.037 * (1 + Math.cos((i / 8) * P)), 0.1 + i * 0.018])
    prof.push([0.001, 0.247])
    kit.lathe(s, prof, [X0, CY, 0], blue, { rot: [0, 0, -P / 2], scale: [1, 1, W], seg: 28, double: false })
    // 白肚皮：同一个形状压扁一点、往下往后挪，只在下半边冒出来；下巴比吻尖缩进去一截
    kit.lathe(s, prof, [X0 + 0.016, CY - 0.016, 0], white, { rot: [0, 0, -P / 2], scale: [0.9, 0.93, W * 1.03], seg: 28, double: false })
    // 嘴：夹在蓝白之间的一片深红，前低后高（笑着），只从吻部一圈露出来；上沿一排小白牙
    const M = [X0 + 0.064, CY - 0.014]
    const tilt = 0.22
    kit.sphere(s, 0.1, [M[0], M[1], 0], '#8C2F45', { scale: [0.615, 0.19, 0.68], rot: [0, 0, tilt], seg: 20, outline: false })
    ;[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach(function (i) {
      const a = i * 0.36
      const x = -Math.cos(a) * 0.059
      kit.cone(s, 0.007, 0.014, [M[0] + x * Math.cos(tilt), M[1] + x * Math.sin(tilt) + 0.003, Math.sin(a) * 0.066], white, { rot: [P, 0, 0], seg: 6, outline: false, center: true })
    })
    // 尾鳍：上大下小两片
    kit.cyl(s, [0.04, 0.006, 0.105], [X0 + 0.262, CY + 0.045, 0], blue, { scale: [1, 1, 0.42], rot: [0, 0, -0.6], center: true, seg: 16 })
    kit.cyl(s, [0.032, 0.006, 0.07], [X0 + 0.258, CY - 0.03, 0], blue, { scale: [1, 1, 0.42], rot: [0, 0, -2.3], center: true, seg: 14 })
    // 背鳍：大三角，往后掠
    kit.cyl(s, [0.056, 0.006, 0.105], [X0 + 0.142, CY + 0.098, 0], blue, { scale: [1, 1, 0.4], rot: [0, 0, -0.5], center: true, seg: 20 })
    ;[-1, 1].forEach(function (k) {
      // 胸鳍：深蓝的扁尖片，往外往后往下撇
      kit.cyl(s, [0.036, 0.006, 0.09], [X0 + 0.135, CY - 0.052, k * 0.1], deep, { scale: [1, 1, 0.4], rot: [k * 2.1, 0, -0.467], center: true, seg: 14 })
      eye(s, kit, [X0 + 0.052, CY + 0.032, k * 0.058], 0.014)
      kit.sphere(s, 0.013, [X0 + 0.064, CY + 0.004, k * 0.07], '#FF9AAE', { scale: [1, 0.6, 0.3], rot: [0, -k * 0.2, 0], seg: 8, outline: false })
      // 鳃纹
      ;[0.098, 0.116, 0.134].forEach(function (h) {
        kit.sphere(s, 0.02, [X0 + h, CY + 0.014, k * 0.08], deep, { scale: [0.2, 1, 0.2], rot: [0, 0, 0.25], seg: 8, outline: false })
      })
    })
  },

  // 骆驼：站着的胖骆驼，头朝左、脸转向镜头。两个驼峰中间搭红毯（金边金纹），深色蹄子，头顶一撮毛，尾巴尖
  camel: function (g, kit) {
    const tan = '#E3B166'
    const light = '#F6DCA8'
    const brown = '#8A5A33'
    const red = '#EE5577'
    const gold = '#FFD040'
    const X = 0.015
    kit.sphere(g, 0.1, [X + 0.02, 0.125, 0], tan, { scale: [1.15, 0.62, 0.68], seg: 24 })
    kit.sphere(g, 0.05, [X - 0.025, 0.178, 0], tan, { scale: [0.95, 1.05, 0.85], seg: 20 })
    kit.sphere(g, 0.05, [X + 0.07, 0.178, 0], tan, { scale: [0.95, 1.05, 0.85], seg: 20 })
    // 红毯：搭在两个驼峰中间，两边垂到肚子；下沿金边、中间一道金纹
    kit.box(g, [0.062, 0.088, 0.158], [X + 0.0225, 0.106, 0], red, { r: 0.02 })
    kit.box(g, [0.066, 0.013, 0.162], [X + 0.0225, 0.104, 0], gold, { r: 0.006, outline: false })
    kit.box(g, [0.066, 0.006, 0.1615], [X + 0.0225, 0.15, 0], gold, { r: 0.002, outline: false })
    // 四条腿 + 蹄子
    ;[[-0.06, -1], [-0.06, 1], [0.085, -1], [0.085, 1]].forEach(function (p) {
      kit.cyl(g, [0.022, 0.025, 0.08], [X + p[0], 0.012, p[1] * 0.037], tan, { seg: 16 })
      kit.cyl(g, [0.026, 0.025, 0.02], [X + p[0], 0, p[1] * 0.037], brown, { seg: 16 })
    })
    // 脖子、头（脸朝 +z）、浅色口鼻、头顶一撮毛
    kit.cyl(g, [0.033, 0.027, 0.115], [X - 0.1, 0.188, 0], tan, { rot: [0, 0, 0.44], center: true, seg: 24 })
    const hx = X - 0.128
    kit.sphere(g, 0.045, [hx, 0.245, 0.012], tan, { scale: [0.95, 0.88, 1.15], seg: 20 })
    kit.sphere(g, 0.032, [hx, 0.231, 0.05], light, { scale: [1.15, 0.85, 0.85], seg: 14 })
    kit.sphere(g, 0.016, [hx, 0.285, 0.008], brown, { scale: [1.3, 0.7, 1], seg: 10 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.006, [hx + s * 0.012, 0.237, 0.076], brown, { scale: [1, 0.6, 0.5], seg: 6, outline: false })
      eye(g, kit, [hx + s * 0.02, 0.262, 0.048], 0.0095)
      kit.sphere(g, 0.009, [hx + s * 0.034, 0.247, 0.04], '#FF9AA2', { scale: [1, 0.6, 0.4], rot: [0, s * 0.7, 0], seg: 8, outline: false })
      kit.sphere(g, 0.015, [hx + s * 0.04, 0.272, -0.004], tan, { scale: [1.3, 0.7, 0.8], rot: [0, 0, s * 0.4], seg: 10 })
    })
    // 尾巴 + 尾梢
    kit.cyl(g, [0.008, 0.006, 0.06], [X + 0.142, 0.105, 0], tan, { rot: [0, 0, -0.35], center: true, seg: 10 })
    kit.sphere(g, 0.014, [X + 0.153, 0.075, 0], brown, { scale: [0.9, 1.3, 0.9], seg: 8 })
  },

  // 奶牛：坐着的白底黑斑奶牛，粉鼻头带鼻孔，黄小角，粉内耳，脖子挂小金铃，黑蹄子，黑尾梢
  cow: function (g, kit) {
    const white = '#FBF8F1'
    const spot = '#3B3536'
    const pink = '#F7A9BD'
    const horn = '#FFD24F'
    const bc = [0, 0.097, 0]
    const bs = [1, 1.02, 0.92]
    kit.sphere(g, 0.095, bc, white, { scale: bs, seg: 24 })
    const hc = [0, 0.222, 0.008]
    const hs = [1.1, 0.95, 0.95]
    kit.sphere(g, 0.08, hc, white, { scale: hs, seg: 24 })
    kit.sphere(g, 0.044, [0, 0.196, 0.066], pink, { scale: [1.35, 0.88, 0.78], seg: 16 })
    // 身上的黑斑、头上一块
    patch(g, kit, bc, 0.095, bs, [-0.75, -0.15, 0.62], 0.036, spot)
    patch(g, kit, bc, 0.095, bs, [0.85, 0.3, 0.3], 0.034, spot)
    patch(g, kit, bc, 0.095, bs, [-0.4, 0.35, -0.85], 0.04, spot)
    patch(g, kit, hc, 0.08, hs, [0.6, 0.65, 0.35], 0.034, spot)
    // 铃铛 + 铃口
    kit.sphere(g, 0.019, [0, 0.146, 0.086], horn, { seg: 12 })
    kit.sphere(g, 0.006, [0, 0.134, 0.101], spot, { scale: [1.4, 0.7, 0.6], seg: 6, outline: false })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.008, [s * 0.02, 0.2, 0.097], spot, { scale: [0.9, 1.3, 0.5], seg: 6, outline: false })
      eye(g, kit, [s * 0.033, 0.246, 0.071], 0.0115)
      // 小角、耳朵（粉内耳）
      kit.cyl(g, [0.013, 0.006, 0.04], [s * 0.042, 0.282, -0.005], horn, { rot: [0, 0, -s * 0.4], seg: 12 })
      kit.sphere(g, 0.028, [s * 0.098, 0.252, -0.005], white, { scale: [1.55, 0.55, 0.85], rot: [0, 0, -s * 0.35], seg: 12 })
      kit.sphere(g, 0.018, [s * 0.103, 0.249, 0.01], pink, { scale: [1.45, 0.45, 0.45], rot: [0, 0, -s * 0.35], seg: 10, outline: false })
      // 前腿 + 黑蹄
      kit.sphere(g, 0.034, [s * 0.085, 0.125, 0.04], white, { scale: [0.9, 1.3, 0.9], rot: [0, 0, s * 0.45], seg: 12 })
      kit.sphere(g, 0.019, [s * 0.104, 0.083, 0.042], spot, { scale: [1, 0.8, 1], seg: 8 })
      // 坐姿伸出的后腿 + 蹄底
      kit.sphere(g, 0.042, [s * 0.052, 0.034, 0.055], white, { scale: [1, 0.8, 1.25], seg: 14 })
      kit.cyl(g, [0.025, 0.025, 0.016], [s * 0.052, 0.034, 0.103], spot, { rot: [P / 2, 0, 0], center: true, seg: 16 })
    })
    // 尾巴 + 黑尾梢
    kit.cyl(g, [0.007, 0.007, 0.075], [0.1, 0.07, -0.045], white, { rot: [0, 0, -0.7], center: true, seg: 10 })
    kit.sphere(g, 0.014, [0.127, 0.098, -0.045], spot, { seg: 8 })
  },

  // 狮子：坐着的黄狮子，橙色蓬蓬鬃毛把脑袋包一圈，奶油口鼻、内耳和肚皮，棕鼻头、胡须点、粉腮红，尾巴尖一撮橙毛
  lion: function (g, kit) {
    const yel = '#F8C64C'
    const mane = '#EA842F'
    const cream = '#FDF0C8'
    const nose = '#8A4A2A'
    kit.sphere(g, 0.088, [0, 0.093, 0], yel, { scale: [1, 1.05, 0.9], seg: 20 })
    kit.sphere(g, 0.058, [0, 0.08, 0.052], cream, { scale: [0.95, 1.15, 0.5], seg: 12 })
    // 鬃毛：一个橙色大毛球把脑袋整个包住，外沿一圈鼓包（正面看是花边，侧面看也是蓬的，不是一块饼）
    kit.sphere(g, 0.092, [0, 0.205, -0.004], mane, { scale: [1, 1, 0.78], seg: 16 })
    for (let i = 0; i < 10; i++) {
      const a = (i + 0.5) / 10 * P * 2
      kit.sphere(g, 0.033, [Math.cos(a) * 0.083, 0.205 + Math.sin(a) * 0.083, 0.004], mane, { scale: [1, 1, 1.15], seg: 8 })
    }
    kit.sphere(g, 0.068, [0, 0.2, 0.034], yel, { scale: [1.06, 0.96, 0.9], seg: 20 })
    kit.sphere(g, 0.03, [0, 0.182, 0.081], cream, { scale: [1.35, 0.85, 0.6], seg: 14 })
    kit.sphere(g, 0.01, [0, 0.193, 0.099], nose, { scale: [1.5, 0.9, 0.7], seg: 8, outline: false })
    ;[-1, 1].forEach(function (s) {
      eye(g, kit, [s * 0.03, 0.218, 0.086], 0.0115)
      kit.sphere(g, 0.011, [s * 0.05, 0.196, 0.078], '#FF9AA2', { scale: [1, 0.6, 0.35], rot: [0, s * 0.6, 0], seg: 8, outline: false })
      kit.sphere(g, 0.023, [s * 0.05, 0.262, 0.03], yel, { seg: 12 })
      kit.cyl(g, [0.012, 0.012, 0.004], [s * 0.05, 0.262, 0.049], cream, { rot: [P / 2, 0, 0], center: true, seg: 10, outline: false })
      // 胡须点
      ;[[0.02, 0.176, 0.097], [0.03, 0.184, 0.093]].forEach(function (w) {
        kit.cyl(g, [0.0035, 0.0035, 0.004], [s * w[0], w[1], w[2]], nose, { rot: [P / 2, 0, 0], center: true, seg: 6, outline: false })
      })
      // 前腿
      kit.sphere(g, 0.032, [s * 0.035, 0.05, 0.07], yel, { scale: [0.95, 1.55, 1.05], seg: 12 })
      // 后腿（往前伸，盖住后爪）
      kit.sphere(g, 0.05, [s * 0.075, 0.042, 0.03], yel, { scale: [0.85, 0.85, 1.4], seg: 14 })
    })
    // 尾巴 + 橙毛尖
    kit.cyl(g, [0.009, 0.008, 0.1], [0.1, 0.07, -0.03], yel, { rot: [0, 0, -0.5], center: true, seg: 12 })
    kit.sphere(g, 0.024, [0.124, 0.118, -0.03], mane, { seg: 12 })
  },

  // 青蛙：蹲坐的绿青蛙，头顶两只鼓眼泡（白眼珠黑豆），浅绿肚皮，粉腮红，笑嘴，背上深绿点，深绿脚丫
  frog: function (g, kit) {
    const green = '#66D163'
    const dark = '#3FA64A'
    const belly = '#DFF3B4'
    const bc = [0, 0.1, 0]
    const bs = [1.15, 0.82, 0.95]
    kit.sphere(g, 0.12, bc, green, { scale: bs, seg: 28 })
    kit.sphere(g, 0.08, [0, 0.066, 0.068], belly, { scale: [1.1, 0.75, 0.62], seg: 16 })
    patch(g, kit, bc, 0.12, bs, [-0.45, 0.85, -0.3], 0.014, dark, { seg: 10 })
    patch(g, kit, bc, 0.12, bs, [0.5, 0.8, -0.45], 0.011, dark, { seg: 10 })
    smile(g, kit, [0, 0.118, 0.103], 0.05)
    ;[-1, 1].forEach(function (s) {
      // 鼓眼泡 + 白眼珠 + 黑豆
      kit.sphere(g, 0.044, [s * 0.064, 0.19, 0.032], green, { seg: 16 })
      kit.sphere(g, 0.031, [s * 0.064, 0.194, 0.058], '#FFFFFF', { scale: [1, 1, 0.6], seg: 14, outline: false })
      eye(g, kit, [s * 0.064, 0.192, 0.073], 0.019)
      patch(g, kit, bc, 0.12, bs, [s * 0.62, 0.32, 0.7], 0.018, '#FF9AA2', { sy: 0.65, seg: 10 })
      // 前脚、后腿、后脚
      kit.sphere(g, 0.03, [s * 0.052, 0.014, 0.1], dark, { scale: [1.3, 0.48, 1.2], seg: 12 })
      kit.sphere(g, 0.05, [s * 0.108, 0.045, 0.008], green, { scale: [0.8, 0.82, 1.3], seg: 16 })
      kit.sphere(g, 0.032, [s * 0.128, 0.012, 0.072], dark, { scale: [1.4, 0.42, 1.1], rot: [0, s * 0.4, 0], seg: 12 })
    })
  },

  // 蜗牛：趴着的奶黄蜗牛，头朝左、脸朝镜头。背一个紫色圆壳（浅紫两圈螺旋 + 中心点），两根触角顶着粉红小球
  snail: function (g, kit) {
    const yel = '#F7DC86'
    const shell = '#B48CF0'
    const swirl = '#DCCBFA'
    const tip = '#F2607C'
    const X = 0.005
    kit.sphere(g, 0.1, [X, 0.038, 0], yel, { scale: [1.45, 0.38, 0.55], seg: 24 })
    const hc = [X - 0.105, 0.1, 0]
    const hs = [0.9, 1.4, 0.9]
    kit.sphere(g, 0.045, hc, yel, { scale: hs, seg: 20 })
    const sc = [X + 0.035, 0.155, 0]
    kit.sphere(g, 0.1, sc, shell, { scale: [1, 1, 0.62], seg: 28 })
    ring(g, kit, 0.05, 0.011, [sc[0], sc[1], 0.05], swirl, { rot: [P / 2, 0, 0], seg: 24, outline: false })
    ring(g, kit, 0.022, 0.009, [sc[0] + 0.008, sc[1] + 0.008, 0.06], swirl, { rot: [P / 2, 0, 0], seg: 16, outline: false })
    kit.sphere(g, 0.008, [sc[0] + 0.012, sc[1] + 0.01, 0.064], swirl, { seg: 8, outline: false })
    ;[-1, 1].forEach(function (s) {
      kit.cyl(g, [0.007, 0.006, 0.065], [hc[0] + 0.005, 0.175, s * 0.016], yel, { rot: [s * 0.35, 0, 0.25], center: true, seg: 10 })
      kit.sphere(g, 0.014, [hc[0] - 0.003, 0.207, s * 0.028], tip, { seg: 12 })
      patch(g, kit, hc, 0.045, hs, [s * 0.5, -0.05, 0.86], 0.011, '#FFA0A8', { sy: 0.6, seg: 10 })
      eye(g, kit, [hc[0] + s * 0.014, 0.112, 0.036], 0.0095)
    })
    smile(g, kit, [hc[0], 0.094, 0.034], 0.018)
  },

  // 海星：站着的胖海星玩偶，五条圆鼓鼓的珊瑚红胳膊 + 中间鼓起的圆肚子，浅粉小圆点，正面小脸（黑豆眼、腮红、笑嘴）
  starfish: function (g, kit) {
    const coral = '#F47272'
    const dotc = '#FFD3CC'
    const cy = 0.117
    const F = 0.52 // 压扁：厚度 / 宽度
    // 一条胳膊：从中心往外的水滴形旋转体，压扁
    const arm = [[0.001, 0], [0.046, 0.002], [0.05, 0.02], [0.044, 0.055], [0.031, 0.095], [0.019, 0.122], [0.009, 0.136], [0.001, 0.14]]
    const rArm = function (h) {
      for (let i = 1; i < arm.length; i++) if (h <= arm[i][1]) return arm[i - 1][0] + (arm[i][0] - arm[i - 1][0]) * (h - arm[i - 1][1]) / (arm[i][1] - arm[i - 1][1])
      return 0
    }
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * P * 2
      kit.lathe(g, arm, [0, cy, 0], coral, { rot: [0, 0, a], scale: [1, 1, F], seg: 20, double: false })
      // 胳膊正面的小圆点：一大一小
      ;[[0.092, 0, 0.011], [0.062, 0.017, 0.007]].forEach(function (d) {
        const z = F * Math.sqrt(Math.max(0, rArm(d[0]) * rArm(d[0]) - d[1] * d[1]))
        kit.sphere(g, d[2], [-Math.sin(a) * d[0] + Math.cos(a) * d[1], cy + Math.cos(a) * d[0] + Math.sin(a) * d[1], z], dotc, { scale: [1, 1, 0.35], seg: 8, outline: false })
      })
    }
    kit.sphere(g, 0.064, [0, cy, 0], coral, { scale: [1, 1, 0.5], seg: 20 })
    ;[-1, 1].forEach(function (s) {
      eye(g, kit, [s * 0.028, cy + 0.01, 0.027], 0.013)
      kit.sphere(g, 0.012, [s * 0.047, cy - 0.012, 0.022], '#FFA3A3', { scale: [1, 0.6, 0.3], seg: 8, outline: false })
    })
    smile(g, kit, [0, cy - 0.02, 0.024], 0.028)
  },

  // 雪人：站在淡蓝雪地垫上的胖雪人，两个雪球（下大上小、略压扁）；蓝毛线帽（浅蓝翻边、白绒球），
  // 粉围巾一圈 + 右前垂下的围巾尾（两道白条），胡萝卜鼻子朝右前，黑豆眼、腮红、煤球笑嘴、三颗纽扣，两根粗树枝手带小叉
  snowman: function (g, kit) {
    const snow = SHINE
    const blue = '#3E9BEA'
    const cuff = '#BFE4FF'
    const scarf = '#F2668B'
    const carrot = '#FF8A34'
    const twig = '#8A5A2B'
    const V = kit.THREE.Vector3
    const Y = new V(0, 1, 0)
    // 两点之间一根圆棍（树枝、鼻子）
    const stick = function (a, b, r0, r1, color, o) {
      const d = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const m = kit.cyl(g, [r0, r1, d.length()], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color, Object.assign({ center: true, seg: 10 }, o))
      m.quaternion.setFromUnitVectors(Y, d.normalize())
    }
    // 球面上的点：c 球心，r 半径，a 方位（0 正前，+ 往右），e 仰角
    const on = function (c, r, a, e) {
      return [c[0] + r * Math.cos(e) * Math.sin(a), c[1] + r * Math.sin(e), c[2] + r * Math.cos(e) * Math.cos(a)]
    }
    const BC = [0, 0.092, 0]
    const BS = [1.04, 0.93, 1]
    const HC = [0, 0.216, 0]
    const HR = 0.07
    kit.cyl(g, [0.11, 0.11, 0.01], [0, 0, 0.004], cuff, { scale: [1, 1, 0.82], seg: 32 })
    kit.sphere(g, 0.09, BC, snow, { scale: BS, seg: 26 })
    kit.sphere(g, HR, HC, snow, { seg: 24 })
    // 毛线帽：帽身 + 翻边 + 绒球 + 一道高光
    kit.lathe(g, [[0.061, 0], [0.061, 0.022], [0.053, 0.045], [0.034, 0.062], [0.001, 0.069]], [0, 0.25, 0], blue, { seg: 28, double: false })
    ring(g, kit, 0.062, 0.0135, [0, 0.253, 0], cuff, { seg: 24 })
    kit.sphere(g, 0.021, [0, 0.335, 0], snow, { seg: 14 })
    patch(g, kit, [0, 0.25, 0], 0.069, [1, 1, 1], [-0.5, 0.75, 0.6], 0.015, cuff, { sy: 1.5, lift: 0.99, seg: 10 })
    // 围巾一圈 + 结 + 垂尾（贴着下雪球前胸往下）
    ring(g, kit, 0.05, 0.0175, [0, 0.166, 0], scarf, { seg: 24, scale: [1, 1.15, 1] })
    kit.sphere(g, 0.016, on([0, 0.162, 0], 0.062, 0.5, 0), scarf, { seg: 12 })
    const tail = kit.box(g, [0.038, 0.074, 0.016], [0.037, 0.0907, 0.0805], scarf, { r: 0.007, rot: [-0.46, 0.42, 0.12] })
    tail.rotation.order = 'YXZ'
    ;[-0.022, -0.006].forEach(function (y) {
      kit.box(tail, [0.039, 0.007, 0.0165], [0, y, 0], snow, { r: 0.002, center: true, outline: false })
    })
    // 脸：黑豆眼、腮红、胡萝卜鼻子、煤球笑嘴
    ;[-1, 1].forEach(function (s) {
      eye(g, kit, on(HC, HR - 0.003, s * 0.33, 0.15), 0.0105)
      patch(g, kit, HC, HR, [1, 1, 1], [s * 0.6, -0.05, 0.78], 0.012, '#FF9AAE', { sy: 0.6, flat: 0.3, lift: 0.995 })
    })
    const nose = on(HC, HR - 0.004, 0.06, -0.03)
    stick(nose, [nose[0] + 0.042, nose[1] + 0.002, nose[2] + 0.026], 0.012, 0.003, carrot, { seg: 14 })
    ;[-2, -1, 0, 1, 2].forEach(function (i) {
      const a = i * 0.12 - 0.05
      kit.sphere(g, 0.0052, on(HC, HR, a, -0.31 + 0.02 * i * i), INK, { seg: 6, outline: false })
    })
    // 纽扣（左一点，让开围巾尾）
    ;[0.5, 0.18, -0.16].forEach(function (e) {
      patch(g, kit, BC, 0.09, BS, [-0.12, Math.sin(e), Math.cos(e)], 0.0115, INK, { flat: 0.6, lift: 0.99, seg: 12 })
    })
    // 树枝手：从身子两侧斜向上伸出，中间分一个小叉
    ;[-1, 1].forEach(function (s) {
      const a = [s * 0.07, 0.13, 0]
      const b = [s * 0.158, 0.19, -0.006]
      stick(a, b, 0.0095, 0.0075, twig)
      const m = [s * 0.125, 0.167, -0.004]
      stick(m, [s * 0.138, 0.205, -0.004], 0.0068, 0.0055, twig)
    })
  },

  // 企鹅：站着的胖企鹅，黑身子黑脑袋，白肚皮连着白色心形脸（贴着身子，不鼓出来），小橙嘴、橙脚丫、粉腮红，两只往外撇的小翅膀
  penguin: function (g, kit) {
    const black = '#3A3F4C'
    const white = '#FBF7EE'
    const orange = '#FF9A2E'
    const bc = [0, 0.104, 0]
    const hc = [0, 0.208, 0.004]
    kit.sphere(g, 0.1, bc, black, { scale: [1.04, 1.04, 0.94], seg: 24 })
    kit.sphere(g, 0.086, hc, black, { scale: [1.06, 0.96, 0.96], seg: 24 })
    // 白肚皮：比身子小一圈、往前挪一点的椭球，只在正面冒出一片
    kit.sphere(g, 0.1, [0, 0.098, 0.02], white, { scale: [0.82, 0.96, 0.86], seg: 20 })
    // 白脸：下巴一块 + 上面左右两瓣，拼成心形
    kit.sphere(g, 0.07, [0, 0.185, 0.026], white, { scale: [1.02, 0.8, 0.9], seg: 16 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.05, [s * 0.03, 0.216, 0.04], white, { scale: [1, 1.05, 0.9], seg: 14 })
      eye(g, kit, [s * 0.034, 0.218, 0.083], 0.0125)
      kit.sphere(g, 0.013, [s * 0.058, 0.193, 0.074], '#FFADB5', { scale: [1, 0.6, 0.35], rot: [0, s * 0.6, 0], seg: 8, outline: false })
      // 翅膀：贴着身子两侧，尖往外撇
      kit.sphere(g, 0.05, [s * 0.103, 0.118, 0.004], black, { scale: [0.34, 1.2, 0.72], rot: [0, 0, s * 0.42], seg: 12 })
      // 脚丫
      kit.sphere(g, 0.03, [s * 0.043, 0.011, 0.07], orange, { scale: [1.15, 0.38, 1.4], rot: [0, s * 0.3, 0], seg: 12 })
    })
    // 嘴：小小一颗，往前尖
    kit.sphere(g, 0.017, [0, 0.196, 0.092], orange, { scale: [1.25, 0.7, 1.15], seg: 12 })
  },

  // 瓢虫：趴着的红瓢虫，圆顶壳带黑中缝和黑点，黑脑袋朝镜头（白眼睛黑豆、粉腮红、两根触角），六条小黑腿
  ladybug: function (g, kit) {
    const red = '#F0362F'
    const black = '#2F2A2B'
    const Z = -0.02
    const R = 0.13
    const sc = [0, 0.015, Z]
    const prof = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12 * P / 2
      prof.push([Math.max(0.001, Math.cos(t) * R), Math.sin(t) * R])
    }
    kit.cyl(g, [0.118, 0.122, 0.02], [0, 0, Z], black, { seg: 28 })
    kit.lathe(g, prof, sc, red, { seg: 32, double: false })
    // 中缝（沿壳面的一道弧）
    const band = []
    for (let i = 0; i <= 16; i++) {
      const t = 0.12 + i / 16 * (P * 0.62)
      band.push([Math.cos(t) * (R + 0.004), Math.sin(t) * (R + 0.004)])
    }
    for (let i = 16; i >= 0; i--) {
      const t = 0.12 + i / 16 * (P * 0.62)
      band.push([Math.cos(t) * (R - 0.01), Math.sin(t) * (R - 0.01)])
    }
    kit.extrude(g, band, 0.008, [0.004, sc[1], Z], black, { rot: [0, -P / 2, 0], bevel: false, outline: false })
    // 黑点
    ;[[0.45, 0.7, 0.5, 0.026], [0.7, 0.35, -0.1, 0.024], [0.35, 0.6, -0.7, 0.022]].forEach(function (d) {
      ;[-1, 1].forEach(function (s) {
        patch(g, kit, sc, R, [1, 1, 1], [s * d[0], d[1], d[2]], d[3], black)
      })
    })
    // 头
    const hc = [0, 0.058, Z + 0.128]
    const hs = [1.1, 0.88, 0.85]
    kit.sphere(g, 0.062, hc, black, { scale: hs, seg: 24 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.017, [s * 0.026, 0.068, Z + 0.177], '#FFFFFF', { scale: [1, 1.1, 0.5], seg: 12, outline: false })
      kit.sphere(g, 0.01, [s * 0.026, 0.067, Z + 0.185], INK, { scale: [1, 1.15, 0.5], seg: 10, outline: false })
      kit.sphere(g, 0.004, [s * 0.026 + 0.004, 0.072, Z + 0.19], SHINE, { seg: 6, outline: false })
      patch(g, kit, hc, 0.062, hs, [s * 0.75, -0.3, 0.6], 0.012, '#FF8FA0', { sy: 0.65, seg: 10 })
      // 触角
      kit.cyl(g, [0.005, 0.004, 0.05], [s * 0.03, 0.125, Z + 0.15], black, { rot: [0.35, 0, -s * 0.4], center: true, seg: 8 })
      kit.sphere(g, 0.011, [s * 0.04, 0.147, Z + 0.158], black, { seg: 10 })
      // 小腿
      ;[-0.06, 0, 0.06].forEach(function (z) {
        kit.sphere(g, 0.013, [s * 0.122, 0.012, Z + z], black, { scale: [1.6, 0.6, 0.8], seg: 6 })
      })
    })
  },

  // 章鱼：圆顶大脑袋（奶油米色，侧上方几块紫花纹），八条胖触手往外摊开，每条末端卷成一个小卷（卷心是紫色），正脸、粉腮红、笑嘴
  octopus: function (g, kit) {
    const body = '#F4E4CB'
    const purple = '#9B4FC0'
    const hc = [0, 0.168, 0]
    const hs = [1, 1.05, 0.95]
    kit.sphere(g, 0.1, hc, body, { scale: hs, seg: 24 })
    kit.sphere(g, 0.085, [0, 0.066, 0], body, { scale: [1.1, 0.62, 1.1], seg: 16 })
    for (let i = 0; i < 8; i++) {
      const f = (i + 0.5) / 8 * P * 2
      const sx = Math.sin(f)
      const sz = Math.cos(f)
      kit.sphere(g, 0.029, [sx * 0.098, 0.027, sz * 0.098], body, { scale: [1, 0.9, 2.1], rot: [0, f, 0], seg: 10 })
      // 卷起来的触手尖：立着的胖圈 + 紫色卷心
      ring(g, kit, 0.016, 0.0115, [sx * 0.152, 0.029, sz * 0.152], body, { rot: [0, f, -P / 2], scale: [1, 1.7, 1], seg: 12 })
      kit.cyl(g, [0.008, 0.008, 0.042], [sx * 0.152, 0.029, sz * 0.152], purple, { rot: [0, f, -P / 2], center: true, seg: 8, outline: false })
    }
    patch(g, kit, hc, 0.1, hs, [0.62, 0.6, 0.35], 0.021, purple, { seg: 10 })
    patch(g, kit, hc, 0.1, hs, [0.85, 0.25, 0.3], 0.013, purple, { seg: 8 })
    patch(g, kit, hc, 0.1, hs, [-0.65, 0.62, 0.2], 0.015, purple, { seg: 8 })
    ;[-1, 1].forEach(function (s) {
      eye(g, kit, [s * 0.035, 0.175, 0.088], 0.0135)
      patch(g, kit, hc, 0.1, hs, [s * 0.6, -0.15, 0.78], 0.016, '#FF9AB0', { sy: 0.6, seg: 10 })
    })
    smile(g, kit, [0, 0.145, 0.09], 0.03)
  },

  // 船锚：立着的深蓝船锚摆件，顶上圆环（白底红心），横杆两头圆球、中间金铆钉，杆上一道黄箍和一条浅蓝高光，
  // 下面一整片月牙锚臂，两头翘起箭头形的锚爪
  anchor: function (g, kit) {
    const navy = '#2F5592'
    const gold = '#F5C030'
    const D = 0.02
    // 锚臂 + 两个锚爪：一个轮廓挤出来（弧形带，两头各接一个朝上的箭头），底部贴地
    const cy = 0.115
    const Ro = 0.1
    const Ri = 0.086
    const aL = -P * 0.93
    const aR = -P * 0.07
    const N = 16
    const at = function (a, r, t) { return [Math.cos(a) * r - Math.sin(a) * t, cy + Math.sin(a) * r + Math.cos(a) * t] }
    const pts = []
    for (let i = 0; i <= N; i++) pts.push(at(aL + (aR - aL) * i / N, Ro, 0))
    pts.push(at(aR, Ro + 0.02, 0), at(aR, Ro + 0.006, 0.06), at(aR, Ri - 0.02, 0))
    for (let i = N; i >= 0; i--) pts.push(at(aL + (aR - aL) * i / N, Ri, 0))
    pts.push(at(aL, Ri - 0.02, 0), at(aL, Ro + 0.006, -0.06), at(aL, Ro + 0.02, 0))
    kit.extrude(g, pts, D, [0, 0, -D / 2], navy)
    // 杆 + 浅蓝高光
    kit.box(g, [0.036, 0.215, 0.044], [0, 0.02, 0], navy, { r: 0.014 })
    kit.box(g, [0.007, 0.13, 0.004], [-0.008, 0.05, 0.022], '#6E93D0', { r: 0.003, outline: false })
    // 横杆 + 两头圆球 + 中间金铆钉
    kit.box(g, [0.15, 0.03, 0.04], [0, 0.18, 0], navy, { r: 0.013 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.021, [s * 0.08, 0.195, 0], navy, { seg: 16 })
    })
    kit.cyl(g, [0.009, 0.009, 0.006], [0, 0.195, 0.024], gold, { rot: [P / 2, 0, 0], center: true, seg: 14, outline: false })
    // 黄箍
    kit.box(g, [0.044, 0.018, 0.052], [0, 0.14, 0], gold, { r: 0.006 })
    // 顶环：环里白底、中间一颗红心
    ring(g, kit, 0.033, 0.012, [0, 0.262, 0], navy, { rot: [P / 2, 0, 0], seg: 28 })
    kit.cyl(g, [0.024, 0.024, 0.012], [0, 0.262, 0], '#FFFFFF', { rot: [P / 2, 0, 0], center: true, seg: 20, outline: false })
    kit.cyl(g, [0.01, 0.01, 0.018], [0, 0.262, 0], '#E8336B', { rot: [P / 2, 0, 0], center: true, seg: 12, outline: false })
  },
}
