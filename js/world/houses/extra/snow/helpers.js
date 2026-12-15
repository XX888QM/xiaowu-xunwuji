// 雪山小屋共用的配色和小积木（只给 houses/snow 用）。屋里暖：奶油白、莓果红、暖木、松绿、芥末黄点缀；
// 窗外是雪。颜色尽量从这里取，整栋材质数才不会爆。
const kit = require('../../../kit')
const THREE = kit.THREE
const pal = kit.pal

const C = {
  cream: '#FFF3E2',
  wool: '#FFF3E2', // 毛毯/床垫，和奶油同色省一个材质
  berry: '#E5485F',
  berryD: '#C23651',
  berryL: '#FFA3B1',
  pine: '#2E9B6B',
  pineL: '#5CC28C',
  mustard: '#FFC447',
  iron: '#4B4656',
  ironL: '#7A7287',
  fire: '#FF7A33',
  flame: '#FFD04D',
  stone: '#EADFD0',
  stoneD: '#CDBBA4',
  blue: '#5E7FD0',
  ice: '#CFEAFF',
  water: '#A9DDF5',
  snow: '#FFFFFF',
}

const GLOW = { fire: { emissive: '#FF6A1F', emissiveIntensity: 0.9 }, flame: { emissive: '#FFC93A', emissiveIntensity: 0.9 } }

// 两点之间的圆棍
const UP = new THREE.Vector3(0, 1, 0)
function rod(parent, a, b, r, color, o) {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const len = dir.length()
  const m = kit.cyl(parent, [r, r, len], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], color,
    Object.assign({ seg: 8 }, o || {}, { center: true }))
  m.quaternion.setFromUnitVectors(UP, dir.normalize())
  return m
}

// 一段圆弧管（雪橇的卷头、雪鞋框）。默认立在 xy 面，从 +x 方向逆时针转 len 弧度。
function arc(parent, r, tube, len, pos, rot, color, o) {
  const opt = o || {}
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, Math.max(6, Math.round(len * 7)), len), kit.mat(color))
  m.position.set(pos[0], pos[1], pos[2])
  m.rotation.set(rot[0], rot[1], rot[2])
  if (opt.scale) m.scale.set(opt.scale[0], opt.scale[1], opt.scale[2])
  m.castShadow = opt.cast !== false
  m.receiveShadow = true
  parent.add(m)
  return m
}

// 平放的菱形（地毯花纹）。pos=中心，w×d。
function rhombus(parent, w, d, pos, color, o) {
  return kit.extrude(parent, [[0, -d / 2], [w / 2, 0], [0, d / 2], [-w / 2, 0]], 0.008, pos, color,
    Object.assign({ rot: [-Math.PI / 2, 0, 0], bevel: false, cast: false, outline: false }, o || {}))
}

// 北欧花纹地毯：外圈 + 内芯 + 一圈小菱形 + 中间大菱形。cols=[外, 芯, 小菱形, 大菱形]；o.round 椭圆。
function nordicRug(parent, pos, w, d, cols, o) {
  const opt = o || {}
  const y = pos[1]
  const round = !!opt.round
  kit.plane(parent, [w, d], [pos[0], y, pos[2]], cols[0], { round: round, rot: opt.rot })
  kit.plane(parent, [w - 0.22, d - 0.22], [pos[0], y + 0.012, pos[2]], cols[1], { round: round, outline: false, rot: opt.rot })
  const top = y + 0.024
  if (round) {
    const n = opt.n || 14
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      rhombus(parent, 0.13, 0.13, [pos[0] + Math.cos(a) * (w / 2 - 0.3), top, pos[2] + Math.sin(a) * (d / 2 - 0.3)], cols[2])
    }
  } else {
    const n = Math.max(2, Math.floor((w - 0.5) / 0.26))
    for (let i = 0; i < n; i++) {
      const x = pos[0] - (w - 0.6) / 2 + ((w - 0.6) * i) / (n - 1)
      rhombus(parent, 0.13, 0.13, [x, top, pos[2] - d / 2 + 0.26], cols[2])
      rhombus(parent, 0.13, 0.13, [x, top, pos[2] + d / 2 - 0.26], cols[2])
    }
  }
  if (opt.center !== false) {
    rhombus(parent, w * 0.36, d * 0.42, [pos[0], top, pos[2]], cols[3])
    rhombus(parent, w * 0.16, d * 0.2, [pos[0], top + 0.009, pos[2]], cols[2])
  }
}

// 小雪花（贴墙）。pos=中心；facing 'back' 贴后墙，'left' 贴左墙。
function flake(parent, pos, s, color, facing) {
  const g = kit.group(parent, pos, facing === 'left' ? Math.PI / 2 : 0)
  ;[0, Math.PI / 3, -Math.PI / 3].forEach(function (a) {
    kit.box(g, [s, 0.028, 0.014], [0, 0, 0.01], color, { center: true, r: 0.006, rot: [0, 0, a], cast: false, outline: false })
  })
  kit.sphere(g, 0.03, [0, 0, 0.015], color, { scale: [1, 1, 0.4], cast: false, outline: false, seg: 8 })
  return g
}

// 木框雪景窗：窗外雪坡 + 两棵小松树，窗格下沿堆雪，窗框顶压一条雪，窗台两头各一小撮雪。
// pos=窗洞下沿中心（同 kit.windowPane）；窗台顶面 y = pos[1] - 0.06。
function snowWindow(parent, pos, w, h, facing, o) {
  const opt = o || {}
  const rotY = facing === 'left' ? Math.PI / 2 : facing === 'right' ? -Math.PI / 2 : 0
  const g = kit.group(parent, pos, rotY)
  const frame = opt.frame || pal.woodDark
  const t = 0.07
  kit.box(g, [w, h, 0.03], [0, 0, 0.02], pal.skyLight, { r: 0.004, emissive: '#9FDCFF', emissiveIntensity: 0.55, cast: false })
  // 窗外：两棵松树（压在玻璃上的平片）+ 雪坡
  ;[[-w * 0.22, 0.95], [w * 0.26, 0.75]].forEach(function (p) {
    const s = h * 0.36 * p[1]
    kit.extrude(g, [[-s * 0.42, 0], [s * 0.42, 0], [0, s * 0.8]], 0.006, [p[0], h * 0.12, 0.036], C.pine, { bevel: false, cast: false, outline: false })
    kit.extrude(g, [[-s * 0.3, 0], [s * 0.3, 0], [0, s * 0.62]], 0.006, [p[0], h * 0.12 + s * 0.45, 0.037], C.pine, { bevel: false, cast: false, outline: false })
  })
  ;[[-w * 0.28, 0.4], [w * 0.12, 0.34], [w * 0.36, 0.26]].forEach(function (p) {
    kit.sphere(g, 1, [p[0], 0.0, 0.043], C.snow, { scale: [w * p[1], h * 0.2, 0.012], cast: false, outline: false, seg: 14 })
  })
  // 窗框 + 十字格
  kit.box(g, [w + t * 2, t, 0.09], [0, h, 0.02], frame)
  kit.box(g, [w + t * 2, t, 0.09], [0, -t, 0.02], frame)
  kit.box(g, [t, h, 0.09], [-w / 2 - t / 2, 0, 0.02], frame)
  kit.box(g, [t, h, 0.09], [w / 2 + t / 2, 0, 0.02], frame)
  kit.box(g, [0.04, h, 0.07], [0, 0, 0.04], frame)
  kit.box(g, [w, 0.04, 0.07], [0, h / 2, 0.04], frame)
  // 窗框顶上的雪
  kit.box(g, [w + t * 2 + 0.04, 0.05, 0.11], [0, h + t - 0.005, 0.03], C.snow, { r: 0.024, cast: false })
  kit.sphere(g, 1, [-w * 0.3, h + t + 0.035, 0.03], C.snow, { scale: [0.12, 0.05, 0.055], cast: false, seg: 10 })
  kit.sphere(g, 1, [w * 0.22, h + t + 0.03, 0.03], C.snow, { scale: [0.1, 0.04, 0.05], cast: false, seg: 10 })
  // 窗台 + 两头的雪
  kit.box(g, [w + 0.26, 0.05, 0.2], [0, -t - 0.04, 0.1], frame)
  ;[-1, 1].forEach(function (s) {
    kit.sphere(g, 1, [s * (w / 2 + 0.03), -t + 0.015, 0.1], C.snow, { scale: [0.09, 0.045, 0.08], cast: false, seg: 10 })
  })
  return g
}

// 一根横放的木柴（沿 x），两头是浅色截面。pos=中心。
function log(parent, len, r, pos, rotY, o) {
  const opt = o || {}
  const g = kit.group(parent, pos, rotY || 0)
  kit.cyl(g, [r, r, len], [0, 0, 0], opt.bark || pal.woodDark, { center: true, rot: [0, 0, Math.PI / 2], seg: 10 })
  ;[-1, 1].forEach(function (s) {
    kit.cyl(g, [r * 0.82, r * 0.82, 0.012], [s * (len / 2 + 0.002), 0, 0], pal.woodLight, { center: true, rot: [0, 0, Math.PI / 2], seg: 10, outline: false, cast: false })
  })
  return g
}

// 树墩（茶几、床头柜）：树皮 + 浅色年轮顶。pos=底面中心，返回顶面高度。
function stump(parent, pos, r, h, o) {
  const opt = o || {}
  kit.cyl(parent, [r * 1.08, r, h - 0.03], pos, opt.bark || pal.walnut, { seg: 18 })
  kit.cyl(parent, [r * 0.98, r * 0.98, 0.04], [pos[0], pos[1] + h - 0.04, pos[2]], pal.woodLight, { seg: 18 })
  kit.torus(parent, r * 0.62, 0.008, [pos[0], pos[1] + h, pos[2]], pal.wood, { rot: [Math.PI / 2, 0, 0], cast: false, outline: false })
  kit.torus(parent, r * 0.3, 0.008, [pos[0], pos[1] + h, pos[2]], pal.wood, { rot: [Math.PI / 2, 0, 0], cast: false, outline: false })
  return pos[1] + h
}

// 针织软墩：圆柱 + 几道凸起的绞花圈。pos=底面中心；返回顶面高度。
function knitPouf(parent, pos, r, h, color, rib) {
  kit.cyl(parent, [r * 0.94, r, h], pos, color, { seg: 22, r: 0.02 })
  ;[0.3, 0.62].forEach(function (k) {
    kit.torus(parent, r * 0.99, 0.022, [pos[0], pos[1] + h * k, pos[2]], rib || color, { rot: [Math.PI / 2, 0, 0], cast: false })
  })
  return pos[1] + h
}

// 小松树盆栽（挂莓果小球）。pos=盆底中心，h 总高。
function potPine(parent, pos, h, pot) {
  const s = h
  kit.cyl(parent, [s * 0.13, s * 0.16, s * 0.24], pos, pot || C.berry, { seg: 16 })
  kit.cyl(parent, [s * 0.15, s * 0.15, s * 0.04], [pos[0], pos[1] + s * 0.22, pos[2]], C.cream, { seg: 16 })
  kit.cone(parent, s * 0.26, s * 0.42, [pos[0], pos[1] + s * 0.26, pos[2]], C.pine, { seg: 14 })
  kit.cone(parent, s * 0.2, s * 0.36, [pos[0], pos[1] + s * 0.48, pos[2]], C.pine, { seg: 14 })
  kit.cone(parent, s * 0.13, s * 0.26, [pos[0], pos[1] + s * 0.68, pos[2]], C.pine, { seg: 12 })
  ;[[0.2, 0.36, 0.1, C.berry], [-0.17, 0.42, 0.12, C.mustard], [0.05, 0.56, 0.15, C.berry], [-0.1, 0.62, -0.08, C.mustard], [0.12, 0.72, 0.04, C.berry]].forEach(function (b) {
    kit.sphere(parent, s * 0.035, [pos[0] + b[0] * s, pos[1] + b[1] * s, pos[2] + b[2] * s], b[3], { seg: 8, outline: false })
  })
  kit.sphere(parent, s * 0.045, [pos[0], pos[1] + s * 0.95, pos[2]], C.mustard, { seg: 10 })
}

module.exports = { C, GLOW, rod, arc, rhombus, nordicRug, flake, snowWindow, log, stump, knitPouf, potPine }
