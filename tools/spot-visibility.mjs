// 物品位置可见度检查（不需要浏览器）：node tools/spot-visibility.mjs [--all] [--house <id>]（不给 --house 就查所有房子）
// 对每个物品位置：用“看一眼”的镜头（room3d.focusItem，aspect 0.72）看过去，把贴纸当作
// 底边中心站在位置上、竖直、宽高 ITEM_H*s、正面朝镜头水平方向的方片，取 5×5 采样点，
// 从镜头往每个点打射线，先撞到家具/墙（留 0.03 余量）就算被挡。可见比例 < 0.5 不合格。
// s 取最小和最大两种：最小 = 杂物最小缩放 0.7 × 小件档 0.85，最大 = 大件档 1.15（见 items.js 的 size）。
// 遮挡体 = 游戏点选用的那批网格（bake 前的原网格，几何完全一样，只是没合并，好做包围球粗筛）。
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const { buildHouse, localToWorld } = require(path.join(here, '../js/world/house.js'))
const { HOUSES } = require(path.join(here, '../js/world/houses/index.js'))
const { ITEM_H, LIE_LIFT, stickerYaw } = require(path.join(here, '../js/world/view.js'))
const { OPEN_KINDS } = require(path.join(here, '../js/game/items.js'))
const room = require(path.join(here, '../js/room3d.js'))
const THREE = require(path.join(here, '../js/world/kit.js')).THREE

export const PASS = 0.5
export const SIZES = [0.7 * 0.85, 1.15]
export const ASPECT = 0.72
const N = 5
const MARGIN = 0.03

export function occluders(houseId) {
  const meshes = []
  const spots = []
  const take = (o, def) => {
    if (!o.isMesh) return
    const g = o.geometry
    if (!g.boundingSphere) g.computeBoundingSphere()
    const sphere = g.boundingSphere.clone().applyMatrix4(o.matrixWorld)
    meshes.push({ mesh: o, c: sphere.center, r: sphere.radius, def })
  }
  const built = buildHouse(null, {
    beforeBake(def, group, local) {
      group.updateMatrixWorld(true)
      group.traverse((o) => { if (o.isMesh && !o.userData.noBake) take(o, def) })
      local.forEach((s) => {
        const p = localToWorld(def, s.x, s.y, s.z)
        spots.push({ house: houseId, room: def.id, kind: s.kind, deep: s.deep, easy: s.easy, stand: s.stand, x: s.x, y: s.y, z: s.z, ax: p[0], ay: p[1], az: p[2] })
      })
    },
  }, houseId)
  built.root.children[0].updateMatrixWorld(true)
  built.root.children[0].traverse((o) => { if (o.isMesh && o.userData.baked && !o.userData.ink) take(o) })
  return { meshes, spots }
}

// 点到线段 ab 的距离
function segDist(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz)))
  return Math.hypot(a.x + abx * t - p.x, a.y + aby * t - p.y, a.z + abz * t - p.z)
}

function camPos(spot) {
  const cam = room.clampCamera(Object.assign({ aspect: ASPECT }, room.focusItem({ aspect: ASPECT }, spot)))
  const cp = Math.cos(cam.pitch)
  return new THREE.Vector3(
    cam.tx + cam.dist * Math.sin(cam.yaw) * cp,
    cam.ty + cam.dist * Math.sin(cam.pitch),
    cam.tz + cam.dist * Math.cos(cam.yaw) * cp)
}

const ray = new THREE.Raycaster()
const hits = []
export function ratio(spot, meshes, s) {
  const eye = camPos(spot)
  const w = ITEM_H * s
  const yaw = stickerYaw(room.focusItem({ aspect: ASPECT }, spot).yaw, spot)
  const rx = Math.cos(yaw)
  const rz = -Math.sin(yaw)
  const mid = new THREE.Vector3(spot.ax, spot.ay + w / 2, spot.az)
  // ponytail: 包围球粗筛（离镜头→贴纸中心这条线段够近的网格才求交），够快就不上 BVH
  const near = meshes.filter((m) => segDist(m.c, eye, mid) <= m.r + w * 0.75)
  let seen = 0
  const by = new Map()
  const p = new THREE.Vector3()
  const dir = new THREE.Vector3()
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const u = ((i + 0.5) / N - 0.5) * w
      p.set(spot.ax + rx * u, spot.ay + ((j + 0.5) / N) * w, spot.az + rz * u)
      dir.subVectors(p, eye)
      const d = dir.length()
      ray.set(eye, dir.normalize())
      ray.far = d - MARGIN
      let blocked = null
      for (let k = 0; k < near.length && !blocked; k++) {
        hits.length = 0
        near[k].mesh.raycast(ray, hits)
        if (hits.length) blocked = near[k]
      }
      if (!blocked) seen++
      else by.set(blocked, (by.get(blocked) || 0) + 1)
    }
  }
  let top = null
  by.forEach((n, m) => { if (!top || n > by.get(top)) top = m })
  return { v: seen / (N * N), by: top }
}

// 平躺姿势（笔、书、手机…放在敞开台面上时）：贴纸平放在位置上、中心对准位置点。
// 看得见的比例同上；另外从每个采样点往下 6cm 找台面，“托得住”的比例 < 0.8 就是悬在桌边外/压进家具里。
export const SUPPORT = 0.8
const down = new THREE.Vector3(0, -1, 0)
export function lieRatio(spot, meshes, s) {
  const eye = camPos(spot)
  const w = ITEM_H * s
  const yaw = room.focusItem({ aspect: ASPECT }, spot).yaw
  const rx = Math.cos(yaw), rz = -Math.sin(yaw)
  const fx = Math.sin(yaw), fz = Math.cos(yaw)
  const y = spot.ay + LIE_LIFT
  const mid = new THREE.Vector3(spot.ax, y, spot.az)
  const near = meshes.filter((m) => segDist(m.c, eye, mid) <= m.r + w * 0.75)
  const under = meshes.filter((m) => m.c.distanceTo(mid) <= m.r + w)
  let seen = 0
  let held = 0
  const by = new Map()
  const p = new THREE.Vector3()
  const dir = new THREE.Vector3()
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const u = ((i + 0.5) / N - 0.5) * w
      const v = ((j + 0.5) / N - 0.5) * w
      p.set(spot.ax + rx * u + fx * v, y, spot.az + rz * u + fz * v)
      dir.subVectors(p, eye)
      const d = dir.length()
      ray.set(eye, dir.normalize())
      ray.far = d - MARGIN
      let blocked = null
      for (let k = 0; k < near.length && !blocked; k++) {
        hits.length = 0
        near[k].mesh.raycast(ray, hits)
        if (hits.length) blocked = near[k]
      }
      if (!blocked) seen++
      else by.set(blocked, (by.get(blocked) || 0) + 1)
      ray.set(new THREE.Vector3(p.x, y + 0.02, p.z), down)
      ray.far = 0.06
      let ok = false
      for (let k = 0; k < under.length && !ok; k++) {
        hits.length = 0
        under[k].mesh.raycast(ray, hits)
        if (hits.length) ok = true
      }
      if (ok) held++
    }
  }
  let top = null
  by.forEach((n, m) => { if (!top || n > by.get(top)) top = m })
  return { v: seen / (N * N), held: held / (N * N), by: top }
}

// 挡住它最多的那块东西：所属房间 + 该网格包围球心在那个房间里的局部坐标（墙/外景记为 shell）
function blockerTag(m) {
  if (!m) return ''
  const f = (n) => n.toFixed(2)
  if (!m.def) return ` 挡:shell(${f(m.c.x)},${f(m.c.y)},${f(m.c.z)})`
  const dx = m.c.x - m.def.pos[0]
  const dz = m.c.z - m.def.pos[2]
  const c = Math.cos(m.def.rot)
  const s = Math.sin(m.def.rot)
  return ` 挡:${m.def.id}(${f(dx * c - dz * s)},${f(m.c.y)},${f(dx * s + dz * c)})`
}

// 返回某栋房子每个位置的可见比例，按最小、最大两种大小里差的那个从小到大排
export function measure(houseId) {
  const { meshes, spots } = occluders(houseId)
  spots.forEach((s) => {
    const a = ratio(s, meshes, SIZES[1])
    const b = ratio(s, meshes, SIZES[0])
    s.v1 = a.v
    s.v75 = b.v
    s.vis = Math.min(a.v, b.v)
    s.by = blockerTag(a.v <= b.v ? a.by : b.by)
    if (OPEN_KINDS[s.kind] && !s.stand) {
      const la = lieRatio(s, meshes, SIZES[1])
      const lb = lieRatio(s, meshes, SIZES[0])
      s.lie = Math.min(la.v, lb.v)
      s.held = Math.min(la.held, lb.held)
      s.lieBy = blockerTag(la.v <= lb.v ? la.by : lb.by)
    }
  })
  return spots.sort((a, b) => a.vis - b.vis)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t0 = Date.now()
  const hi = process.argv.indexOf('--house')
  const ids = hi > 0 ? [process.argv[hi + 1]] : HOUSES.map((h) => h.id)
  let list = []
  ids.forEach((id) => { list = list.concat(measure(id)) })
  const bad = list.filter((s) => s.vis < PASS)
  const badLie = list.filter((s) => s.lie != null && (s.lie < PASS || s.held < SUPPORT))
  const show = process.argv.includes('--all') ? list : list.filter((s) => s.vis < 0.8)
  const f = (n) => n.toFixed(2)
  badLie.forEach((s) => {
    console.log(`LIE  看得见 ${f(s.lie)} 托得住 ${f(s.held)} ${s.house}/${s.room.padEnd(8)} ${s.kind.padEnd(10)} 局部(${f(s.x)},${f(s.y)},${f(s.z)})${s.lie < PASS ? s.lieBy : ''}`)
  })
  show.forEach((s) => {
    const tag = s.deep ? ' deep' : s.easy ? ' easy' : ''
    console.log(`${s.vis < PASS ? 'FAIL' : 'ok  '} ${f(s.vis)} (大 ${f(s.v1)} 小 ${f(s.v75)}) ${s.house}/${s.room.padEnd(8)} ${s.kind.padEnd(10)} 局部(${f(s.x)},${f(s.y)},${f(s.z)}) 世界(${f(s.ax)},${f(s.ay)},${f(s.az)})${tag}${s.vis < PASS ? s.by : ''}`)
  })
  const counts = {}
  list.forEach((s) => { const k = s.house + '/' + s.room; counts[k] = (counts[k] || 0) + 1 })
  console.log(`位置 ${list.length} 个 ${JSON.stringify(counts)}；不合格 ${bad.length} 个；平躺不合格 ${badLie.length} 个（给这些位置加 stand:true）；用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`)
  process.exit(bad.length || badLie.length ? 1 : 0)
}
