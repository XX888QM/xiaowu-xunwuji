// 办公文具组 3D 模型：电脑 钢笔 记事本 键盘 手机 眼镜 订书机 橡皮 尺子 鼠标 耳机 手表 计算器 铅笔
// 规矩同 index.js 的样品：单位米、最长边约 0.3、底面贴 y=0、水平居中、正面朝 +z（镜头那边）。
// 平躺的东西“上方”（屏幕顶、表盘 12 点）朝 -z，镜头从前上方看过去正好是正的。
// 小细节（按键、刻度、高光、花纹）一律 outline:false，免得描边糊成一团。
const P = Math.PI
const X = [0, 0, -P / 2] // 圆柱横放、顶端朝 +x
const Z = [P / 2, 0, 0] // 圆柱横放、顶端朝 +z
const FLAT = [-P / 2, 0, 0] // 挤出的平面图形躺平（图形的 +y 朝 -z，厚度朝上）
const NO = { outline: false }

function o(extra) { return Object.assign({}, NO, extra) }

// 心形轮廓，宽约 1.9s、高约 1.7s，中心在原点、尖朝 -y
function heart(s) {
  const pts = []
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * 2 * P
    const x = 16 * Math.pow(Math.sin(t), 3)
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5
    pts.push([(-x * s) / 17, (y * s) / 17])
  }
  return pts
}

// 五角星轮廓
function star(r) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = P / 2 + (i * P) / 5
    const k = i % 2 ? r * 0.45 : r
    pts.push([Math.cos(a) * k, Math.sin(a) * k])
  }
  return pts
}

// 圆弧带（耳机头梁）：圆心 (0,cy)，半径 r1~r2，角度 a0→a1，两端再直着往下伸到 yb（yb=null 不伸）
function arcBand(cy, r1, r2, a0, a1, yb, n) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    pts.push([Math.cos(a) * r2, cy + Math.sin(a) * r2])
  }
  if (yb != null) {
    pts.push([Math.cos(a1) * r2, yb])
    pts.push([Math.cos(a1) * r1, yb])
  }
  for (let i = n; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / n
    pts.push([Math.cos(a) * r1, cy + Math.sin(a) * r1])
  }
  if (yb != null) {
    pts.push([Math.cos(a0) * r1, yb])
    pts.push([Math.cos(a0) * r2, yb])
  }
  return pts
}

module.exports = {
  // 电脑：奶油色笔记本电脑，屏幕掀开约 100°，天蓝屏幕带高光，键盘、触控板、转轴、摄像头
  computer: function (g, kit) {
    const shell = '#F6E2BC'
    const tan = '#E3C38F'
    const scr = '#8DD2FF'
    const ink = kit.pal.ink
    const zf = 0.022 // 整体往前挪一点，让掀起的屏幕和底座一起居中
    // 底座
    kit.box(g, [0.3, 0.022, 0.2], [0, 0, zf], shell, { r: 0.011 })
    kit.box(g, [0.04, 0.008, 0.006], [0, 0.007, zf + 0.099], tan, o({ r: 0.003 })) // 前沿开盖缺口
    // 键盘：4 排，末排中间是长空格键
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        if (row === 3 && col > 2 && col < 7) continue
        kit.box(g, [0.021, 0.006, 0.017], [(col - 4.5) * 0.0262, 0.02, zf - 0.072 + row * 0.0215], tan, o({ r: 0.003 }))
      }
    }
    kit.box(g, [0.1, 0.006, 0.017], [0, 0.02, zf - 0.072 + 3 * 0.0215], tan, o({ r: 0.003 }))
    // 触控板 + 两颗小按键
    kit.box(g, [0.096, 0.004, 0.05], [0, 0.0205, zf + 0.06], tan, o({ r: 0.002 }))
    kit.box(g, [0.006, 0.002, 0.006], [0.12, 0.022, zf + 0.085], '#7BD99A', o({ r: 0.001 })) // 指示灯
    // 屏幕（绕后沿转轴掀开）
    const a = 0.2
    const H = 0.19
    const t = 0.014
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    const hz = zf - 0.1 + t / 2
    function lid(up, out, x) { return [x || 0, 0.022 + up * ca + out * sa, hz - up * sa + out * ca] }
    kit.cyl(g, [0.009, 0.009, 0.24], [0, 0.024, hz], tan, { rot: X, center: true, seg: 24 }) // 转轴
    kit.box(g, [0.3, H, t], lid(H / 2, 0), shell, { r: 0.01, rot: [-a, 0, 0], center: true })
    kit.box(g, [0.262, 0.148, 0.004], lid(H / 2 + 0.006, t / 2), scr, o({ r: 0.0015, rot: [-a, 0, 0], center: true, emissive: '#5DB9F5', emissiveIntensity: 0.45 }))
    // 屏幕高光：两道斜白条
    kit.box(g, [0.014, 0.1, 0.002], lid(H / 2 + 0.02, t / 2 + 0.002, -0.07), '#FFFFFF', o({ r: 0.0008, rot: [-a, 0, -0.55], center: true, emissive: '#FFFFFF', emissiveIntensity: 0.5 }))
    kit.box(g, [0.006, 0.07, 0.002], lid(H / 2 + 0.03, t / 2 + 0.002, -0.042), '#FFFFFF', o({ r: 0.0008, rot: [-a, 0, -0.55], center: true, emissive: '#FFFFFF', emissiveIntensity: 0.5 }))
    kit.sphere(g, 0.0045, lid(H - 0.011, t / 2), ink, o({ seg: 10 })) // 摄像头
  },

  // 钢笔：平躺，深蓝笔帽+金笔夹金环，亮蓝笔杆，银色扁铲笔尖带笔缝
  pen: function (g, kit) {
    const navy = '#2F3D93'
    const blue = '#4E66DC'
    const gold = '#FFC233'
    const steel = '#DDE4EE'
    const ink = kit.pal.ink
    const c = 0.028
    // 笔帽
    kit.sphere(g, 0.028, [-0.124, c, 0], navy, { scale: [0.5, 1, 1], seg: 28 })
    kit.cyl(g, [0.028, 0.028, 0.1], [-0.074, c, 0], navy, { rot: X, center: true, seg: 28 })
    kit.cyl(g, [0.0295, 0.0295, 0.012], [-0.022, c, 0], gold, { rot: X, center: true, seg: 28 })
    kit.cyl(g, [0.0287, 0.0287, 0.005], [-0.11, c, 0], gold, o({ rot: X, center: true, seg: 28 }))
    // 笔夹：长条+末端小圆珠
    kit.box(g, [0.075, 0.008, 0.014], [-0.077, c + 0.024, 0], gold, { r: 0.0035 })
    kit.sphere(g, 0.0085, [-0.041, c + 0.026, 0], gold, { scale: [1, 0.8, 1], seg: 14 })
    // 笔杆、金环、握位
    kit.cyl(g, [0.026, 0.024, 0.086], [0.0245, c, 0], blue, { rot: X, center: true, seg: 28 })
    kit.cyl(g, [0.025, 0.025, 0.008], [0.0695, c, 0], gold, o({ rot: X, center: true, seg: 28 }))
    kit.cyl(g, [0.022, 0.016, 0.03], [0.0885, c, 0], navy, { rot: X, center: true, seg: 24 })
    // 笔尖：钢笔的扁铲形笔尖（平着朝上，从上面一眼看得出），下面垫一截深色笔舌；笔缝 + 透气孔
    kit.cyl(g, [0.016, 0.004, 0.046], [0.12, c - 0.007, 0], navy, { rot: X, scale: [0.7, 1, 1], center: true, seg: 16 })
    kit.extrude(g, [[0, -0.018], [0.012, -0.023], [0.028, -0.019], [0.058, -0.003], [0.058, 0.003], [0.028, 0.019], [0.012, 0.023], [0, 0.018]], 0.009, [0.098, c - 0.002, 0], steel, { rot: FLAT, bevel: false })
    kit.box(g, [0.03, 0.002, 0.0028], [0.139, c + 0.007, 0], ink, o({ r: 0 }))
    kit.sphere(g, 0.0045, [0.122, c + 0.0075, 0], ink, o({ scale: [1, 0.4, 1], seg: 10 }))
    // 笔杆高光
    kit.sphere(g, 0.004, [0.026, c + 0.017, 0.017], '#FFFFFF', o({ scale: [8, 0.8, 0.8], seg: 10 }))
  },

  // 记事本：平躺的红封面本子，奶油书页侧面有页线，封面心形、小黄花、绿叶，书签带垂下来
  notebook: function (g, kit) {
    const cover = '#F2655E'
    const page = '#FFF4DE'
    const line = '#E6CFA8'
    const cream = '#FFE5BD'
    const yellow = '#FFCB3A'
    const leaf = '#86CF6B'
    kit.box(g, [0.22, 0.012, 0.29], [0, 0, 0], cover, { r: 0.006 })
    kit.box(g, [0.205, 0.04, 0.276], [0.006, 0.009, 0], page, { r: 0.006 })
    kit.box(g, [0.22, 0.012, 0.29], [0, 0.047, 0], cover, { r: 0.006 })
    kit.box(g, [0.024, 0.059, 0.29], [-0.103, 0, 0], cover, { r: 0.011 }) // 书脊
    // 书脊上两道压线
    ;[-0.11, 0.11].forEach(function (z) {
      kit.box(g, [0.026, 0.061, 0.006], [-0.103, -0.001, z], '#D9483F', o({ r: 0.0025 }))
    })
    // 书页侧面的页线（右侧和前面）
    ;[0.019, 0.029, 0.039].forEach(function (y) {
      kit.box(g, [0.002, 0.0018, 0.26], [0.1095, y, 0], line, o({ r: 0 }))
      kit.box(g, [0.19, 0.0018, 0.002], [0.006, y, 0.1385], line, o({ r: 0 }))
    })
    const top = 0.059
    // 心形
    kit.extrude(g, heart(0.03), 0.005, [-0.035, top, -0.075], cream, o({ rot: FLAT, bevel: false }))
    // 小黄花
    for (let i = 0; i < 5; i++) {
      const an = (i / 5) * 2 * P
      kit.sphere(g, 0.014, [-0.045 + Math.cos(an) * 0.016, top + 0.001, 0.07 + Math.sin(an) * 0.016], yellow, o({ scale: [1, 0.3, 1], seg: 14 }))
    }
    kit.sphere(g, 0.009, [-0.045, top + 0.003, 0.07], cover, o({ scale: [1, 0.5, 1], seg: 12 }))
    // 绿叶枝条：从左下往右上斜着
    const phi = -0.55
    const dx = Math.sin(phi)
    const dz = Math.cos(phi)
    const cx = 0.05
    const cz = 0.035
    kit.box(g, [0.005, 0.004, 0.12], [cx, top, cz], leaf, o({ r: 0.0015, rot: phi }))
    ;[-0.035, -0.005, 0.025].forEach(function (k, i) {
      ;[-1, 1].forEach(function (s) {
        const px = cx + dx * k + Math.cos(phi) * s * 0.013
        const pz = cz + dz * k - Math.sin(phi) * s * 0.013
        kit.sphere(g, 0.016, [px, top + 0.002, pz], leaf, o({ scale: [0.45, 0.22, 1], rot: [0, phi + s * 0.75, 0], seg: 12 }))
      })
      if (i === 0) kit.sphere(g, 0.016, [cx + dx * -0.062, top + 0.002, cz + dz * -0.062], leaf, o({ scale: [0.45, 0.22, 1], rot: [0, phi, 0], seg: 12 }))
    })
    // 封面小白点
    ;[[0.03, 0.12], [0.045, 0.112], [0.06, 0.12]].forEach(function (p) {
      kit.sphere(g, 0.0035, [p[0], top + 0.001, p[1]], page, o({ scale: [1, 0.5, 1], seg: 8 }))
    })
    // 书签带：从书页里伸出来垂到桌面
    kit.box(g, [0.014, 0.003, 0.034], [0.05, 0.012, 0.15], yellow, o({ r: 0, rot: [0.75, 0, 0], center: true }))
  },

  // 键盘：平躺的奶油色键盘，4 排胖按键（长空格、宽回车），顶上小槽、小熊头，底边黄心和蓝星
  keyboard: function (g, kit) {
    const base = '#EAD0A3'
    const key = '#FFF9EE'
    const brown = '#C48A55'
    kit.box(g, [0.3, 0.022, 0.15], [0, 0, 0], base, { r: 0.012 })
    const y = 0.017
    function k(x0, x1, z) {
      kit.box(g, [x1 - x0, 0.013, 0.022], [(x0 + x1) / 2, y, z], key, o({ r: 0.006 }))
    }
    const pitch = 0.034
    const w = 0.03
    function col(i) { return (i - 3.5) * pitch }
    for (let row = 0; row < 4; row++) {
      const z = -0.039 + row * 0.026
      if (row < 2) for (let i = 0; i < 8; i++) k(col(i) - w / 2, col(i) + w / 2, z)
      if (row === 2) {
        for (let i = 0; i < 6; i++) k(col(i) - w / 2, col(i) + w / 2, z)
        k(col(6) - w / 2, col(7) + w / 2, z) // 回车
      }
      if (row === 3) {
        ;[0, 1, 6, 7].forEach(function (i) { k(col(i) - w / 2, col(i) + w / 2, z) })
        k(col(2) - w / 2, col(5) + w / 2, z) // 空格
      }
    }
    // 顶上小槽
    kit.box(g, [0.05, 0.004, 0.008], [0, 0.0205, -0.062], brown, o({ r: 0.002 }))
    // 右上角小熊头
    kit.sphere(g, 0.011, [0.122, 0.022, -0.062], brown, o({ scale: [1, 0.45, 1], seg: 14 }))
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.005, [0.122 + s * 0.009, 0.022, -0.071], brown, o({ scale: [1, 0.5, 1], seg: 10 }))
    })
    kit.sphere(g, 0.004, [0.122, 0.026, -0.058], key, o({ scale: [1.3, 0.5, 1], seg: 8 }))
    // 底边小装饰：左黄心、右蓝星
    kit.extrude(g, heart(0.007), 0.003, [-0.13, 0.021, 0.063], '#FFCB3A', o({ rot: FLAT, bevel: false }))
    kit.extrude(g, star(0.008), 0.003, [0.13, 0.021, 0.063], '#5DB7F5', o({ rot: FLAT, bevel: false }))
  },

  // 手机：平躺，深蓝边框，浅蓝屏幕上 3×4 彩色圆角图标，顶部听筒、白色小组件，底部横条，两侧红按键
  phone: function (g, kit) {
    const frame = '#3D4677'
    const scr = '#D2EEFF'
    const icons = ['#FF6B7A', '#FFC93C', '#4CC77F', '#A88CF5']
    kit.box(g, [0.155, 0.022, 0.3], [0, 0, 0], frame, { r: 0.01 })
    kit.box(g, [0.133, 0.004, 0.274], [0, 0.0205, 0], scr, o({ r: 0.0015, emissive: '#A8DCFF', emissiveIntensity: 0.3 }))
    kit.box(g, [0.042, 0.012, 0.011], [0, 0.0165, -0.121], frame, o({ r: 0.005 })) // 听筒
    kit.box(g, [0.05, 0.012, 0.011], [0, 0.0165, 0.124], frame, o({ r: 0.005 })) // 底部横条
    kit.box(g, [0.112, 0.012, 0.034], [0, 0.0165, -0.092], '#FFFFFF', o({ r: 0.005 })) // 时间小组件
    kit.box(g, [0.05, 0.012, 0.011], [-0.022, 0.0185, -0.092], frame, o({ r: 0.005 }))
    for (let row = 0; row < 4; row++) {
      for (let c = 0; c < 3; c++) {
        kit.box(g, [0.032, 0.012, 0.032], [(c - 1) * 0.042, 0.0165, -0.048 + row * 0.044], icons[(row * 3 + c) % 4], o({ r: 0.005 }))
      }
    }
    // 侧键
    ;[[-0.0795, -0.06], [-0.0795, -0.02], [0.0795, -0.045]].forEach(function (p) {
      kit.box(g, [0.008, 0.01, 0.03], [p[0], 0.006, p[1]], '#FF6B7A', o({ r: 0.0035 }))
    })
    // 屏幕高光
    kit.box(g, [0.005, 0.002, 0.05], [0.05, 0.0246, 0.11], '#FFFFFF', o({ r: 0, rot: 0.5 }))
  },

  // 眼镜：橙色圆框立在桌上，两条镜腿往后撑着，奶白镜片带高光，鼻梁、铰链
  glasses: function (g, kit) {
    const orange = '#FF8A1F'
    const dark = '#E0650C'
    const lens = '#FFF8EE'
    const zf = 0.085 // 镜框平面
    const R = 0.054
    const T = 0.013
    const cy = R + T
    ;[-1, 1].forEach(function (s) {
      const x = s * 0.08
      kit.torus(g, R, T, [x, cy, zf], orange, { scale: [1, 1, 1.35] })
      kit.cyl(g, [R, R, 0.008], [x, cy, zf], lens, o({ rot: Z, center: true, seg: 32 }))
      kit.sphere(g, 0.016, [x - 0.02, cy + 0.022, zf + 0.005], '#FFFFFF', o({ scale: [1, 0.4, 0.25], rot: [0, 0, 0.7], seg: 12 }))
      // 铰链+镜腿（斜着往后搭到桌面）+ 耳钩
      const hx = s * 0.142
      kit.box(g, [0.022, 0.018, 0.024], [hx, cy + 0.01, zf - 0.004], orange, { r: 0.007, center: true })
      kit.sphere(g, 0.003, [hx + s * 0.0115, cy + 0.01, zf - 0.004], dark, o({ seg: 8 }))
      const y0 = cy + 0.01
      const z0 = zf - 0.016
      const z1 = zf - 0.18
      const y1 = 0.016
      const L = Math.hypot(y0 - y1, z0 - z1)
      kit.box(g, [0.011, 0.013, L], [hx, (y0 + y1) / 2, (z0 + z1) / 2], orange, { r: 0.005, rot: [-Math.atan2(y0 - y1, z0 - z1), 0, 0], center: true })
      kit.sphere(g, 0.012, [hx, 0.012, z1 - 0.004], dark, { scale: [0.6, 1, 1.4], seg: 14 })
      // 鼻托
      kit.sphere(g, 0.007, [s * 0.026, cy - 0.012, zf - 0.012], lens, o({ scale: [0.6, 1, 0.6], seg: 10 }))
    })
    kit.box(g, [0.036, 0.013, 0.02], [0, cy + 0.028, zf], orange, { r: 0.006, center: true }) // 鼻梁
  },

  // 订书机：侧放（机头朝 +x），胖黄底座 + 蓝钉砧；上半截绕后轴微微张着嘴：深蓝钉仓、圆鼓鼓的蓝压盖顶着黄椭圆，
  // 机头一块黄色出钉口；后座两侧露出黄色转轴
  stapler: function (g, kit) {
    const yellow = '#FFD23F'
    const blue = '#4DB3F7'
    const deep = '#2C8BDF'
    kit.box(g, [0.28, 0.034, 0.132], [0, 0, 0], yellow, { r: 0.016 }) // 底座
    kit.box(g, [0.09, 0.012, 0.074], [0.082, 0.027, 0], deep, o({ r: 0.0055 })) // 钉砧
    kit.box(g, [0.09, 0.08, 0.112], [-0.088, 0.026, 0], deep, { r: 0.022 }) // 后座
    // 转轴：横穿后座的黄圆柱，两头各一颗橙色小钮
    const px = -0.1
    const py = 0.088
    kit.cyl(g, [0.023, 0.023, 0.13], [px, py, 0], yellow, { rot: Z, center: true, seg: 20 })
    ;[-1, 1].forEach(function (s) {
      kit.sphere(g, 0.009, [px, py, s * 0.065], '#FF9A2E', o({ scale: [1, 1, 0.5], seg: 12 }))
    })
    // 上半截（钉仓 + 压盖）整体绕转轴抬起一点
    const u = kit.group(g, [px, py, 0], 0)
    u.rotation.z = 0.13
    kit.box(u, [0.2, 0.05, 0.086], [0.1, -0.032, 0], deep, { r: 0.012 }) // 钉仓
    kit.box(u, [0.03, 0.064, 0.094], [0.204, -0.038, 0], yellow, { r: 0.011 }) // 出钉口
    kit.box(u, [0.005, 0.009, 0.05], [0.2185, -0.016, 0], kit.pal.ink, o({ r: 0.002 }))
    // 压盖：横放的胖胶囊（旋转体压扁成椭圆截面），比方盒圆润
    kit.lathe(u, [[0.001, 0], [0.028, 0.003], [0.046, 0.013], [0.056, 0.03], [0.06, 0.052], [0.06, 0.212], [0.056, 0.234], [0.046, 0.251], [0.028, 0.261], [0.001, 0.264]], [-0.028, 0.042, 0], blue, { rot: X, scale: [0.66, 1, 1], seg: 28, double: false })
    kit.sphere(u, 0.05, [0.1, 0.076, 0], yellow, { scale: [1.25, 0.2, 0.72], seg: 24 }) // 盖顶黄椭圆
    kit.sphere(u, 0.006, [0.07, 0.068, 0.046], '#D6EEFF', o({ scale: [6, 0.4, 1.2], rot: [0.64, 0, 0], seg: 10 })) // 盖肩上一道高光
  },

  // 橡皮：平躺的胖粉色橡皮，中间套奶白纸套（天蓝腰带+粉心）；右端是用过的头，顶面斜着磨低，
  // 端面和斜顶蹭成浅粉带白色碎点（同贴纸），旁边掉了几粒橡皮屑
  eraser: function (root, kit) {
    const g = kit.group(root, [0, 0, 0], -0.5) // 用过的那头朝镜头转一点（同贴纸的 3/4 角度）
    const pink = '#FF9EC4'
    const worn = '#FFD0E2'
    const cream = '#FFF6E6'
    const blue = '#5DB6F2'
    // 粉色胶体：左边方正；右端是用过的头，顶面斜着磨低了一截
    kit.box(g, [0.19, 0.104, 0.148], [-0.03, 0, 0], pink, { r: 0.026 })
    const w = kit.group(g, [0.068, 0.05, 0], 0)
    w.rotation.z = -0.15
    kit.box(w, [0.11, 0.1, 0.144], [0, 0, 0], pink, { r: 0.024, center: true })
    // 磨损处：端面整块蹭成浅粉带白色碎点（同贴纸右侧面）；斜顶面靠端头也蹭出一块不规则的浅粉，从上面看得见
    kit.box(w, [0.004, 0.066, 0.112], [0.0535, 0, 0], worn, o({ r: 0.0019, center: true }))
    ;[[0.022, 0.03], [-0.012, -0.036], [0.004, 0.01], [0.018, -0.014], [-0.02, 0.036], [0.026, -0.04], [-0.016, -0.004], [0.008, 0.046], [-0.004, -0.024]].forEach(function (p, i) {
      kit.sphere(w, i % 2 ? 0.0038 : 0.005, [0.0558, p[0], p[1]], '#FFFFFF', o({ scale: [0.3, 1, 1], seg: 8 }))
    })
    const blob = []
    for (let i = 0; i < 14; i++) {
      const t = (i / 14) * 2 * P
      const k = 1 + 0.13 * Math.sin(3 * t) + 0.07 * Math.cos(5 * t)
      blob.push([Math.cos(t) * 0.024 * k, Math.sin(t) * 0.046 * k])
    }
    kit.extrude(w, blob, 0.003, [0.008, 0.0488, 0], worn, o({ rot: FLAT, bevel: false }))
    ;[[0.016, 0.022], [0.002, -0.026], [0.02, -0.01], [-0.006, 0.008], [0.012, 0.036]].forEach(function (p, i) {
      kit.sphere(w, i % 2 ? 0.0035 : 0.0045, [p[0], 0.0518, p[1]], '#FFFFFF', o({ scale: [1, 0.3, 1], seg: 8 }))
    })
    // 纸套：奶白纸壳（比胶体大一圈）+ 中间一道天蓝腰带，正面一颗粉心
    kit.box(g, [0.13, 0.114, 0.16], [-0.035, 0, 0], cream, { r: 0.01 })
    kit.box(g, [0.056, 0.116, 0.162], [-0.035, 0, 0], blue, { r: 0.01 })
    kit.extrude(g, heart(0.013), 0.003, [-0.035, 0.058, 0.0812], pink, o({ bevel: false }))
    // 左端露出的胶体顶上一道柔光
    kit.box(g, [0.018, 0.003, 0.1], [-0.11, 0.1035, 0], '#FFC4DC', o({ r: 0.001 }))
    // 橡皮屑
    ;[[0.165, 0.04, 0.009], [0.172, -0.025, 0.007], [0.155, 0.075, 0.006]].forEach(function (p) {
      kit.sphere(g, p[2], [p[0], p[2] * 0.6, p[1]], worn, o({ scale: [1.3, 0.6, 1], seg: 10 }))
    })
  },

  // 尺子：平躺的厚薄荷绿直尺，远边一排深绿粗刻度（长中短交替），长刻度下面是七段小方条拼的数字 0–5，右端挂孔，近边一道高光
  ruler: function (g, kit) {
    const mint = '#8EE3B4'
    const dark = '#2F8A5E'
    const top = 0.022
    kit.box(g, [0.3, top, 0.084], [0, 0, 0], mint, { r: 0.008 })
    // 数字：七段（a 上 g 中 d 下，f/b 上半左右，e/c 下半左右），字头朝 -z
    const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd']
    const W = 0.0075
    const HH = 0.0075
    const POS = { a: [0, -HH, 1], g: [0, 0, 1], d: [0, HH, 1], f: [-W / 2, -HH / 2, 0], b: [W / 2, -HH / 2, 0], e: [-W / 2, HH / 2, 0], c: [W / 2, HH / 2, 0] }
    for (let i = 0; i < 24; i++) {
      const x = -0.125 + i * 0.01
      const len = i % 4 === 0 ? 0.03 : i % 2 === 0 ? 0.021 : 0.013
      kit.box(g, [0.0042, 0.003, len], [x, top - 0.0015, -0.036 + len / 2], dark, o({ r: 0 }))
      if (i % 4 === 0) {
        SEG[i / 4].split('').forEach(function (k) {
          const q = POS[k]
          kit.box(g, q[2] ? [W + 0.003, 0.003, 0.003] : [0.003, 0.003, HH + 0.003], [x + q[0], top - 0.0015, 0.014 + q[1]], dark, o({ r: 0 }))
        })
      }
    }
    // 挂孔
    kit.torus(g, 0.0095, 0.0032, [0.13, top - 0.0005, 0.012], dark, o({ rot: [P / 2, 0, 0] }))
    kit.cyl(g, [0.008, 0.008, 0.004], [0.13, top - 0.0025, 0.012], '#2B5F45', o({ seg: 16 }))
    // 高光条
    kit.box(g, [0.2, 0.002, 0.006], [-0.02, top, 0.033], '#FFFFFF', o({ r: 0 }))
  },

  // 鼠标：平放的胖天蓝鼠标，按键端朝镜头（+z）；深蓝底边，顶上左右键分缝 + 弧形键缝，
  // 两键中间深蓝槽里竖着一个深色滚轮；按键端拖出一根弯弯的蓝线，贴着桌面绕到右边，末端白色 USB 小插头
  mouse: function (g, kit) {
    const light = '#86CCFF'
    const deep = '#3A8BE0'
    const navy = '#24508F'
    const SX = 0.7 // 壳是旋转体压窄的椭圆：宽 0.18、长 0.26
    const prof = [[0.001, 0.01], [0.122, 0.01], [0.13, 0.022], [0.129, 0.038], [0.12, 0.058], [0.102, 0.078], [0.075, 0.094], [0.04, 0.104], [0.001, 0.107]]
    kit.lathe(g, [[0.001, 0], [0.124, 0], [0.132, 0.006], [0.134, 0.016], [0.128, 0.026], [0.001, 0.026]], [0, 0, 0], deep, { seg: 40, double: false, scale: [SX, 1, 1] })
    kit.lathe(g, prof, [0, 0, 0], light, { seg: 40, double: false, scale: [SX, 1, 1] })
    // 壳面高度（细节贴着壳面放）
    function top(x, z) {
      const r = Math.hypot(x / SX, z)
      for (let i = prof.length - 1; i > 2; i--) {
        const a = prof[i]
        const b = prof[i - 1]
        if (r <= b[0]) return a[1] + ((b[1] - a[1]) * (r - a[0])) / (b[0] - a[0])
      }
      return prof[2][1]
    }
    // 两点之间一根细棍（键缝）
    function rod(a, b, r, color, opt) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const L = Math.hypot(d[0], d[1], d[2])
      kit.cyl(g, [r, r, L], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color,
        Object.assign({ rot: [Math.atan2(d[2], d[1]), 0, -Math.asin(d[0] / L)], center: true, seg: 8 }, opt))
    }
    function seam(pts) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]
        const b = pts[i]
        rod([a[0], top(a[0], a[1]) + 0.0008, a[1]], [b[0], top(b[0], b[1]) + 0.0008, b[1]], 0.0036, navy, NO)
      }
    }
    // 左右键分缝（滚轮前后两段）+ 按键后沿的弧形缝
    seam([[0, 0.127], [0, 0.1], [0, 0.084]])
    seam([[0, 0.03], [0, 0.012]])
    const arc = []
    for (let i = 0; i <= 10; i++) {
      const x = -0.078 + i * 0.0156
      arc.push([x, 0.012 + 0.04 * Math.pow(x / 0.078, 2)])
    }
    seam(arc)
    // 滚轮：嵌在壳里的蓝槽 + 槽里露出半截的深色滚轮
    const wz = 0.057
    const wy = top(0, wz)
    const tilt = Math.atan2(top(0, wz - 0.02) - top(0, wz + 0.02), 0.04) // 壳面在这里的坡度
    kit.box(g, [0.032, 0.014, 0.056], [0, wy - 0.004, wz], deep, o({ r: 0.0065, rot: [tilt, 0, 0], center: true }))
    kit.cyl(g, [0.017, 0.017, 0.016], [0, wy - 0.004, wz], navy, { rot: X, center: true, seg: 20 })
    // 壳上高光（手掌那头偏左一抹）
    kit.sphere(g, 0.018, [-0.04, top(-0.04, -0.03) - 0.0015, -0.03], '#C4E8FF', o({ scale: [0.7, 0.16, 1.5], rot: [-0.1, 0, 0.25], seg: 12 }))
    // 线：一条贴着桌面的扁圆线（整条挤出，描边干净），从按键端底下钻出来，绕到右边；出线口一个小护套
    const curve = new kit.THREE.CatmullRomCurve3([[0, 0.11], [0, 0.15], [0.035, 0.178], [0.085, 0.172], [0.118, 0.138], [0.128, 0.09]].map(function (p) { return new kit.THREE.Vector3(p[0], 0, p[1]) }))
    const pts = curve.getPoints(20)
    const left = []
    const right = []
    const hw = 0.0065
    pts.forEach(function (p, i) {
      const q = pts[Math.min(i + 1, pts.length - 1)]
      const s = pts[Math.max(i - 1, 0)]
      const dx = q.x - s.x
      const dz = q.z - s.z
      const L = Math.hypot(dx, dz)
      left.push([p.x - (dz / L) * hw, -(p.z + (dx / L) * hw)])
      right.push([p.x + (dz / L) * hw, -(p.z - (dx / L) * hw)])
    })
    kit.extrude(g, left.concat(right.reverse()), 0.01, [0, 0, 0], deep, { rot: FLAT, bevel: false })
    kit.cyl(g, [0.009, 0.0075, 0.02], [0, 0.012, 0.132], deep, { rot: Z, center: true, seg: 14 })
    // USB 小插头：白色胶壳 + 银色金属头（朝里）
    kit.box(g, [0.026, 0.016, 0.034], [0.129, 0, 0.078], '#FFFFFF', { r: 0.006 })
    kit.box(g, [0.018, 0.009, 0.02], [0.129, 0.0035, 0.053], '#C9CED6', { r: 0.002 })
  },

  // 耳机：立在桌上的珊瑚粉头戴耳机，头梁内侧浅粉软垫，耳罩略朝前转、外侧有心形，深粉滑块和外圈
  headphones: function (g, kit) {
    const coral = '#FF6B7D'
    const deep = '#E8505F'
    const pale = '#FFC4CE'
    const heartC = '#FFE6EB'
    const cy = 0.155
    // 头梁（拱形，两端往下插进耳罩）
    kit.extrude(g, arcBand(cy, 0.106, 0.128, 0, P, 0.1, 28), 0.04, [0, 0, -0.02], coral, { bevel: false })
    kit.extrude(g, arcBand(cy, 0.099, 0.108, 0.45, P - 0.45, null, 20), 0.03, [0, 0, -0.015], pale, o({ bevel: false }))
    const tw = 0.5 // 耳罩朝镜头转一点
    ;[-1, 1].forEach(function (s) {
      const c = [s * 0.112, 0.07, 0]
      const nx = s * Math.cos(tw)
      const nz = Math.sin(tw)
      const ry = Math.atan2(nx, nz)
      kit.box(g, [0.03, 0.03, 0.044], [s * 0.117, 0.118, 0], deep, { r: 0.008, rot: [0, -s * tw * 0.5, 0], center: true }) // 滑块
      kit.cyl(g, [0.068, 0.068, 0.05], c, coral, { rot: [0, -s * tw, -P / 2], center: true, seg: 32 })
      kit.torus(g, 0.062, 0.007, [c[0] + nx * 0.025, c[1], nz * 0.025], deep, o({ rot: [0, ry, 0] }))
      kit.cyl(g, [0.058, 0.058, 0.022], [c[0] - nx * 0.033, c[1], -nz * 0.033], pale, { rot: [0, -s * tw, -P / 2], center: true, seg: 28 })
      kit.extrude(g, heart(0.026), 0.005, [c[0] + nx * 0.025, c[1] - 0.002, nz * 0.025], heartC, o({ rot: [0, ry, 0], bevel: false }))
    })
  },

  // 手表：扣好的天蓝表带围成一圈立在桌上，表盘在圈的正前方朝镜头（同贴纸）：银表壳+表圈+表耳+表冠，
  // 白表盘、刻度点、指针 10:10、红中心和红秒针；圈顶是银色带扣，旁边一排表带孔
  watch: function (g, kit) {
    const strap = '#5BB8F2'
    const strapD = '#3D93D8'
    const silver = '#D4DCE7'
    const dial = '#FFFDF6'
    const ink = kit.pal.ink
    const red = '#F2505F'
    const cy = 0.097
    const rz = -0.02
    const R = 0.085
    const T = 0.011
    function onBand(al, out) { return [0, cy + Math.cos(al) * (R + out), rz + Math.sin(al) * (R + out)] } // al: 从圈顶往前转的角度
    kit.torus(g, R, T, [0, cy, rz], strap, { rot: [0, P / 2, 0], scale: [1, 1, 3] })
    ;[0.25, 0.45, 0.65].forEach(function (al) {
      kit.sphere(g, 0.0055, onBand(al, T), strapD, o({ scale: [1, 0.35, 1], rot: [al, 0, 0], seg: 10 }))
    })
    // 带扣
    kit.box(g, [0.08, 0.01, 0.03], onBand(-0.3, T), silver, { r: 0.004, rot: [-0.3, 0, 0], center: true })
    kit.box(g, [0.058, 0.0115, 0.013], onBand(-0.3, T), strapD, o({ r: 0, rot: [-0.3, 0, 0], center: true }))
    kit.box(g, [0.006, 0.005, 0.03], onBand(-0.28, T + 0.006), silver, o({ r: 0.002, rot: [-0.28, 0, 0], center: true }))
    // 表耳、表壳、表冠
    const zc = 0.083
    ;[-1, 1].forEach(function (s) {
      kit.box(g, [0.05, 0.02, 0.036], [0, cy + s * 0.058, 0.064], silver, { r: 0.007, center: true })
    })
    kit.cyl(g, [0.064, 0.06, 0.03], [0, cy, zc], silver, { rot: Z, center: true, seg: 32 })
    kit.cyl(g, [0.008, 0.008, 0.016], [0.068, cy, zc], silver, { rot: X, center: true, seg: 16 })
    kit.cyl(g, [0.0055, 0.0055, 0.006], [0.078, cy, zc], strapD, o({ rot: X, center: true, seg: 12 }))
    // 表盘、表圈、刻度
    const zf = zc + 0.015
    kit.cyl(g, [0.053, 0.053, 0.004], [0, cy, zf], dial, o({ rot: Z, center: true, seg: 32, emissive: '#FFFDF6', emissiveIntensity: 0.25 }))
    kit.torus(g, 0.056, 0.0065, [0, cy, zf + 0.001], silver, o({}))
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * 2 * P
      const big = i % 3 === 0
      kit.sphere(g, big ? 0.005 : 0.0033, [Math.sin(an) * 0.042, cy + Math.cos(an) * 0.042, zf + 0.002], ink, o({ scale: [1, 1, 0.5], seg: 8 }))
    }
    function hand(th, len, w, col, dz) {
      kit.box(g, [w, len, 0.003], [(Math.sin(th) * len) / 2, cy + (Math.cos(th) * len) / 2, zf + dz], col, o({ r: 0, rot: [0, 0, -th], center: true }))
    }
    hand((-60 / 180) * P, 0.026, 0.0065, ink, 0.0035) // 时针 10 点
    hand((60 / 180) * P, 0.038, 0.005, ink, 0.005) // 分针 2 点
    hand((160 / 180) * P, 0.036, 0.0024, red, 0.0065) // 秒针
    kit.sphere(g, 0.006, [0, cy, zf + 0.007], red, o({ scale: [1, 1, 0.6], seg: 12 }))
  },

  // 计算器：平躺的蓝色计算器，深蓝边框里薄荷绿屏幕（右侧数字块）、太阳能条，4×4 按键：奶油数字键、右列橙色运算键带符号、左上红键
  calculator: function (g, kit) {
    const body = '#3D97E8'
    const deep = '#2A74C2'
    const scr = '#CFF3DC'
    const cream = '#FFF3DE'
    const orange = '#FF9A3C'
    const red = '#F45B5B'
    kit.box(g, [0.21, 0.03, 0.3], [0, 0, 0], body, { r: 0.015 })
    kit.box(g, [0.18, 0.006, 0.09], [0, 0.027, -0.088], deep, o({ r: 0.0025 }))
    kit.box(g, [0.164, 0.006, 0.072], [0, 0.0285, -0.088], scr, o({ r: 0.0025 }))
    // 屏幕上的数字块
    ;[0.05, 0.03, 0.01].forEach(function (x) {
      kit.box(g, [0.012, 0.003, 0.028], [x, 0.0335, -0.084], deep, o({ r: 0 }))
    })
    kit.box(g, [0.06, 0.004, 0.012], [0.05, 0.028, -0.138], deep, o({ r: 0.0015 })) // 太阳能条
    for (let row = 0; row < 4; row++) {
      for (let c = 0; c < 4; c++) {
        const col = c === 3 ? orange : row === 0 && c === 0 ? red : cream
        kit.box(g, [0.038, 0.013, 0.031], [(c - 1.5) * 0.046, 0.024, -0.019 + row * 0.044], col, o({ r: 0.006 }))
      }
    }
    // 运算符号：+ − × =
    const sx = 1.5 * 0.046
    const sy = 0.0372
    function bar(z, w, d, rot) { kit.box(g, [w, 0.0025, d], [sx, sy, z], cream, o({ r: 0, rot: rot || 0 })) }
    bar(-0.019, 0.018, 0.0045)
    bar(-0.019, 0.0045, 0.018)
    bar(0.025, 0.018, 0.0045)
    bar(0.069, 0.018, 0.0045, P / 4)
    bar(0.069, 0.018, 0.0045, -P / 4)
    bar(0.109, 0.018, 0.0045)
    bar(0.117, 0.018, 0.0045)
  },

  // 铅笔：平躺（六棱面贴桌），黄色六棱笔杆带浅黄条，削好的木头尖+深色铅芯，银色铁箍两道箍线，粉色橡皮头
  pencil: function (g, kit) {
    const r = 0.028
    const c = r * 0.866 // 六棱柱平面朝下贴桌
    const yellow = '#FFC23A'
    const metal = '#CDD4DE'
    kit.cyl(g, [r, r, 0.15], [-0.003, c, 0], yellow, { rot: X, center: true, seg: 6 })
    kit.box(g, [0.146, 0.002, 0.009], [-0.003, 2 * c, 0], '#FFE38A', o({ r: 0 }))
    kit.cyl(g, [r, 0.0095, 0.05], [0.097, c, 0], '#F5C88E', { rot: X, center: true, seg: 6 })
    kit.cyl(g, [0.0095, 0.0015, 0.027], [0.1345, c, 0], '#4A3B36', { rot: X, center: true, seg: 16 })
    kit.cyl(g, [0.0265, 0.0265, 0.036], [-0.095, c, 0], metal, { rot: X, center: true, seg: 28 })
    ;[-0.104, -0.086].forEach(function (x) {
      kit.cyl(g, [0.0278, 0.0278, 0.004], [x, c, 0], '#A7B1BF', o({ rot: X, center: true, seg: 28 }))
    })
    kit.cyl(g, [0.025, 0.025, 0.026], [-0.126, c, 0], '#FF9DB5', { rot: X, center: true, seg: 28 })
    kit.sphere(g, 0.025, [-0.139, c, 0], '#FF9DB5', { scale: [0.42, 1, 1], seg: 28 })
  },
}
