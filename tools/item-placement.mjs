// 关卡里每件 3D 物品摆得对不对（不用浏览器）：node tools/item-placement.mjs [--levels 40] [--show 25]
// 按游戏里的样子把每件物品摆好（位置、大小、朝向和 view.js 一样），对每件查三样：
//   托 held：底面（中心 + 前后左右 4 个点，取模型底面范围的 70%）往下 5 厘米内有没有台面托着。< 0.6 = 悬空 / 一大半伸到台面外
//   埋 sunk：模型的包围盒（缩 15%）有多少个角戳进了家具或墙里（从模型中心往角上打射线，半路撞到就算）。≥ 3 个角 = 陷进去了
//   大小 span：模型最长边几米（太小看不清，太大不像话）
// 输出按“位置种类”汇总，再列出最糟的几件。只看家具和墙，不看物品之间。
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { occluders } from './spot-visibility.mjs'
import { levelsToCheck } from './item-visibility.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const js = (p) => require(path.join(here, '../js', p))
const { buildLevel } = js('game/level.js')
const { getTier } = js('game/difficulty.js')
const { itemScale, itemYaw, jitterOf } = js('world/view.js')
const { buildModel } = js('world/models/index.js')
const kit = js('world/kit.js')
const room = js('room3d.js')
const THREE = kit.THREE

export const HELD = 0.6
export const SUNK = 3

const boxes = {}
function modelBox(id) {
  if (boxes[id] !== undefined) return boxes[id]
  const g = new THREE.Group()
  if (!buildModel(id, g)) return (boxes[id] = null)
  g.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(g, true)
  const size = box.getSize(new THREE.Vector3())
  const d = [size.x, size.y, size.z].sort((a, b) => b - a)
  return (boxes[id] = { box, size, span: Math.max(d[0] * 0.75, (d[0] + d[1]) / 2), height: size.y, width: Math.max(size.x, size.z) })
}

const walls = {}
function wallsOf(houseId) {
  return walls[houseId] || (walls[houseId] = occluders(houseId).meshes)
}

const ray = new THREE.Raycaster()
const hits = []
function hit(o, dir, far, meshes) {
  ray.set(o, dir)
  ray.far = far
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i]
    if (m.c.distanceTo(o) > m.r + far) continue
    hits.length = 0
    m.mesh.raycast(ray, hits)
    if (hits.length) return true
  }
  return false
}

const DOWN = new THREE.Vector3(0, -1, 0)
export function checkItem(item, meshes) {
  const t = modelBox(item.id)
  if (!t) return null
  const f = itemScale(item, t)
  const yaw = itemYaw(item, room.focusItem({ aspect: 0.72 }, item).yaw, jitterOf(item.uid))
  const base = item.ay
  const m4 = new THREE.Matrix4().compose(new THREE.Vector3(item.ax, base, item.az), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(f, f, f))
  const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m4)
  const b = t.box
  const cx = (b.min.x + b.max.x) / 2
  const cz = (b.min.z + b.max.z) / 2
  const hx = (b.max.x - b.min.x) / 2
  const hz = (b.max.z - b.min.z) / 2
  const near = meshes.filter((m) => m.c.distanceTo(new THREE.Vector3(item.ax, base, item.az)) <= m.r + 1)
  // 托
  let held = 0
  const feet = [[0, 0], [-0.7, 0], [0.7, 0], [0, -0.7], [0, 0.7]]
  feet.forEach((p) => {
    const o = at(cx + p[0] * hx, 0, cz + p[1] * hz)
    o.y = base + 0.03
    // 木地板一条条之间有缝：正下方没有就往旁边 2 厘米再探
    const side = o.clone()
    side.x += 0.02
    side.z += 0.02
    if (hit(o, DOWN, 0.08, near) || hit(side, DOWN, 0.08, near)) held++
  })
  // 埋：从模型中心（半高）往 8 个角（缩 15%）打射线
  const mid = at(cx, (b.min.y + b.max.y) / 2, cz)
  let sunk = 0
  ;[-1, 1].forEach((sx) => [0.15, 1].forEach((sy) => [-1, 1].forEach((sz) => {
    const corner = at(cx + sx * hx * 0.85, b.min.y + (b.max.y - b.min.y) * (sy === 1 ? 0.85 : 0.15), cz + sz * hz * 0.85)
    const dir = corner.clone().sub(mid)
    const len = dir.length()
    if (len > 1e-4 && hit(mid, dir.normalize(), len, near)) sunk++
  })))
  return { held: held / feet.length, sunk, span: t.span * f, width: t.width * f, height: t.height * f }
}

export function checkMany(count) {
  const rows = []
  levelsToCheck(count).forEach((o) => {
    const level = buildLevel({ seed: o.seed, mode: o.mode, tier: getTier(o.clears), seat: 'a', phase: 'formal', house: o.house })
    const items = level.items.map((item) => Object.assign({}, item))
    room.prepViews(items, level.house)
    const meshes = wallsOf(level.house)
    items.forEach((item) => {
      const r = checkItem(item, meshes)
      if (r) rows.push(Object.assign({ id: item.id, house: level.house, room: item.room, home: item.home, pose: item.pose, target: !!item.target, seed: o.seed, clears: o.clears }, r))
    })
  })
  return rows
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d }
  const t0 = Date.now()
  const rows = checkMany(arg('--levels', 40))
  const by = {}
  rows.forEach((r) => {
    const k = r.home
    const s = by[k] || (by[k] = { n: 0, float: 0, sunk: 0 })
    s.n++
    if (r.held < HELD) s.float++
    if (r.sunk >= SUNK) s.sunk++
  })
  console.log('位置种类     件数   悬空/伸出   陷进家具')
  Object.entries(by).sort((a, b) => (b[1].float + b[1].sunk) / b[1].n - (a[1].float + a[1].sunk) / a[1].n).forEach(([k, s]) => {
    console.log(k.padEnd(11), String(s.n).padStart(5), String(s.float).padStart(6) + ' ' + ((s.float / s.n) * 100).toFixed(0).padStart(3) + '%', String(s.sunk).padStart(6) + ' ' + ((s.sunk / s.n) * 100).toFixed(0).padStart(3) + '%')
  })
  const bad = rows.filter((r) => r.held < HELD || r.sunk >= SUNK)
  const show = arg('--show', 25)
  bad.sort((a, b) => (a.held - b.held) || (b.sunk - a.sunk)).slice(0, show).forEach((r) => {
    console.log(`托 ${r.held.toFixed(1)} 埋 ${r.sunk} ${r.id.padEnd(10)} ${r.pose.padEnd(5)} 宽 ${r.width.toFixed(2)} 高 ${r.height.toFixed(2)} ${r.house}/${r.room}:${r.home}${r.target ? ' [目标]' : ''} (clears=${r.clears} seed=${r.seed})`)
  })
  const spans = rows.map((r) => r.span).sort((a, b) => a - b)
  const q = (p) => spans[Math.floor(p * (spans.length - 1))].toFixed(2)
  console.log(`物品 ${rows.length} 件；悬空/伸出 ${rows.filter((r) => r.held < HELD).length} 件，陷进家具 ${rows.filter((r) => r.sunk >= SUNK).length} 件；大小（米）最小 ${q(0)} 中位 ${q(0.5)} 最大 ${q(1)}；用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`)
}
