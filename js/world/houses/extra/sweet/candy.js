// 甜品童话屋的积木（只给 houses/sweet 用）：调色板 + 甜点造型的小部件。
// 坐标约定同 kit.js（房间局部坐标，pos = 底面中心，另有说明的除外）。
// 甜点只做抽象造型（层、滴落、圆点、条纹、螺旋），不做具体水果/面包/蜡烛（物品贴纸里有，玩家会认错）。
const kit = require('../../../kit')
const THREE = kit.THREE
const PI = Math.PI

// 全屋共用的颜色（每种颜色一个材质，整栋控制在 ~45 种以内）
const C = {
  cream: '#FFF7EC', // 奶油
  berry: '#FF7FA8', // 草莓粉
  berryDeep: '#EC5C8D',
  pink: '#FFC4D8',
  mint: '#7FDDB6', // 薄荷
  mintDeep: '#46BF94',
  mintLight: '#CBF6E2',
  taro: '#B79AF2', // 香芋
  taroDeep: '#8F70DA',
  taroLight: '#E3D4FF',
  lemon: '#FFE07A', // 奶油黄
  choco: '#8B5537', // 巧克力
  milk: '#BE8158', // 牛奶巧克力
  biscuit: '#F2C27E', // 饼干
  biscuitDeep: '#DDA05E',
  blue: '#9ED4FF', // 汽水蓝
  red: '#FF5E72', // 拐杖糖红
  peach: '#FFB894',
  glow: '#FFE9A8', // 灯（自发光）
}

const geos = {}
function geo(key, make) {
  if (!geos[key]) geos[key] = make()
  return geos[key]
}

// 用自定义几何体建网格（kit 的 finish 没导出，这里照抄要用到的部分）
function put(parent, g, pos, color, o) {
  const opt = o || {}
  const m = new THREE.Mesh(g, kit.mat(color, opt))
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

// 半圆/一段圆环（拐杖糖的钩、彩虹、拱门）。圆心 pos，立在 xy 平面（朝 +z），从 +x 方向逆时针转 a 弧度。
function arc(parent, r, tube, a, pos, color, o) {
  const opt = o || {}
  const seg = opt.seg || Math.max(6, Math.round(a * 7))
  const g = geo(['arc', r, tube, a, seg].join(','), function () {
    return new THREE.TorusGeometry(r, tube, opt.radial || 8, seg, a)
  })
  return put(parent, g, pos, color, opt)
}

// 棒棒糖圆片：立着的圆饼（面朝 +z）+ 前后两面各一条螺旋糖条。pos = 圆心。o.rotY 转向，o.back:false 只做正面。
function swirl(parent, r, pos, c1, c2, o) {
  const opt = o || {}
  const g = kit.group(parent, pos, opt.rotY || 0)
  const t = opt.t || r * 0.24
  const extra = { cast: opt.cast, emissive: opt.emissive, emissiveIntensity: opt.emissiveIntensity }
  kit.cyl(g, [r, r, t], [0, 0, 0], c1, Object.assign({ rot: [PI / 2, 0, 0], center: true, seg: opt.seg || 28 }, extra))
  const tubSeg = opt.tube || 56
  const sg = geo(['swirl', r, t, tubSeg].join(','), function () {
    const pts = []
    const n = 40
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const a = u * 2.4 * PI * 2
      const rr = r * (0.1 + 0.74 * u)
      pts.push(new THREE.Vector3(rr * Math.cos(a), rr * Math.sin(a), 0))
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), tubSeg, r * 0.1, tubSeg > 40 ? 6 : 5, false)
  })
  put(g, sg, [0, 0, t / 2], c2, Object.assign({ scale: [1, 1, 0.6] }, extra))
  if (opt.back !== false) put(g, sg, [0, 0, -t / 2], c2, Object.assign({ scale: [1, 1, 0.6], rot: [0, PI, 0] }, extra))
  return g
}

// 一颗滴（水滴形旋转体，一个网格 ~72 个三角形；原来两颗球 ~224 个，整栋几百颗滴，面数扛不住）。
// 轮廓按“滴尖圆球半径 = 1”来画，从 y=0（挂点）往下垂 L；用 scale [s, s, s*0.7] 缩放、贴墙压扁。
const DRIP_L = [2.4, 2.8, 3.2, 3.6, 4.0]
function dripProfile(k) {
  const L = DRIP_L[k]
  return [[0.001, -L], [0.7, -L + 0.3], [0.97, -L + 0.9], [0.72, -L + 1.6], [0.62, -0.35], [0.85, 0.05], [0.001, 0.08]]
}
function drip(parent, x, y, z, s, k, color, rotY) {
  kit.lathe(parent, dripProfile(k % DRIP_L.length), [x, y, z], color, { scale: [s, s, s * 0.7], rot: rotY || 0, seg: 6, double: false, cast: false })
}

// 一排奶油/巧克力滴：沿水平边 x0..x1（高度 y、前表面 z）挂下长短不一的滴。
function dripRow(parent, x0, x1, y, z, color, o) {
  const opt = o || {}
  const s = opt.size || 0.045
  const n = Math.max(1, Math.round((x1 - x0) / (opt.step || 0.2)))
  for (let i = 0; i < n; i++) {
    drip(parent, x0 + ((i + 0.5) * (x1 - x0)) / n, y, z, s, i * 3 + (opt.shift || 0), color)
  }
}

// 一圈滴（圆柱形蛋糕/凳子的顶边）：圆心 (cx,cz)，半径 R，顶边高度 y。
function dripRing(parent, cx, cz, R, y, color, o) {
  const opt = o || {}
  const s = opt.size || 0.04
  const n = opt.n || Math.max(6, Math.round((2 * PI * R) / 0.2))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + (opt.phase || 0)
    drip(parent, cx + Math.sin(a) * R, y, cz + Math.cos(a) * R, s, i * 3, color, a)
  }
}

// 一层层的圆蛋糕（圆凳、床头柜、桌座）：layers = [[颜色, 高], …] 从下往上；frost = 顶上奶油色（带一圈滴）。返回顶面高度。
function cake(parent, x, z, r, layers, frost, o) {
  const opt = o || {}
  const seg = opt.seg || 24
  let y = opt.y || 0
  layers.forEach(function (l) {
    kit.cyl(parent, [r, r, l[1]], [x, y, z], l[0], { seg: seg })
    y += l[1]
  })
  if (frost) {
    kit.cyl(parent, [r + 0.012, r + 0.012, 0.05], [x, y, z], frost, { seg: seg })
    dripRing(parent, x, z, r + 0.014, y + 0.02, frost, { n: opt.drips, size: opt.dripSize || Math.min(0.045, r * 0.16) })
    y += 0.05
  }
  return y
}

// 马卡龙：上下两片扁圆壳 + 中间一层奶油夹心（夹心略收进、露出一圈）。底面高度 y，半径 r，总高 h。
// 返回顶面高度（壳顶，中间微鼓）。
function macaron(parent, x, y, z, r, h, shell, fill, o) {
  const opt = o || {}
  const sh = h * 0.38
  const fh = h - sh * 2
  kit.sphere(parent, 1, [x, y + sh / 2, z], shell, { scale: [r, sh / 2, r], seg: opt.seg || 24 })
  kit.cyl(parent, [r * 0.93, r * 0.93, fh + sh * 0.4], [x, y + sh * 0.8, z], fill, { seg: opt.seg || 24 })
  kit.sphere(parent, 1, [x, y + sh * 1.5 + fh, z], shell, { scale: [r, sh / 2, r], seg: opt.seg || 24 })
  return y + h
}

// 纸杯蛋糕（软凳、垃圾桶、花盆）：上宽下窄的纸杯 + 竖条纹 + 奶油顶（扁圆，中间微鼓）。返回顶面高度。
// o.frost:false 不加奶油顶（当花盆/桶用）
function cupcake(parent, x, z, r, h, cup, stripe, frost, o) {
  const opt = o || {}
  const rb = r * 0.8
  kit.cyl(parent, [rb, r, h], [x, 0, z], cup, { seg: 20 })
  const n = opt.n || 12
  const tilt = Math.atan2(r - rb, h)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI
    const g = kit.group(parent, [x + Math.sin(a) * (rb + r) / 2, 0, z + Math.cos(a) * (rb + r) / 2], a)
    kit.box(g, [0.028, h * 0.98, 0.02], [0, h * 0.01, 0.004], stripe, { r: 0.008, rot: [tilt, 0, 0], cast: false })
  }
  if (!frost) return h
  const fh = opt.fh || r * 0.4
  kit.cyl(parent, [r * 1.04, r * 1.04, 0.05], [x, h - 0.01, z], frost, { seg: 20 })
  kit.sphere(parent, 1, [x, h + 0.03, z], frost, { scale: [r * 1.04, fh, r * 1.04], seg: 20 })
  return h + 0.03 + fh
}

// 花边圆饼（饼干桌面、软木板）：躺平的挤出体。pos = 底面中心（不含倒角），返回顶面高度。
function scallop(n, r, amp) {
  const pts = []
  const m = n * 8
  for (let i = 0; i < m; i++) {
    const a = (i / m) * 2 * PI
    const rr = r * (1 - amp + amp * Math.abs(Math.cos((a * n) / 2)))
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr])
  }
  return pts
}
function cookie(parent, x, y, z, r, t, color, o) {
  const opt = o || {}
  kit.extrude(parent, scallop(opt.n || 12, r, opt.amp || 0.09), t, [x, y, z], color, { rot: [-PI / 2, 0, 0], cast: opt.cast })
  const top = y + t + 0.015
  if (opt.dots) {
    // 饼干上的小气孔（扁圆点）
    ;[[0, 0], [0.45, 0.2], [-0.4, 0.3], [0.15, -0.5], [-0.3, -0.35], [0.5, -0.25], [-0.1, 0.55]].forEach(function (d) {
      kit.cyl(parent, [r * 0.05, r * 0.05, 0.006], [x + d[0] * r, top - 0.002, z + d[1] * r], opt.dots, { seg: 10, outline: false, cast: false })
    })
  }
  return top
}

// 饼干小圆桌：几根巧克力棒腿 + 花边饼干桌面 + 一层糖霜（比饼干小一圈）。返回顶面高度。
// （不用中间一根粗柱：棕色粗柱 + 圆饼面看着像蘑菇，蘑菇是物品贴纸）
function cookieTable(parent, x, z, r, h, icing, o) {
  const opt = o || {}
  const n = opt.legs || 3
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + 0.5
    const lx = x + Math.sin(a) * r * 0.62
    const lz = z + Math.cos(a) * r * 0.62
    kit.cyl(parent, [0.03, 0.03, h - 0.05], [lx, 0, lz], C.biscuit, { seg: 10 })
    kit.cyl(parent, [0.038, 0.038, (h - 0.05) * 0.55], [lx, (h - 0.05) * 0.45, lz], C.choco, { seg: 10 })
  }
  const top = cookie(parent, x, h - 0.05, z, r, 0.035, C.biscuit, { n: opt.n || 12 })
  if (!icing) return top
  return cookie(parent, x, top - 0.012, z, r * 0.84, 0.01, icing, { n: opt.n || 12, amp: 0.07, dots: opt.dots })
}

// 立着的花边圆饼（墙上的饼干装饰、床头板）：面朝 +z，pos = 圆心
function cookieWall(parent, r, t, pos, color, o) {
  const opt = o || {}
  return kit.extrude(parent, scallop(opt.n || 12, r, opt.amp || 0.09), t, pos, color, { rot: opt.rot || 0, cast: opt.cast })
}

// 巧克力排块（柜门、抽屉面）：一块底板 + cols×rows 个凸起的小方块。pos = 底边中心，贴在 z 面前面（朝 +z）。
function chocoBar(parent, w, h, pos, cols, rows, color, block, o) {
  const opt = o || {}
  const t = opt.t || 0.03
  kit.box(parent, [w, h, t], [pos[0], pos[1], pos[2] + t / 2], color, { r: 0.02 })
  const gap = 0.03
  const bw = (w - gap * (cols + 1)) / cols
  const bh = (h - gap * (rows + 1)) / rows
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      kit.box(parent, [bw, bh, 0.03], [pos[0] - w / 2 + gap + bw / 2 + i * (bw + gap), pos[1] + gap + j * (bh + gap), pos[2] + t + 0.012], block || color, { r: 0.012 })
    }
  }
}

// 墙纸：墙裙 + 奶油滴边 + 上半截竖条纹或圆点。g 是贴墙的组（组内 z=0 为墙面，朝 +z），x0..x1 是墙段。
// o: { wains: 墙裙色, h: 墙裙高, drip: 滴边色, stripe: 条纹色, dot: 圆点色, dot2: 第二种圆点色 }
function wallpaper(g, x0, x1, o) {
  const h = o.h || 0.85
  const w = x1 - x0
  const cx = (x0 + x1) / 2
  if (o.wains) kit.box(g, [w, h, 0.03], [cx, 0, 0.015], o.wains, { r: 0.006, cast: false })
  if (o.stripe) {
    const sw = o.sw || 0.16
    for (let x = x0 + sw; x + sw / 2 < x1; x += sw * 2) {
      kit.box(g, [sw, 2.8 - h - 0.02, 0.008], [x, h, 0.004], o.stripe, { r: 0, outline: false, cast: false })
    }
  }
  if (o.dot) {
    let row = 0
    for (let y = h + 0.3; y < 2.65; y += 0.36) {
      for (let x = x0 + (row % 2 ? 0.36 : 0.18); x < x1 - 0.1; x += 0.36) {
        const c = o.dot2 && (Math.round(x / 0.36) + row) % 2 ? o.dot2 : o.dot
        kit.cyl(g, [0.055, 0.055, 0.01], [x, y, 0.006], c, { rot: [PI / 2, 0, 0], center: true, seg: 14, outline: false, cast: false })
      }
      row++
    }
  }
  if (o.drip) {
    kit.box(g, [w, 0.08, 0.06], [cx, h - 0.04, 0.03], o.drip, { r: 0.03, cast: false })
    dripRow(g, x0 + 0.02, x1 - 0.02, h - 0.03, 0.05, o.drip, { size: 0.042, step: 0.19 })
  }
}

// 后墙墙纸（房间局部 z=-1.6，整面 x -2..2）
function backWall(root, o) {
  wallpaper(kit.group(root, [0, 0, -1.6], 0), -2, 2, o)
}

module.exports = { C, PI, put, arc, swirl, dripRow, dripRing, cake, macaron, cupcake, scallop, cookie, cookieTable, cookieWall, chocoBar, wallpaper, backWall }
