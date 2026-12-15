// 房间自检（不需要浏览器）：node tools/room-check.mjs kitchen [房子 id，默认第一栋]
// 看：物品位置是不是悬空/陷进家具、位置够不够多、间距、面数。有 ERROR 就必须改。
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const id = process.argv[2]
const houseId = process.argv[3] || ''
if (!id) { console.log('用法: node tools/room-check.mjs <living|kitchen|bedroom|kids|study|bath|hall> [房子 id]'); process.exit(1) }

const Module = require('module')
const orig = Module._load
Module._load = function (req, parent, isMain) {
  // 别的房间换成空壳（别人改一半的文件不影响你）：房间文件都按槽位起名（rooms/kitchen.js、houses/xx/kitchen.js）
  const m = /\/(kitchen|living|study|bath|bedroom|kids|hall)(\.js)?$/.exec(req)
  if (m && m[1] !== id) {
    return { id: m[1], name: m[1], style: { wall: '#ddd', floor: '#ccc', floorKind: 'wood', size: [4, 3.2] }, build: () => [] }
  }
  return orig.apply(this, arguments)
}
const { buildHouse } = require(path.join(here, '../js/world/house.js'))
const THREE = require(path.join(here, '../js/world/kit.js')).THREE

let report = null
buildHouse(id, {
  beforeBake(def, group, spots) {
    group.updateMatrixWorld(true)
    const solids = []
    let tris = 0
    group.traverse((o) => {
      if (!o.isMesh) return
      const pos = o.geometry.attributes.position
      tris += (o.geometry.index ? o.geometry.index.count : pos.count) / 3
      const box = new THREE.Box3().setFromObject(o)
      solids.push(box)
    })
    report = { tris, solids, spots }
  },
}, houseId)

const { tris, solids, spots } = report
const errors = []
const warns = []
if (spots.length < 22) errors.push(`位置太少: ${spots.length} 个，至少 22 个`)
if (tris > 90000) errors.push(`面数太多: ${Math.round(tris)}，要 ≤ 90000`)
else if (tris > 60000) warns.push(`面数偏多: ${Math.round(tris)}`)

const kinds = {}
spots.forEach((s) => { kinds[s.kind] = (kinds[s.kind] || 0) + 1 })
if (Object.keys(kinds).length < 5) errors.push(`家具种类太少: ${Object.keys(kinds).join(',')}，至少 5 种`)
const deepN = spots.filter((s) => s.deep).length
const easyN = spots.filter((s) => s.easy).length
if (easyN < 4) warns.push(`easy 位置只有 ${easyN} 个（开局第一眼能看见的，建议 ≥ 4）`)
if (deepN < 4) warns.push(`deep 位置只有 ${deepN} 个（藏得深的，建议 ≥ 4）`)

const IH = 0.4
const IW = 0.15
spots.forEach((s, i) => {
  const tag = `#${i} ${s.kind}(${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)})`
  const bx = id === 'hall' ? 6.3 : 1.92
  const bzMin = id === 'hall' ? -3.9 : -1.55
  const bzMax = id === 'hall' ? 3.9 : 1.5
  if (Math.abs(s.x) > bx || s.z < bzMin || s.z > bzMax || s.y > 2.5 || s.y < 0) {
    errors.push(`${tag} 超出房间范围 (x±1.9, z -1.55..1.5, y 0..2.5)`)
  }
  // 脚下要有东西托着：某个物体顶面在 spot.y 附近且覆盖 (x,z)；地面(y≤0.06)直接算
  if (s.y > 0.06) {
    const supported = solids.some((b) =>
      Math.abs(b.max.y - s.y) <= 0.05 && s.x >= b.min.x - 0.02 && s.x <= b.max.x + 0.02 && s.z >= b.min.z - 0.02 && s.z <= b.max.z + 0.02)
    if (!supported) errors.push(`${tag} 悬空：脚下 ±0.05 内没有顶面`)
  }
  // 身体不能插进别的东西：取物品身体的小盒子，和“又高又厚”的物体包围盒相交就报
  const body = new THREE.Box3(
    new THREE.Vector3(s.x - IW, s.y + 0.08, s.z - IW * 0.6),
    new THREE.Vector3(s.x + IW, s.y + IH, s.z + IW * 0.6))
  const hit = solids.filter((b) => {
    const h = b.max.y - b.min.y
    const w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z)
    if (h < 0.07) return false
    if (w > 3.5) return false
    return b.intersectsBox(body)
  })
  if (hit.length) warns.push(`${tag} 身体可能插进家具 (${hit.length} 个包围盒相交)`)
})
for (let i = 0; i < spots.length; i++) {
  for (let j = i + 1; j < spots.length; j++) {
    const a = spots[i]
    const b = spots[j]
    if (Math.abs(a.y - b.y) > 0.3) continue
    const d = Math.hypot(a.x - b.x, a.z - b.z)
    if (d < (a.r + b.r) * 0.9 && d < 0.34) errors.push(`#${i} 和 #${j} 距离只有 ${d.toFixed(2)}，物品会叠在一起（至少 0.34）`)
  }
}
console.log(`房间 ${id}: 位置 ${spots.length}，面数 ${Math.round(tris)}，种类 ${JSON.stringify(kinds)}，easy ${easyN}，deep ${deepN}`)
warns.slice(0, 40).forEach((w) => console.log('WARN  ' + w))
errors.slice(0, 40).forEach((e) => console.log('ERROR ' + e))
console.log(errors.length ? `不合格：${errors.length} 个 ERROR` : '通过（ERROR 为 0）')
process.exit(errors.length ? 1 : 0)
