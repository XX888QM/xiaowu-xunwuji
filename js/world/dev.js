// 开发看图页（world-dev.html）：?house=classic&room=living&yaw=0.3&pitch=0.3&dist=7&items=1&spots=1&w=780&h=1100
//   &m3d=1 只摆有 3D 模型的物品；&flat=1 不用 3D 模型、全画成贴纸（对比用）
//   ?gallery=apple,bear,car：物品对照页——每件左边 3D 模型、右边原来的贴纸，游戏同款斜俯视镜头（&dist= 拉近拉远）
// 只用来调房间，不进游戏包。window.__ready 变 true 表示已经画出来了。
const { createView, fitDist } = require('./view')
const { ITEMS, poseFor } = require('../game/items')
const { MODELS } = require('./models/index')
const kit = require('./kit')

const q = {}
new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v })
const num = function (k, d) { return q[k] == null || q[k] === '' ? d : Number(q[k]) }

const W = num('w', 780)
const H = num('h', 1100)
const canvas = document.getElementById('c')
canvas.style.width = W + 'px'
canvas.style.height = H + 'px'

const gallery = q.gallery ? q.gallery.split(',').filter(Boolean) : null
const only = gallery ? 'gallery' : q.room || ''
const view = createView({ canvas: canvas, only: only, house: q.house || '', preserve: true, noModels: q.flat === '1' })
view.resize(W, H, num('dpr', 1))
if (q.quality) view.setQuality(q.quality)

const info = view.house
const room = info.rooms[0]
const aspect = W / H
let cam
const gCols = gallery ? Math.min(4, gallery.length) : 1
const gRows = gallery ? Math.ceil(gallery.length / gCols) : 1
if (gallery) {
  cam = {
    tx: 0, ty: 0.12, tz: 0,
    yaw: num('yaw', 0.75), pitch: num('pitch', 0.6),
    dist: num('dist', fitDist(aspect, gCols * 1.1 + 0.5, gRows * 1.0 + 0.4)),
  }
} else if (only && room) {
  cam = {
    tx: 0, ty: 1.25, tz: 0,
    yaw: num('yaw', 0.28), pitch: num('pitch', 0.32),
    dist: num('dist', fitDist(aspect, 4.3, 3.1) + 0.3),
  }
} else {
  cam = {
    tx: 0, ty: 0.9, tz: 0.8,
    yaw: num('yaw', 0.75), pitch: num('pitch', 0.6),
    dist: num('dist', fitDist(aspect, 22, 13) + 2),
  }
}
if (q.tx != null) cam.tx = num('tx', cam.tx)
if (q.ty != null) cam.ty = num('ty', cam.ty)
if (q.tz != null) cam.tz = num('tz', cam.tz)

const views = []
const images = {}
function build() {
  if (q.spots === '1') {
    info.spots.forEach(function (s) {
      const m = kit.sphere(view.scene, 0.05, [s.ax, s.ay + 0.05, s.az], '#FF00FF', { cast: false, recv: false, noBake: true })
      m.material = new kit.THREE.MeshBasicMaterial({ color: s.deep ? 0xff0000 : s.easy ? 0x00cc00 : 0xff00ff })
    })
  }
  if (gallery) {
    // 一块地板，每件物品：左边 3D、右边贴纸；格子按镜头的左右/前后方向排（画面里横平竖直）
    kit.box(view.scene, [9, 0.05, 9], [0, -0.05, 0], '#F2DDB8', { r: 0.02, noBake: true, cast: false })
    const rx = Math.cos(cam.yaw)
    const rz = -Math.sin(cam.yaw)
    const fx = Math.sin(cam.yaw)
    const fz = Math.cos(cam.yaw)
    gallery.forEach(function (id, i) {
      const def = ITEMS.filter(function (d) { return d.id === id })[0]
      if (!def) return
      const x = ((i % gCols) - (gCols - 1) / 2) * 1.1
      const z = (Math.floor(i / gCols) - (gRows - 1) / 2) * 0.95
      const base = { id: id, ay: 0, room: 'hall', home: 'floor', scale: num('s', 1), size: def.size || 1, pose: 'stand', appear: 1, rot: 0 }
      ;[[-0.22, false], [0.24, true]].forEach(function (k, j) {
        const u = x + k[0]
        views.push(Object.assign({}, base, { uid: id + (k[1] ? '-flat' : '-3d'), ax: rx * u + fx * z, az: rz * u + fz * z, flat: k[1], index: i * 2 + j }))
      })
    })
    view.syncItems(views, images)
  }
  if (q.items === '1') {
    const pool = q.m3d === '1' ? ITEMS.filter(function (d) { return MODELS[d.id] }) : ITEMS
    info.spots.forEach(function (s, i) {
      const def = pool[(i * 7) % pool.length]
      views.push({
        uid: def.id + '-' + i, id: def.id, ax: s.ax, ay: s.ay, az: s.az, room: s.room, home: s.kind,
        scale: num('s', 1), size: def.size || 1, pose: poseFor(def.id, s), appear: 1, index: i, rot: 0,
      })
    })
    view.syncItems(views, images)
  }
  view.render(cam, views, 0)
}

const todo = q.items === '1' || gallery ? ITEMS.length : 0
let loaded = 0
if (!todo) {
  build()
  window.__ready = true
} else {
  ITEMS.forEach(function (def) {
    const img = new Image()
    img.onload = function () {
      images[def.id] = img
      if (++loaded === todo) { build(); window.__ready = true }
    }
    img.onerror = function () {
      if (++loaded === todo) { build(); window.__ready = true }
    }
    img.src = '../' + def.src
  })
}
window.__info = { rooms: info.rooms, spotCount: info.spots.length }
window.__render = function () { view.render(cam, views, 0) }
// 点选自检：每件物品点它自己的屏幕中心，看是不是点中自己（被家具挡住的会点空）
window.__pickTest = function () {
  const board = { x: 0, y: 0, w: W, h: H }
  view.applyCam(cam)
  const res = { total: views.length, self: 0, other: 0, none: 0, offscreen: 0, tiny: 0, tinyBeside: 0, misses: [] }
  views.forEach(function (item) {
    const s = view.itemScreen(item, board, 0)
    if (s.x < 0 || s.x > W || s.y < 0 || s.y > H) { res.offscreen++; return }
    const hit = view.pick(s.x, s.y, board, views, 0, 24)
    if (hit && hit.item === item) res.self++
    else if (hit) { res.other++; res.misses.push(item.uid + ' -> ' + hit.item.uid) }
    else { res.none++; res.misses.push(item.uid + ' occluded') }
    // 屏幕上很小的东西：点在贴纸旁边 8 像素不算点中它
    if (s.size < 16) {
      res.tiny++
      const beside = view.pick(s.x + Math.max(s.w, s.h) / 2 + 8, s.y, board, [item], 0, 24)
      if (beside) res.tinyBeside++
    }
  })
  return res
}
