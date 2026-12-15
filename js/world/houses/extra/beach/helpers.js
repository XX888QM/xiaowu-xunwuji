// 海边小屋专用积木：配色、两点圆棍、船舱圆窗、救生圈、冲浪板、舵轮、绳圈、百叶窗、条纹地毯、护墙板、棕榈。
// 都只用 kit 的基础积木拼（自定义几何体的也照 kit 的规矩：哑光材质、默认描边、可关阴影）。
const kit = require('../../../kit')
const THREE = kit.THREE

// 一栋房子共用一套颜色（每种颜色一个材质），房间里别再随手造新色
const B = {
  white: '#FFFFFF',
  foam: '#F3FAFF',
  sea: '#4FC3EA',
  shallow: '#8EDCF0',
  seaLight: '#BDEBF7',
  aqua: '#6FD8CC',
  aquaLight: '#C6F2EA',
  navy: '#3F6FC0',
  coral: '#FF7D5E',
  coralLight: '#FFB59C',
  sun: '#FFD45C',
  sand: '#F6E1B5',
  sandDark: '#EBCB92',
  drift: '#EBD6B2',
  driftDark: '#CFAA7C',
  rattan: '#E4B46E',
  rattanDark: '#B98242',
  rope: '#EED7A6',
  palm: '#46C27A',
  palmLight: '#7EDB9E',
  trunk: '#B98550',
  ink: kit.pal.ink,
}

function mesh(parent, geo, color, pos, o) {
  const opt = o || {}
  const m = new THREE.Mesh(geo, kit.mat(color, opt))
  m.position.set(pos[0], pos[1], pos[2])
  const rot = opt.rot
  if (typeof rot === 'number') m.rotation.y = rot
  else if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0)
  if (opt.scale) m.scale.set(opt.scale[0], opt.scale[1], opt.scale[2])
  m.castShadow = opt.cast !== false
  m.receiveShadow = opt.recv !== false
  if (opt.outline === false) m.userData.noOutline = true
  parent.add(m)
  return m
}

// 两点之间的圆棍（桌腿斜撑、栏杆、树干）
const UP = new THREE.Vector3(0, 1, 0)
const geoCache = {}
function rod(parent, a, b, r, color, o) {
  const opt = o || {}
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const len = dir.length()
  const r2 = opt.r2 == null ? r : opt.r2
  const seg = opt.seg || 8
  const key = [r, r2, len.toFixed(3), seg].join(',')
  if (!geoCache[key]) geoCache[key] = new THREE.CylinderGeometry(r2, r, len, seg)
  const m = mesh(parent, geoCache[key], color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Object.assign({}, opt, { rot: null }))
  m.quaternion.setFromUnitVectors(UP, dir.normalize())
  return m
}

// 一段圆弧管（救生圈色块、舵轮）。立在 xy 面，从 +x 逆时针转 len 弧度；o.rot 再整体转。
function arc(parent, r, tube, start, len, pos, color, o) {
  const key = ['arc', r, tube, len.toFixed(3)].join(',')
  if (!geoCache[key]) geoCache[key] = new THREE.TorusGeometry(r, tube, 8, Math.max(4, Math.round(len * 6)), len)
  const g = new THREE.Group()
  g.position.set(pos[0], pos[1], pos[2])
  const rot = (o && o.rot) || [0, 0, 0]
  g.rotation.set(rot[0], rot[1], rot[2])
  parent.add(g)
  mesh(g, geoCache[key], color, [0, 0, 0], Object.assign({}, o, { rot: [0, 0, start] }))
  return g
}

// 船舱圆窗（贴后墙，面朝 +z）。pos=圆心（z 写墙面），r=玻璃半径
function porthole(parent, pos, r, o) {
  const opt = o || {}
  const rim = opt.rim || B.navy
  const z = pos[2]
  kit.cyl(parent, [r, r, 0.03], [pos[0], pos[1], z + 0.02], kit.pal.skyLight, { rot: [Math.PI / 2, 0, 0], center: true, emissive: '#9FDCFF', emissiveIntensity: 0.55, cast: false, seg: 24 })
  // 窗里一道海平线（下半圆深一点的海蓝）
  kit.box(parent, [r * 1.7, r * 0.5, 0.012], [pos[0], pos[1] - r * 0.62, z + 0.038], B.sea, { r: 0.004, cast: false, outline: false })
  kit.torus(parent, r + 0.04, 0.05, [pos[0], pos[1], z + 0.05], rim)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26
    kit.sphere(parent, 0.022, [pos[0] + Math.cos(a) * (r + 0.04), pos[1] + Math.sin(a) * (r + 0.04), z + 0.1], B.sun, { seg: 8, cast: false })
  }
}

// 救生圈（贴墙，面朝 +z）：珊瑚红圈 + 四段白
function lifebuoy(parent, pos, r, o) {
  const opt = o || {}
  const t = r * 0.3
  kit.torus(parent, r, t, pos, opt.color || B.coral, { rot: opt.rot })
  for (let i = 0; i < 4; i++) {
    arc(parent, r, t + 0.006, (i * Math.PI) / 2 + Math.PI / 4 - 0.28, 0.56, pos, B.white, { rot: opt.rot, cast: false })
  }
  // 挂绳
  kit.torus(parent, r * 1.15, 0.014, [pos[0], pos[1], pos[2] + 0.01], B.rope, { rot: opt.rot, cast: false })
}

// 冲浪板（扁椭球）。pos=中心，len=长，wid=宽；默认横贴后墙（板面朝 +z），o.rot 改朝向
function surfboard(parent, pos, len, wid, color, stripe, o) {
  const opt = o || {}
  const g = new THREE.Group()
  g.position.set(pos[0], pos[1], pos[2])
  const rot = opt.rot || [0, 0, 0]
  g.rotation.set(rot[0], rot[1], rot[2])
  parent.add(g)
  kit.sphere(g, 1, [0, 0, 0], color, { scale: [len / 2, wid / 2, 0.035], seg: 20, cast: opt.cast })
  kit.sphere(g, 1, [0, 0, 0.012], stripe, { scale: [len * 0.44, wid * 0.07, 0.03], seg: 14, cast: false, outline: false })
  if (opt.band) kit.sphere(g, 1, [len * 0.22, 0, 0.014], opt.band, { scale: [wid * 0.12, wid * 0.46, 0.03], seg: 12, cast: false, outline: false })
  return g
}

// 舵轮（贴墙，面朝 +z）
function shipWheel(parent, pos, r, o) {
  const opt = o || {}
  const wood = opt.color || B.rattanDark
  kit.torus(parent, r, 0.035, pos, wood)
  kit.cyl(parent, [0.07, 0.07, 0.06], [pos[0], pos[1], pos[2] + 0.01], opt.hub || B.sun, { rot: [Math.PI / 2, 0, 0], center: true, seg: 14 })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const L = r + 0.11
    kit.box(parent, [0.03, L, 0.03], [pos[0] + Math.cos(a) * L / 2, pos[1] + Math.sin(a) * L / 2, pos[2]], wood, { center: true, r: 0.01, rot: [0, 0, a - Math.PI / 2], cast: false })
    kit.sphere(parent, 0.035, [pos[0] + Math.cos(a) * (L + 0.02), pos[1] + Math.sin(a) * (L + 0.02), pos[2]], wood, { seg: 8, cast: false })
  }
}

// 墙上一卷绳圈（贴墙，面朝 +z）
function ropeCoil(parent, pos, r) {
  kit.torus(parent, r, 0.028, pos, B.rope)
  kit.torus(parent, r * 0.74, 0.028, [pos[0], pos[1] - r * 0.04, pos[2] + 0.01], B.rope)
  kit.torus(parent, r * 0.48, 0.028, [pos[0], pos[1] - r * 0.08, pos[2] + 0.02], B.rope)
  kit.cyl(parent, [0.02, 0.02, 0.1], [pos[0], pos[1] + r, pos[2] - 0.02], B.rattanDark, { rot: [Math.PI / 2, 0, 0], center: true, seg: 8, cast: false })
}

// 两支交叉的船桨（贴墙，面朝 +z）。pos=交叉点
function oars(parent, pos, len, color, blade) {
  ;[-0.45, 0.45].forEach(function (a) {
    const g = new THREE.Group()
    g.position.set(pos[0], pos[1], pos[2])
    g.rotation.z = a
    parent.add(g)
    rod(g, [0, -len / 2, 0], [0, len / 2 - 0.3, 0], 0.024, color, { seg: 8 })
    kit.sphere(g, 1, [0, len / 2 - 0.2, 0], blade, { scale: [0.09, 0.24, 0.022], seg: 12 })
    kit.sphere(g, 0.035, [0, -len / 2, 0], color, { seg: 8 })
  })
}

// 百叶窗：普通窗 + 两扇敞开的百叶板。pos=窗洞下沿中心（贴后墙）
function shutterWindow(parent, pos, w, h, shutter, o) {
  const opt = o || {}
  kit.windowPane(parent, pos, w, h, 'back', { frame: opt.frame || B.white })
  if (opt.sea !== false) kit.box(parent, [w, h * 0.32, 0.012], [pos[0], pos[1], pos[2] + 0.04], B.sea, { r: 0.004, cast: false, outline: false })
  const sw = w * 0.5
  ;[-1, 1].forEach(function (s) {
    const cx = pos[0] + s * (w / 2 + 0.07 + sw / 2 + 0.03)
    kit.box(parent, [sw, h + 0.1, 0.035], [cx, pos[1] - 0.05, pos[2] + 0.03], shutter, { r: 0.012 })
    const n = Math.max(3, Math.round(h / 0.13))
    for (let i = 0; i < n; i++) {
      kit.box(parent, [sw - 0.06, 0.022, 0.02], [cx, pos[1] + 0.02 + (i * (h - 0.04)) / n, pos[2] + 0.055], B.white, { r: 0.005, cast: false, outline: false })
    }
  })
}

// 后墙的横向护墙板缝（只是几道浅色细线，让墙像木板墙）。x0..x1，y0..y1，step 间距
function shiplap(parent, x0, x1, y0, y1, color, step) {
  const s = step || 0.2
  for (let y = y0 + s; y < y1 - 0.01; y += s) {
    kit.box(parent, [x1 - x0, 0.014, 0.008], [(x0 + x1) / 2, y, -1.597], color, { r: 0, cast: false, outline: false })
  }
}

// 条纹地毯（长方形）。pos=中心（底面），n 条，横条沿 x 排
function stripeRug(parent, w, d, pos, base, stripe, n, o) {
  const opt = o || {}
  kit.plane(parent, [w, d], pos, base, { rot: opt.rot })
  const g = new THREE.Group()
  g.position.set(pos[0], pos[1], pos[2])
  g.rotation.y = opt.rot || 0
  parent.add(g)
  const sw = w / (n * 2 + 1)
  for (let i = 0; i < n; i++) {
    kit.box(g, [sw, 0.01, d - 0.08], [-w / 2 + sw * (i * 2 + 1.5), 0.006, 0], stripe, { r: 0, cast: false, outline: false })
  }
}

// 室内大盆栽：藤编筐 + 一丛棕榈叶。pos=盆底中心，h=整体高度
function potPalm(parent, pos, h, o) {
  const opt = o || {}
  const potH = h * 0.3
  const potR = h * 0.15
  kit.cyl(parent, [potR * 0.8, potR, potH], pos, opt.pot || B.rattan, { seg: 16, r: 0.01 })
  kit.torus(parent, potR, 0.02, [pos[0], pos[1] + potH, pos[2]], opt.rim || B.rattanDark, { rot: [Math.PI / 2, 0, 0], cast: false })
  kit.torus(parent, potR * 0.9, 0.016, [pos[0], pos[1] + potH * 0.45, pos[2]], opt.rim || B.rattanDark, { rot: [Math.PI / 2, 0, 0], cast: false })
  kit.cyl(parent, [potR * 0.92, potR * 0.92, 0.02], [pos[0], pos[1] + potH - 0.01, pos[2]], B.trunk, { cast: false, seg: 14 })
  const top = [pos[0], pos[1] + potH, pos[2]]
  const n = opt.n || 7
  const L = h * 0.42
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (opt.turn || 0)
    const up = i % 2 ? 0.9 : 1.15
    const g = kit.group(parent, top, a)
    const ex = Math.cos(up) * L
    const ey = Math.sin(up) * L
    rod(g, [0, 0, 0], [ex * 0.9, ey, 0], 0.012, B.palm, { seg: 5, cast: false, outline: false })
    kit.sphere(g, 1, [ex * 0.75, ey * 0.95, 0], i % 2 ? B.palmLight : B.palm, { scale: [L * 0.42, 0.03, L * 0.15], rot: [0, 0, up - 0.5], seg: 10 })
  }
}

// 屋外棕榈树：一节节弯曲的树干 + 下垂的长叶 + 椰子。x,z 地面位置，s 大小，lean 树干往哪边弯（弧度）
function palm(root, x, z, s, lean, o) {
  const opt = o || {}
  const gy = -0.22
  const H = 4.2 * s
  const bend = 0.9 * s
  const dx = Math.cos(lean)
  const dz = -Math.sin(lean)
  const n = 6
  let prev = [x, gy, z]
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const off = bend * t * t
    const p = [x + dx * off, gy + H * t, z + dz * off]
    rod(root, prev, p, 0.2 * s * (1 - t * 0.35) + 0.02, i % 2 ? B.trunk : B.rattan, { r2: 0.2 * s * (1 - (t - 1 / n) * 0.35) + 0.02, seg: 7, cast: false })
    prev = p
  }
  const top = prev
  const L = 2.0 * s
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (opt.turn || 0)
    const droop = i % 2 ? 0.55 : 0.3
    const g = kit.group(root, top, a)
    kit.sphere(g, 1, [L * 0.48, -L * 0.18 * (droop / 0.4), 0], i % 2 ? B.palm : B.palmLight, { scale: [L * 0.55, 0.06 * s, 0.32 * s], rot: [0, 0, -droop], cast: false, seg: 9 })
  }
  kit.sphere(root, 0.28 * s, [top[0], top[1] + 0.05, top[2]], B.palmLight, { scale: [1, 0.5, 1], cast: false, seg: 10 })
  ;[[0.2, 0.1], [-0.12, 0.2], [0.02, -0.22]].forEach(function (c) {
    kit.sphere(root, 0.16 * s, [top[0] + c[0] * s, top[1] - 0.18 * s, top[2] + c[1] * s], B.rattanDark, { cast: false, seg: 8 })
  })
}

// 灯塔（模型或落地灯）：红白相间的锥筒 + 走廊 + 发光灯室 + 尖顶。pos=底面中心，h=总高
function lighthouse(parent, pos, h, o) {
  const opt = o || {}
  const R = h * 0.17
  const bodyH = h * 0.68
  const n = 4
  for (let i = 0; i < n; i++) {
    const r0 = R * (1 - (0.38 * i) / n)
    const r1 = R * (1 - (0.38 * (i + 1)) / n)
    kit.cyl(parent, [r0, r1, bodyH / n], [pos[0], pos[1] + (bodyH * i) / n, pos[2]], i % 2 ? B.white : (opt.color || B.coral), { seg: opt.seg || 18 })
  }
  const y = pos[1] + bodyH
  const rt = R * 0.62
  kit.cyl(parent, [rt * 1.35, rt * 1.35, h * 0.035], [pos[0], y, pos[2]], B.navy, { seg: opt.seg || 18 })
  kit.cyl(parent, [rt * 0.85, rt * 0.85, h * 0.13], [pos[0], y + h * 0.035, pos[2]], B.sun, { seg: 14, emissive: '#FFD45C', emissiveIntensity: 0.6 })
  kit.cone(parent, rt * 1.1, h * 0.16, [pos[0], y + h * 0.165, pos[2]], opt.color || B.coral, { seg: 14 })
  kit.sphere(parent, h * 0.022, [pos[0], y + h * 0.33, pos[2]], B.navy, { seg: 8 })
}

// 一丛海滩草（细长尖叶）
function grass(root, x, z, s, color) {
  const gy = -0.22
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9
    const g = kit.group(root, [x + Math.cos(a) * 0.1 * s, gy, z + Math.sin(a) * 0.1 * s], a)
    kit.cone(g, 0.06 * s, (0.5 + (i % 3) * 0.16) * s, [0, 0, 0], i % 3 ? (color || B.palmLight) : B.palmLight, { rot: [0, 0, 0.3 + (i % 2) * 0.2], cast: false, seg: 5 })
  }
}

module.exports = { B, mesh, rod, arc, porthole, lifebuoy, surfboard, shipWheel, ropeCoil, oars, lighthouse, shutterWindow, shiplap, stripeRug, potPalm, palm, grass }
