// 洗漱 / 工具类物品的 3D 模型（规矩见 index.js 顶部）：单位米，最长边约 0.3，底面贴 y=0，正面朝 +z
// 平躺的东西（牙刷、梳子、剪刀…）图片的“上方”朝 -z（离镜头远的一边），从斜上方看是正的。
const P = Math.PI
const W = '#FFFFFF'
const RZ = [0, 0, -P / 2] // 圆柱 / 旋转体的轴从 y 转到 +x（横躺）
const RX = [P / 2, 0, 0] // 圆柱轴转到 +z；圆环转成平躺
const FLAT = [-P / 2, 0, 0] // 挤出的平面轮廓躺平：轮廓的 y 朝 -z，厚度朝上

// 包一层：先在子组里随手搭，最后按真实顶点把整体挪到底面 y=0、水平居中（省得每件手算偏移）
function centered(build) {
  return function (g, kit) {
    const s = kit.group(g)
    build(s, kit)
    s.updateMatrixWorld(true)
    const b = new kit.THREE.Box3()
    const v = new kit.THREE.Vector3()
    s.traverse(function (o) {
      if (!o.isMesh) return
      const p = o.geometry.attributes.position
      for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld))
    })
    s.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2)
  }
}

// 小爱心轮廓（宽约 32*s，尖朝 -y）
function heart(s) {
  const pts = []
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * P * 2
    pts.push([16 * Math.pow(Math.sin(t), 3) * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) * s])
  }
  return pts
}

// 五角星轮廓
function star(r) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = P / 2 + (i * P) / 5
    const rr = i % 2 ? r * 0.45 : r
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr])
  }
  return pts
}

// 不描边的小细节
function dt(extra) {
  return Object.assign({ outline: false }, extra)
}

// 回形针中线 → 粗线轮廓（一笔画的闭合多边形，挤出后就是一根胖铁丝）
function clipOutline(hw) {
  const c = []
  const arc = function (cx, cy, r, a0, a1) {
    const n = 14
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      c.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
    }
  }
  const yT = 0.085
  const yB = -0.085
  c.push([0.031, -0.06])
  arc(0, yT, 0.031, 0, P) // 内圈顶
  arc(0.031, yB, 0.062, P, 2 * P) // 底
  arc(0, yT, 0.093, 0, P) // 外圈顶
  c.push([-0.093, -0.1])
  // 两侧各偏 hw
  const L = []
  const R = []
  for (let i = 0; i < c.length; i++) {
    const a = c[Math.max(0, i - 1)]
    const b = c[Math.min(c.length - 1, i + 1)]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    L.push([c[i][0] + nx * hw, c[i][1] + ny * hw])
    R.push([c[i][0] - nx * hw, c[i][1] - ny * hw])
  }
  return L.concat(R.reverse())
}

module.exports = {
  // 牙刷：平躺斜放（刷头朝右上），天蓝手柄尾巴胖、往脖子收细（压扁的旋转体，圆滚滚的），椭圆刷头托着白色刷毛块、顶上一排小毛团；
  // 手柄上深蓝小爱心（尖朝尾巴）和一道高光
  toothbrush: centered(function (g, kit) {
    const s = kit.group(g, [0, 0, 0], 0.4)
    const blue = '#4DA6F5'
    const deep = '#2F7FD8'
    const K = 0.6 // 手柄压扁
    const cy = 0.034 * K
    kit.lathe(s, [[0.001, 0], [0.018, 0.002], [0.029, 0.012], [0.034, 0.032], [0.034, 0.062], [0.03, 0.1], [0.022, 0.14], [0.016, 0.168], [0.0135, 0.19], [0.0135, 0.215]], [-0.16, cy, 0], blue, { rot: RZ, scale: [K, 1, 1], seg: 24, double: false })
    kit.sphere(s, 0.03, [0.095, cy, 0], blue, { scale: [1.5, 0.62, 0.9], seg: 20 })
    kit.box(s, [0.072, 0.036, 0.042], [0.097, cy + 0.01, 0], W, { r: 0.014 })
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 2; j++) {
        kit.sphere(s, 0.0125, [0.071 + i * 0.0173, cy + 0.046, (j - 0.5) * 0.02], W, dt({ scale: [1, 0.7, 1], seg: 12 }))
      }
    }
    kit.extrude(s, heart(0.0011), 0.003, [-0.108, 2 * cy - 0.002, 0], deep, dt({ rot: [-P / 2, 0, -P / 2], bevel: false }))
    kit.sphere(s, 0.01, [-0.03, 2 * cy - 0.004, -0.011], W, dt({ scale: [3.6, 0.25, 0.45], seg: 8 }))
  }),

  // 梳子：平躺，珊瑚粉，半圆梳背在后、7 根胖梳齿朝前；齿根深粉压条、梳背高光、中间小爱心、两颗白水钻
  comb: centered(function (g, kit) {
    const pink = '#FF9A8F'
    const deep = '#EE7468'
    const light = '#FFD3CC'
    const Wd = 0.135
    const H = 0.09
    const arch = [[-Wd, 0], [Wd, 0]]
    for (let i = 1; i < 30; i++) {
      const x = Wd - (2 * Wd * i) / 30
      arch.push([x, H * Math.sqrt(1 - Math.pow(Math.abs(x / Wd), 3))])
    }
    kit.extrude(g, arch, 0.014, [0, 0.015, 0], pink, { rot: FLAT })
    for (let i = 0; i < 7; i++) {
      kit.box(g, [0.022, 0.03, 0.13], [-0.12 + i * 0.04, 0, 0.055], pink, { r: 0.0105 })
    }
    kit.box(g, [0.27, 0.034, 0.02], [0, 0.002, 0.005], deep, dt({ r: 0.009 }))
    kit.box(g, [0.15, 0.004, 0.01], [0, 0.043, -0.072], light, dt({ r: 0.002 }))
    kit.extrude(g, heart(0.0013), 0.003, [0, 0.043, -0.038], light, dt({ rot: FLAT, bevel: false }))
    ;[-1, 1].forEach(function (k) {
      kit.sphere(g, 0.009, [k * 0.075, 0.044, -0.03], W, dt({ scale: [1, 0.55, 1], seg: 12 }))
    })
  }),

  // 手镜：平躺略斜，珊瑚红椭圆镜框（胖圆边）一圈黄小圆点、淡蓝镜面两道高光；红手柄带深红箍、末端黄圆球
  mirror: centered(function (g, kit) {
    const s = kit.group(g, [0, 0, 0], 0.35)
    const red = '#F45B69'
    const dark = '#D63E50'
    const glass = '#BDE8FF'
    const yel = '#FFD84A'
    const R = 0.066
    const k = 1.25
    kit.cyl(s, [R + 0.014, R + 0.014, 0.022], [0, 0, 0], red, { scale: [1, 1, k], seg: 32 })
    kit.torus(s, R + 0.004, 0.018, [0, 0.022, 0], red, { rot: RX, scale: [1, k, 1] })
    kit.cyl(s, [R - 0.004, R - 0.004, 0.03], [0, 0, 0], glass, dt({ scale: [1, 1, k], seg: 32 }))
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * P * 2 + 0.3
      kit.sphere(s, 0.0085, [Math.cos(a) * (R + 0.004), 0.0395, Math.sin(a) * (R + 0.004) * k], yel, dt({ seg: 10 }))
    }
    kit.sphere(s, 0.03, [-0.022, 0.03, -0.02], W, dt({ scale: [0.22, 0.1, 1], rot: [0, 0.6, 0], seg: 12 }))
    kit.sphere(s, 0.008, [-0.036, 0.03, 0.022], W, dt({ scale: [1, 0.3, 1], seg: 10 }))
    const hz = (R + 0.022) * k
    kit.cyl(s, [0.024, 0.024, 0.02], [0, 0.021, hz + 0.004], dark, dt({ rot: RX, center: true, seg: 24 }))
    kit.cyl(s, [0.019, 0.019, 0.08], [0, 0.021, hz + 0.05], red, { rot: RX, center: true, seg: 24 })
    ;[0.03, 0.07].forEach(function (d) {
      kit.cyl(s, [0.0205, 0.0205, 0.008], [0, 0.021, hz + d], dark, dt({ rot: RX, center: true, seg: 24 }))
    })
    kit.sphere(s, 0.024, [0, 0.024, hz + 0.1], yel, { seg: 20 })
  }),

  // 肥皂：玫红椭圆小皂碟（厚圆边）里躺一块圆角胖粉皂，皂顶一圈浅粉内框、正面一道高光；
  // 左上一团白泡沫（大中小三朵），右后一大一小两颗淡蓝泡泡叠着（带白高光）
  soap: centered(function (g, kit) {
    const dish = '#EE6F8E'
    const pink = '#FFA6BB'
    const rim = '#FFDDE6'
    const bub = '#C4E7FF'
    kit.lathe(g, [[0.001, 0], [0.1, 0], [0.122, 0.01], [0.134, 0.026], [0.136, 0.034], [0.129, 0.038], [0.12, 0.031], [0.1, 0.019], [0.001, 0.019]], [0, 0, 0], dish, { scale: [1, 1, 0.66], seg: 40, double: false })
    // 圆角皂块（直边、顶面平）+ 顶面浅粉内框（贴纸上那圈线）+ 正面一道高光
    kit.box(g, [0.19, 0.056, 0.114], [0, 0.016, 0], pink, { r: 0.026 })
    kit.box(g, [0.134, 0.004, 0.066], [0, 0.0695, 0], rim, dt({ r: 0.022 }))
    kit.box(g, [0.12, 0.0045, 0.052], [0, 0.0695, 0], pink, dt({ r: 0.016 }))
    kit.sphere(g, 0.018, [-0.052, 0.046, 0.057], rim, dt({ scale: [1.5, 0.3, 0.2], seg: 12 }))
    // 泡沫
    ;[[-0.058, 0.082, -0.014, 0.028], [-0.026, 0.078, -0.024, 0.021], [-0.087, 0.077, 0.002, 0.02]].forEach(function (f) {
      kit.sphere(g, f[3], [f[0], f[1], f[2]], W, { scale: [1, 0.82, 1], seg: 18 })
    })
    // 泡泡
    ;[[0.058, 0.0915, -0.014, 0.024], [0.0806, 0.1193, -0.02, 0.014]].forEach(function (b) {
      kit.sphere(g, b[3], [b[0], b[1], b[2]], bub, { seg: 20 })
      kit.sphere(g, b[3] * 0.28, [b[0] - b[3] * 0.4, b[1] + b[3] * 0.45, b[2] + b[3] * 0.75], W, dt({ seg: 8 }))
    })
  }),

  // 牙膏：平躺斜放，扁圆管身前白后蓝（粉色腰带、白色商标贴、两道粉字），尾部奶白压封带三道纹，青绿螺纹盖
  toothpaste: centered(function (g, kit) {
    const s = kit.group(g, [0, 0, 0], -0.35)
    const blue = '#3E9BF0'
    const cream = '#FFF1D0'
    const pink = '#FF8FA6'
    const teal = '#22B8A6'
    const tealD = '#14917F'
    const F = 0.76
    const R = 0.05
    const cy = R * F
    const sc = [F, 1, 1]
    const x0 = -0.1
    kit.lathe(s, [[0.024, 0], [0.04, 0.02], [0.048, 0.045], [0.05, 0.07], [0.05, 0.1]], [x0, cy, 0], W, { rot: RZ, scale: sc, seg: 32, double: false })
    kit.lathe(s, [[0.05, 0.1], [0.05, 0.165], [0.046, 0.185], [0.034, 0.198], [0.022, 0.204]], [x0, cy, 0], blue, { rot: RZ, scale: sc, seg: 32, double: false })
    kit.cyl(s, [0.051, 0.051, 0.018], [x0 + 0.06, cy, 0], pink, dt({ rot: RZ, scale: sc, center: true, seg: 32 }))
    kit.box(s, [0.034, 0.018, 0.104], [x0 - 0.012, cy - 0.009, 0], cream, { r: 0.008 })
    ;[-0.022, -0.012, -0.002].forEach(function (d) {
      kit.box(s, [0.003, 0.003, 0.09], [x0 + d, cy + 0.008, 0], '#E8D2A2', dt({ r: 0.001 }))
    })
    kit.sphere(s, 0.03, [x0 + 0.135, 2 * cy - 0.001, 0], W, dt({ scale: [1.2, 0.12, 0.62], seg: 20 }))
    ;[-0.006, 0.006].forEach(function (d) {
      kit.box(s, [0.034, 0.003, 0.005], [x0 + 0.135, 2 * cy + 0.0015, d], pink, dt({ r: 0.001 }))
    })
    kit.cyl(s, [0.022, 0.022, 0.012], [x0 + 0.208, cy, 0], blue, dt({ rot: RZ, center: true, seg: 24 }))
    const C = cy
    kit.lathe(s, [[0.0, 0], [C - 0.002, 0], [C, 0.004], [C, 0.044], [C - 0.006, 0.052], [0, 0.054]], [x0 + 0.212, cy, 0], teal, { rot: RZ, seg: 32, double: false })
    ;[-0.024, -0.012, 0, 0.012, 0.024].forEach(function (z) {
      kit.box(s, [0.034, 0.004, 0.004], [x0 + 0.236, cy + Math.sqrt(C * C - z * z) - 0.002, z], tealD, dt({ r: 0.0015 }))
    })
  }),

  // 洗发水：立着的淡紫方胖瓶，深紫螺口和按压泵头（出液嘴朝左、嘴尖朝下），正面奶白标签（紫边框、绿色波浪），螺口竖纹、侧面高光
  shampoo: centered(function (g, kit) {
    const lav = '#B9A4F5'
    const pur = '#8A68E6'
    const frame = '#9D84EE'
    const cream = '#FFF9EC'
    const green = '#7ED6A6'
    kit.box(g, [0.18, 0.2, 0.11], [0, 0, 0], lav, { r: 0.028 })
    kit.cyl(g, [0.046, 0.04, 0.012], [0, 0.198, 0], pur, { seg: 32 })
    kit.cyl(g, [0.036, 0.036, 0.028], [0, 0.205, 0], pur, { seg: 32 })
    for (let i = 0; i < 6; i++) {
      const a = -P / 2 + ((i - 2.5) / 6) * P * 0.9
      kit.box(g, [0.004, 0.022, 0.004], [Math.sin(a + P / 2) * 0.036, 0.208, Math.cos(a + P / 2) * 0.036], '#7552D4', dt({ r: 0.0015 }))
    }
    kit.cyl(g, [0.011, 0.011, 0.04], [0, 0.228, 0], '#E6DCFF', { seg: 16 })
    kit.box(g, [0.072, 0.034, 0.052], [0, 0.262, 0], pur, { r: 0.015 })
    kit.cyl(g, [0.011, 0.011, 0.075], [-0.072, 0.281, 0], pur, { rot: [0, 0, P / 2], center: true, seg: 16 })
    kit.cyl(g, [0.01, 0.011, 0.024], [-0.104, 0.262, 0], pur, { seg: 16 })
    kit.box(g, [0.135, 0.13, 0.008], [0, 0.034, 0.053], frame, dt({ r: 0.012 }))
    kit.box(g, [0.121, 0.116, 0.008], [0, 0.041, 0.056], cream, dt({ r: 0.01 }))
    const wave = [[-0.056, 0.006], [0.056, 0.006]]
    for (let i = 0; i <= 16; i++) {
      const x = 0.056 - (0.112 * i) / 16
      wave.push([x, 0.034 + 0.008 * Math.sin((x / 0.056) * P * 1.2)])
    }
    kit.extrude(g, wave, 0.003, [0, 0.041, 0.06], green, dt({ bevel: false }))
    kit.box(g, [0.01, 0.07, 0.004], [-0.075, 0.07, 0.052], W, dt({ r: 0.003 }))
  }),

  // 纸巾：立着的天蓝纸巾盒（深蓝底边），顶上浅蓝面板、深蓝椭圆出纸口，一团白纸巾冒出三片胖水滴形的软尖（中间高、两边外倒），正面白/黄两颗小圆点和高光
  tissue: centered(function (g, kit) {
    const blue = '#7CCDF5'
    const deep = '#4FA9E0'
    const light = '#B8E6FC'
    kit.box(g, [0.28, 0.13, 0.17], [0, 0, 0], blue, { r: 0.03 })
    kit.box(g, [0.286, 0.024, 0.176], [0, 0, 0], deep, { r: 0.012 })
    kit.box(g, [0.226, 0.008, 0.12], [0, 0.126, 0], light, dt({ r: 0.006 }))
    kit.cyl(g, [0.05, 0.05, 0.006], [0, 0.131, 0], deep, dt({ scale: [1.8, 1, 0.52], seg: 32 }))
    // 纸巾：出纸口一团白色软垫，冒出三片压扁的水滴形软尖（中间最高、两边外倒）
    kit.sphere(g, 0.045, [0, 0.132, 0], W, { scale: [1.7, 0.42, 0.5], seg: 24 })
    const petal = [[0.001, 0], [0.03, 0.003], [0.037, 0.018], [0.034, 0.038], [0.024, 0.06], [0.013, 0.076], [0.006, 0.084], [0.001, 0.087]]
    ;[[0, 1, 0, 0], [-0.04, 0.8, 0.006, 0.55], [0.04, 0.82, -0.004, -0.5]].forEach(function (c) {
      kit.lathe(g, petal, [c[0], 0.128, c[2]], W, { rot: [0.1, 0, c[3]], scale: [c[1], c[1], c[1] * 0.6], seg: 20, double: false })
    })
    kit.sphere(g, 0.011, [-0.108, 0.1, 0.086], W, dt({ scale: [1, 1, 0.35], seg: 12 }))
    kit.sphere(g, 0.009, [0.112, 0.042, 0.086], '#FFE066', dt({ scale: [1, 1, 0.35], seg: 12 }))
    kit.box(g, [0.05, 0.009, 0.004], [-0.06, 0.098, 0.0855], W, dt({ r: 0.003 }))
  }),

  // 吹风机：侧躺（和贴纸一个样子）：珊瑚红圆饼机身朝上那面是浅粉圆盘 + 奶白进风网（三道横条），
  // 浅粉风筒朝右、筒口一圈珊瑚红箍和深色出风口，把手朝镜头这边伸出来，上面一颗黄按钮，尾巴一小截电线头
  hairdryer: centered(function (g, kit) {
    const coral = '#FF6B86'
    const pink = '#FFB3C2'
    const cream = '#FFF1E8'
    const deep = '#E04E6C'
    const dark = '#5A3A44'
    const s = kit.group(g, [0, 0, 0], 0.22)
    const T = 0.092 // 机身厚（侧躺后的高）
    const cy = T / 2
    kit.lathe(s, [[0.001, 0], [0.058, 0], [0.073, 0.008], [0.08, 0.026], [0.08, T - 0.026], [0.073, T - 0.008], [0.058, T], [0.001, T]], [0, 0, 0], coral, { seg: 36, double: false })
    kit.cyl(s, [0.056, 0.056, 0.006], [0, T - 0.002, 0], pink, dt({ seg: 32 }))
    kit.cyl(s, [0.039, 0.039, 0.006], [0, T + 0.001, 0], cream, dt({ seg: 28 }))
    ;[[-0.017, 0.04], [0, 0.054], [0.017, 0.04]].forEach(function (b) {
      kit.box(s, [b[1], 0.004, 0.008], [0, T + 0.0055, b[0]], deep, dt({ r: 0.002 }))
    })
    // 风筒
    kit.cyl(s, [0.043, 0.039, 0.13], [0.125, cy, 0], pink, { rot: RZ, center: true, seg: 28 })
    kit.lathe(s, [[0.04, 0], [0.045, 0.004], [0.045, 0.028], [0.041, 0.032], [0.001, 0.032]], [0.183, cy, 0], coral, { rot: RZ, seg: 28, double: false })
    kit.cyl(s, [0.033, 0.033, 0.004], [0.2155, cy, 0], dark, dt({ rot: RZ, center: true, seg: 24 }))
    kit.sphere(s, 0.022, [0.125, cy + 0.039, -0.006], W, dt({ scale: [1.8, 0.14, 0.4], seg: 12 }))
    // 把手（朝 +z，略斜）+ 按钮 + 电线头
    const h = kit.group(s, [0.004, 0, 0.05], 0.1)
    kit.lathe(h, [[0.001, 0], [0.029, 0], [0.029, 0.135], [0.025, 0.15], [0.016, 0.159], [0.001, 0.161]], [0, cy, 0], coral, { rot: RX, seg: 24, double: false })
    kit.sphere(h, 0.013, [0, cy + 0.027, 0.07], '#FFD84A', dt({ scale: [1, 0.5, 1.7], seg: 14 }))
    kit.cyl(h, [0.009, 0.009, 0.024], [0, cy, 0.17], dark, { rot: RX, center: true, seg: 10 })
  }),

  // 剪刀：平躺，张开的 X 形；两片银刀刃（高光条）朝后，红色手柄两个椭圆指环（里面洋红），中间深灰铆钉
  scissors: centered(function (g, kit) {
    const steel = '#CDD5E0'
    const red = '#F2475E'
    const mag = '#E8337A'
    const blade = [[-0.014, -0.03], [0.014, -0.03], [0.016, 0.03], [0.014, 0.1], [0.01, 0.15], [0.005, 0.18], [0, 0.19],
      [-0.005, 0.18], [-0.01, 0.15], [-0.014, 0.1], [-0.016, 0.03]]
    const sc = kit.group(g, [0, 0, 0], -0.85)
    ;[1, -1].forEach(function (k, i) {
      const h = kit.group(sc, [0, i * 0.006, 0], -k * 0.27)
      kit.extrude(h, blade, 0.004, [0, 0.015, 0], steel, { rot: FLAT })
      kit.box(h, [0.005, 0.003, 0.11], [k * 0.003, 0.033, -0.09], W, dt({ r: 0.0015 }))
      const rx = -k * 0.04
      const rz = 0.095
      const b = Math.atan2(rx, rz)
      kit.cyl(h, [0.012, 0.012, 0.05], [rx * 0.42, 0.013, rz * 0.42], red, { rot: [P / 2, 0, -b], center: true, seg: 16 })
      kit.torus(h, 0.033, 0.013, [rx, 0.012, rz], red, { rot: [P / 2, 0, -b], scale: [1, 1.25, 0.9] })
      kit.cyl(h, [0.026, 0.026, 0.01], [rx, 0.002, rz], mag, dt({ scale: [1, 1, 1.25], rot: [0, b, 0], seg: 24 }))
    })
    kit.cyl(g, [0.013, 0.013, 0.007], [0, 0.039, 0], '#7C8796', { seg: 20 })
    kit.sphere(g, 0.004, [-0.004, 0.047, -0.004], W, dt({ seg: 8 }))
  }),

  // 蜡笔：平躺略斜，紫色蜡身（圆头尖），淡紫纸套两头深紫箍，纸套上白色椭圆商标+紫色小星星，尖头一点高光
  crayon: centered(function (g, kit) {
    const s = kit.group(g, [0, 0, 0], 0.3)
    const pur = '#7C4DDB'
    const lav = '#D9C6FF'
    const dark = '#5E34B8'
    const R = 0.037
    const cy = R + 0.004
    const x0 = -0.15
    kit.lathe(s, [[0, 0], [0.026, 0], [0.034, 0.006], [R, 0.014], [R, 0.215], [0.034, 0.222], [0.012, 0.284], [0.006, 0.292], [0, 0.295]], [x0, cy, 0], pur, { rot: RZ, seg: 32, double: false })
    kit.cyl(s, [R + 0.004, R + 0.004, 0.16], [x0 + 0.11, cy, 0], lav, { rot: RZ, center: true, seg: 32 })
    ;[0.04, 0.18].forEach(function (h) {
      kit.cyl(s, [R + 0.0058, R + 0.0058, 0.014], [x0 + h, cy, 0], dark, dt({ rot: RZ, center: true, seg: 32 }))
    })
    kit.sphere(s, 0.03, [x0 + 0.11, 2 * cy - 0.002, 0], '#F7F1FF', dt({ scale: [1.3, 0.12, 0.55], seg: 20 }))
    kit.extrude(s, star(0.01), 0.002, [x0 + 0.11, 2 * cy + 0.0005, 0], pur, dt({ rot: FLAT, bevel: false }))
    kit.sphere(s, 0.012, [x0 + 0.245, cy + 0.019, 0.008], W, dt({ scale: [1.6, 0.3, 0.5], rot: [0, 0, -0.35], seg: 10 }))
  }),

  // 放大镜：平躺，黄色胖圆框（内圈深黄细边）、淡蓝镜片两道高光，柄朝右下：黄色套箍、珊瑚红手柄两道深红箍、圆头
  magnifier: centered(function (g, kit) {
    const yel = '#FFC233'
    const gold = '#F0A21A'
    const glass = '#BDE7FF'
    const red = '#F25A6B'
    const redD = '#D63A50'
    kit.torus(g, 0.08, 0.022, [0, 0.022, 0], yel, { rot: RX })
    kit.cyl(g, [0.074, 0.074, 0.026], [0, 0, 0], glass, dt({ seg: 32 }))
    kit.torus(g, 0.062, 0.004, [0, 0.026, 0], gold, dt({ rot: RX }))
    kit.sphere(g, 0.034, [-0.02, 0.026, -0.022], W, dt({ scale: [0.22, 0.12, 1], rot: [0, -0.75, 0], seg: 12 }))
    kit.sphere(g, 0.008, [-0.042, 0.026, 0.012], W, dt({ scale: [1, 0.3, 1], seg: 10 }))
    const h = kit.group(g, [0, 0.022, 0], -0.45)
    kit.cyl(h, [0.018, 0.018, 0.04], [0.112, 0, 0], yel, { rot: RZ, center: true, seg: 24 })
    kit.cyl(h, [0.022, 0.022, 0.012], [0.128, 0, 0], gold, dt({ rot: RZ, center: true, seg: 24 }))
    kit.lathe(h, [[0, 0], [0.017, 0.001], [0.021, 0.008], [0.021, 0.122], [0.018, 0.132], [0.009, 0.136], [0, 0.137]], [0.133, 0, 0], red, { rot: RZ, seg: 28, double: false })
    ;[0.022, 0.105].forEach(function (d) {
      kit.cyl(h, [0.0225, 0.0225, 0.008], [0.133 + d, 0, 0], redD, dt({ rot: RZ, center: true, seg: 24 }))
    })
    kit.sphere(h, 0.012, [0.195, 0.018, 0.006], W, dt({ scale: [2.2, 0.3, 0.5], seg: 10 }))
  }),

  // 锤子：平躺斜放。银灰锤头：中间方块、左边细颈接深灰圆锤面、右边一片往下弯收尖的羊角；木柄两道木纹，红色胖握把三道防滑纹
  hammer: centered(function (g, kit) {
    const s = kit.group(g, [0, 0, 0], 0.3)
    const steel = '#C9D1DC'
    const steelD = '#8E99AA'
    const wood = '#E8A55C'
    const woodD = '#C4823F'
    const red = '#F04A5A'
    const H = 0.06 // 锤头厚
    const cy = H / 2
    const zH = -0.11
    kit.box(s, [0.076, H, 0.064], [0, 0, zH], steel, { r: 0.015 })
    kit.cyl(s, [0.024, 0.024, 0.04], [-0.05, cy, zH], steel, { rot: RZ, center: true, seg: 24 })
    kit.lathe(s, [[0.001, 0], [0.025, 0], [0.03, 0.005], [0.03, 0.033], [0.025, 0.038], [0.001, 0.038]], [-0.104, cy, zH], steelD, { rot: RZ, seg: 28, double: false })
    // 羊角：沿一条往下弯的中线，越往尖越窄。kit 的倒角固定 0.015 太粗：轮廓放大 3 倍挤出、整体缩回 1/3
    const L = []
    const R = []
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      const u = 1 - t
      const x = u * u * 0.025 + 2 * u * t * 0.125 + t * t * 0.172
      const y = 2 * u * t * 0.02 + t * t * -0.07
      const dx = 2 * u * (0.125 - 0.025) + 2 * t * (0.172 - 0.125)
      const dy = 2 * u * 0.02 + 2 * t * (-0.07 - 0.02)
      const len = Math.hypot(dx, dy)
      const hw = 0.024 * Math.pow(u, 0.75)
      L.push([x - (dy / len) * hw, y + (dx / len) * hw])
      if (i < 14) R.push([x + (dy / len) * hw, y - (dx / len) * hw])
    }
    const claw = L.concat(R.reverse()).map(function (p) { return [p[0] * 3, p[1] * 3] })
    kit.extrude(s, claw, (H - 0.034) * 3, [0, 0.017, zH], steel, { rot: FLAT, scale: [1 / 3, 1 / 3, 1 / 3] })
    kit.cyl(s, [0.009, 0.009, 0.003], [0.004, H - 0.001, zH], steelD, dt({ seg: 12 }))
    kit.box(s, [0.05, 0.003, 0.007], [-0.004, H - 0.001, zH - 0.02], W, dt({ r: 0.002 }))
    // 木柄 + 握把
    kit.cyl(s, [0.02, 0.02, 0.19], [0, cy, zH + 0.115], wood, { rot: RX, center: true, seg: 20 })
    ;[-0.006, 0.006].forEach(function (x, i) {
      kit.box(s, [0.003, 0.003, 0.05 + i * 0.03], [x, cy + 0.0178, zH + 0.085 + i * 0.015], woodD, dt({ r: 0.0012 }))
    })
    kit.lathe(s, [[0.001, 0], [0.023, 0], [0.028, 0.007], [0.028, 0.085], [0.022, 0.1], [0.012, 0.106], [0.001, 0.107]], [0, cy, zH + 0.162], red, { rot: RX, seg: 24, double: false })
    ;[0.188, 0.211, 0.234].forEach(function (d) {
      kit.cyl(s, [0.0292, 0.0292, 0.007], [0, cy, zH + d], '#C93445', dt({ rot: RX, center: true, seg: 24 }))
    })
  }),

  // 胶带：竖着立起的橙黄胶带卷（轴朝镜头），正面两圈浅色层纹，牛皮纸芯中间是空的；胶带头从底下拉出来平铺在地上，末端锯齿
  tape: centered(function (g, kit) {
    const s = kit.group(g, [0, 0.12, 0])
    const tape = '#FFB21F'
    const ring = '#FFD25A'
    const kraft = '#D79A5C'
    const T = 0.09
    kit.lathe(s, [[0.06, 0], [0.11, 0], [0.12, 0.008], [0.12, T - 0.008], [0.11, T], [0.06, T], [0.06, 0]], [0, 0, -T / 2], tape, { rot: RX, seg: 32, double: false })
    kit.lathe(s, [[0.046, -0.004], [0.06, -0.004], [0.06, T + 0.004], [0.046, T + 0.004], [0.046, -0.004]], [0, 0, -T / 2], kraft, { rot: RX, seg: 32, double: false })
    ;[0.08, 0.1].forEach(function (r) {
      kit.torus(s, r, 0.003, [0, 0, T / 2 + 0.001], ring, dt())
    })
    kit.sphere(s, 0.016, [-0.06, 0.06, T / 2 + 0.002], W, dt({ scale: [1.6, 0.6, 0.15], rot: [0, 0, 0.7], seg: 10 }))
    const tail = [[-0.025, 0], [0.025, 0], [0.025, 0.08]]
    for (let i = 0; i <= 4; i++) tail.push([0.025 - i * 0.0125, i % 2 ? 0.09 : 0.08])
    kit.extrude(s, tail, 0.003, [0, -0.12, 0.03], '#FFD86A', { rot: [P / 2, 0, 0], bevel: false })
  }),

  // 回形针：平躺斜放的天蓝色胖回形针（两圈 U 形），直边上浅蓝高光
  clip: centered(function (g, kit) {
    const s = kit.group(g, [0, 0, 0], 1.0)
    const blue = '#3D8DF0'
    const hl = '#A8D2FF'
    kit.extrude(s, clipOutline(0.005), 0.008, [0, 0.015, 0], blue, { rot: FLAT })
    ;[[-0.093, 0, 0.13], [0.093, 0, 0.12], [-0.031, 0, 0.12]].forEach(function (l) {
      kit.box(s, [0.006, 0.003, l[2]], [l[0] - 0.004, 0.038, -l[1]], hl, dt({ r: 0.0015 }))
    })
  }),

  // 钥匙：平躺斜放的胖金钥匙（头朝右后、齿朝左前，和贴纸一样）。四瓣花形钥匙头，中间玫红花窗（深金边）里一颗金爱心；
  // 颈部一道胖深金箍，粗方杆圆头，杆左侧两颗大齿（中间留缺口），杆上和花瓣上浅黄高光
  key: centered(function (g, kit) {
    const s = kit.group(g, [0, 0, 0], -0.62)
    const gold = '#FFC83A'
    const goldD = '#E39A1E'
    const mag = '#F0368A'
    const hi = '#FFF1A8'
    // 四瓣花轮廓：4 个圆瓣 + 瓣间圆角（谷底没有尖角，描边不会折出黑道）。k 缩放
    const flower = function (k) {
      const d = 0.038 * k
      const rc = 0.028 * k
      const fr = 0.034 * k // 瓣间圆角半径
      const t = (d + Math.sqrt(2 * (rc + fr) * (rc + fr) - d * d)) / 2 // 45° 谷的圆角圆心 (t,t)
      const w = rc / (rc + fr)
      const half = P / 4 - Math.atan2(w * t, d + w * (t - d)) // 圆角弧（两切点之间）的半张角
      const pts = []
      for (let i = 0; i < 96; i++) {
        const a = (i / 96) * P * 2
        const v = Math.round((a - P / 4) / (P / 2)) * (P / 2) + P / 4 // 最近的谷
        let r = 0
        if (Math.abs(a - v) < half) {
          const bq = t * Math.SQRT2 * Math.cos(a - v)
          r = bq - Math.sqrt(bq * bq - 2 * t * t + fr * fr)
        } else {
          for (let j = 0; j < 4; j++) {
            const q = d * Math.sin(a - (j * P) / 2)
            if (Math.abs(q) < rc) r = Math.max(r, d * Math.cos(a - (j * P) / 2) + Math.sqrt(rc * rc - q * q))
          }
        }
        pts.push([Math.cos(a) * r, Math.sin(a) * r])
      }
      return pts
    }
    const bz = -0.092 // 钥匙头中心
    const T = 0.034 // 钥匙头厚
    kit.extrude(s, flower(1), T - 0.03, [0, 0.015, bz], gold, { rot: FLAT })
    kit.extrude(s, flower(0.8), 0.002, [0, T - 0.0005, bz], goldD, dt({ rot: FLAT, bevel: false }))
    kit.extrude(s, flower(0.68), 0.0026, [0, T - 0.0005, bz], mag, dt({ rot: FLAT, bevel: false }))
    kit.extrude(s, heart(0.00134), 0.003, [0, T, bz + 0.0025], goldD, dt({ rot: FLAT, bevel: false }))
    kit.extrude(s, heart(0.00108), 0.006, [0, T, bz + 0.002], gold, dt({ rot: FLAT, bevel: false }))
    kit.sphere(s, 0.008, [-0.05, T, bz - 0.004], hi, dt({ scale: [0.6, 0.25, 1.3], seg: 10 }))
    // 颈 + 一道胖箍（缩小后细箍会糊成墨线）
    kit.box(s, [0.05, 0.03, 0.05], [0, 0, -0.004], gold, { r: 0.01 })
    kit.box(s, [0.06, 0.034, 0.022], [0, 0, 0.007], goldD, { r: 0.009 })
    // 杆 + 齿
    kit.box(s, [0.04, 0.03, 0.15], [0, 0, 0.09], gold, { r: 0.013 })
    kit.box(s, [0.04, 0.03, 0.026], [-0.03, 0, 0.145], gold, { r: 0.009 })
    kit.box(s, [0.03, 0.03, 0.02], [-0.026, 0, 0.104], gold, { r: 0.008 })
    kit.box(s, [0.007, 0.003, 0.1], [0.009, 0.029, 0.085], hi, dt({ r: 0.0015 }))
  }),
}
