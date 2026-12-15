// 关卡里要找的东西看不看得见（真 3D 模型，算上别的物品互相挡）：node tools/item-visibility.mjs [--levels 200 | --free] [--show 20]
// 每关按游戏里的样子摆好所有物品（位置、大小、朝向和 view.js 一样），用“看一眼”镜头对准每件目标，
// 从镜头往目标模型朝镜头那一面的顶点打射线，先撞到家具或别的物品就算被挡。可见比例 < PASS 的目标列出来。
// spot-visibility.mjs 只查家具挡位置；这里查的是摆上真东西以后（电脑、台灯这类大件会把旁边平躺的剪刀挡住）。
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { occluders } from './spot-visibility.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const js = (p) => require(path.join(here, '../js', p))
const { buildLevel } = js('game/level.js')
const { getTier } = js('game/difficulty.js')
const { houseFor } = js('world/houses/index.js')
const { itemScale, itemYaw, jitterOf } = js('world/view.js')
const { buildModel } = js('world/models/index.js')
const kit = js('world/kit.js')
const room = js('room3d.js')
const THREE = kit.THREE

export const PASS = 0.6
const ASPECT = 0.72
const MAX_PTS = 48

// 模型模板：和 view.js 的 modelTemplate 一样量“看上去多大”（span），不合并、不要描边网格
const templates = {}
function template(id) {
  if (templates[id] !== undefined) return templates[id]
  const g = new THREE.Group()
  if (!buildModel(id, g)) return (templates[id] = null)
  kit.bake(g, { item: true })
  const box = new THREE.Box3().setFromObject(g)
  const size = box.getSize(new THREE.Vector3())
  const dims = [size.x, size.y, size.z].sort((a, b) => b - a)
  const meshes = []
  g.traverse((o) => { if (o.isMesh && !o.userData.ink) meshes.push(o) })
  return (templates[id] = { group: g, meshes, span: Math.max(dims[0] * 0.75, (dims[0] + dims[1]) / 2), height: size.y, width: Math.max(size.x, size.z) })
}

// 按游戏里的样子摆一件物品，返回它的网格（世界矩阵已更新，带包围球）
function placeModel(item) {
  const t = template(item.id)
  if (!t) return null
  const g = t.group.clone()
  const f = itemScale(item, t)
  g.position.set(item.ax, item.ay, item.az)
  g.rotation.set(0, itemYaw(item, room.focusItem({ aspect: ASPECT }, item).yaw, jitterOf(item.uid)), 0)
  g.scale.set(f, f, f)
  g.updateMatrixWorld(true)
  const meshes = []
  g.traverse((o) => {
    if (!o.isMesh || o.userData.ink) return
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
    meshes.push({ mesh: o, c: o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), r: o.geometry.boundingSphere.radius * f, item })
  })
  return meshes
}

function camPos(item) {
  const cam = room.clampCamera(Object.assign({ aspect: ASPECT }, room.focusItem({ aspect: ASPECT }, item)))
  const cp = Math.cos(cam.pitch)
  return new THREE.Vector3(
    cam.tx + cam.dist * Math.sin(cam.yaw) * cp,
    cam.ty + cam.dist * Math.sin(cam.pitch),
    cam.tz + cam.dist * Math.cos(cam.yaw) * cp)
}

function segDist(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz)))
  return Math.hypot(a.x + abx * t - p.x, a.y + aby * t - p.y, a.z + abz * t - p.z)
}

// 目标模型朝镜头那一面的顶点（世界坐标），最多 MAX_PTS 个
function facePoints(meshes, eye) {
  const pts = []
  const p = new THREE.Vector3()
  const n = new THREE.Vector3()
  meshes.forEach(({ mesh }) => {
    const pos = mesh.geometry.attributes.position
    const nor = mesh.geometry.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      if (nor) {
        n.fromBufferAttribute(nor, i).transformDirection(mesh.matrixWorld)
        if (n.dot(eye.clone().sub(p)) <= 0) continue
      }
      pts.push(p.clone())
    }
  })
  if (pts.length <= MAX_PTS) return pts
  const step = pts.length / MAX_PTS
  return Array.from({ length: MAX_PTS }, (_, i) => pts[Math.floor(i * step)])
}

const ray = new THREE.Raycaster()
const hits = []
function visibility(target, mine, others, eye) {
  const pts = facePoints(mine, eye)
  if (!pts.length) return { v: 1, by: null }
  const mid = mine[0].c
  const reach = mine.reduce((m, x) => Math.max(m, x.r), 0)
  const near = others.filter((m) => segDist(m.c, eye, mid) <= m.r + reach)
  let seen = 0
  const by = new Map()
  const dir = new THREE.Vector3()
  pts.forEach((p) => {
    dir.subVectors(p, eye)
    const d = dir.length()
    ray.set(eye, dir.normalize())
    ray.far = d - 0.012
    let blocked = null
    for (let k = 0; k < near.length && !blocked; k++) {
      hits.length = 0
      near[k].mesh.raycast(ray, hits)
      if (hits.length) blocked = near[k]
    }
    if (!blocked) seen++
    else {
      const tag = blocked.item ? blocked.item.id : 'furniture'
      by.set(tag, (by.get(tag) || 0) + 1)
    }
  })
  let top = null
  by.forEach((n, k) => { if (!top || n > by.get(top)) top = k })
  return { v: seen / pts.length, by: top }
}

const furniture = {}
function furnitureOf(houseId) {
  return furniture[houseId] || (furniture[houseId] = occluders(houseId).meshes)
}

// 一关里每件目标的可见比例
export function measureLevel(level) {
  // 和游戏里一样补上姿势、头顶空间、邻位距离、朝向（room3d.prepViews）
  const items = level.items.map((item) => Object.assign({}, item))
  room.prepViews(items, level.house)
  level = Object.assign({}, level, { items })
  const placed = level.items.map((item) => ({ item, meshes: placeModel(item) })).filter((x) => x.meshes)
  const walls = furnitureOf(level.house)
  return placed.filter((x) => x.item.target).map((x) => {
    const eye = camPos(x.item)
    const others = walls.concat(...placed.filter((y) => y !== x).map((y) => y.meshes))
    const r = visibility(x.item, x.meshes, others, eye)
    return { id: x.item.id, room: x.item.room, home: x.item.home, pose: x.item.pose, v: r.v, by: r.by }
  })
}

const MODES = ['checklist', 'mismatch', 'relay']
export function levelsToCheck(count) {
  const out = []
  for (let n = 0; n < count; n++) {
    MODES.forEach((mode, k) => {
      const clears = (n * 7 + k * 53) % 200
      out.push({ seed: 1000 + n * 31 + k, mode, clears, house: houseFor({ phase: 'formal', mode, clears, day: '' }) })
    })
  }
  return out
}

// 按当天选房页的实际清单，覆盖六栋房子、首个大扫除和后面的轻松局，各换一批。
function freeChecks() {
  const houses = js('world/houses')
  const { LEVEL_COUNT } = js('game/plan')
  const { fresh } = js('game/storage')
  const { roundOf, buildRound } = js('game/round-spec')
  const { freeSpec } = js('game/free')
  const data = fresh()
  const checks = []
  for (let i = 0; i <= 10; i++) {
    data.clearsBy.checklist = LEVEL_COUNT + i
    for (const house of houses.ORDER) {
      for (const variant of [0, 1]) {
        const spec = roundOf(freeSpec(data, { house, variant }), data)
        const { level } = buildRound(spec, data, houses)
        if (level.house !== house) throw new Error('未能加载指定的小屋 ' + house)
        checks.push({ level, seed: spec.seed, mode: spec.selectedMode, clears: spec.clears, house })
      }
    }
  }
  return checks
}

export function measureMany(count, free = false) {
  const bad = []
  let total = 0
  const checks = free ? freeChecks() : levelsToCheck(count)
  checks.forEach((o) => {
    const level = o.level || buildLevel({ seed: o.seed, mode: o.mode, tier: getTier(o.clears), seat: 'a', phase: 'formal', house: o.house })
    measureLevel(level).forEach((t) => {
      total++
      if (t.v < PASS) bad.push(Object.assign({ mode: o.mode, clears: o.clears, seed: o.seed, house: o.house }, t))
    })
  })
  return { total, bad }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d }
  const t0 = Date.now()
  const { total, bad } = measureMany(arg('--levels', 60), process.argv.includes('--free'))
  bad.sort((a, b) => a.v - b.v).slice(0, arg('--show', 20)).forEach((b) => {
    console.log(`${b.v.toFixed(2)} ${b.id.padEnd(10)} ${b.pose.padEnd(5)} ${b.house}/${b.room}:${b.home} 挡:${b.by}  (${b.mode} clears=${b.clears} seed=${b.seed})`)
  })
  const byItem = {}
  bad.forEach((b) => { if (b.by !== 'furniture') byItem[b.by] = (byItem[b.by] || 0) + 1 })
  console.log(`目标 ${total} 件；看不清（< ${PASS}）${bad.length} 件，其中被别的物品挡 ${bad.filter((b) => b.by !== 'furniture').length} 件 ${JSON.stringify(byItem)}；用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`)
  process.exit(bad.length ? 1 : 0)
}
