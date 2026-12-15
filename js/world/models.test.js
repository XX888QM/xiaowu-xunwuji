// node --test js/world/models.test.js —— 物品 3D 模型的自检：能搭出来、底面贴地、居中、大小合适、面数不爆
const test = require('node:test')
const assert = require('node:assert/strict')
const kit = require('./kit')
const { MODELS } = require('./models/index')
const { ITEMS } = require('../game/items')

const THREE = kit.THREE
const ids = {}
ITEMS.forEach(function (d) { ids[d.id] = d })

test('每个模型都对应一件物品，搭得出来，底面贴地、水平居中、最长边 0.12–0.5 米、三角形 ≤ 6000', function () {
  const bad = []
  Object.keys(MODELS).forEach(function (id) {
    if (!ids[id]) return bad.push(id + ' 不是物品表里的 id')
    const g = new THREE.Group()
    MODELS[id](g, kit)
    kit.bake(g)
    const box = new THREE.Box3().setFromObject(g)
    const size = box.getSize(new THREE.Vector3())
    const span = Math.max(size.x, size.y, size.z)
    let tris = 0
    let finite = true
    g.traverse(function (o) {
      if (!o.isMesh || o.userData.ink) return
      const pos = o.geometry.attributes.position
      tris += pos.count / 3
      for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) finite = false
    })
    if (!finite) bad.push(id + ' 有 NaN 顶点')
    if (box.min.y < -0.012 || box.min.y > 0.02) bad.push(id + ' 底面不贴地 minY=' + box.min.y.toFixed(3))
    const cx = (box.min.x + box.max.x) / 2
    const cz = (box.min.z + box.max.z) / 2
    if (Math.abs(cx) > 0.07 || Math.abs(cz) > 0.07) bad.push(id + ' 没居中 ' + cx.toFixed(2) + ',' + cz.toFixed(2))
    if (span < 0.12 || span > 0.5) bad.push(id + ' 大小 ' + span.toFixed(2))
    if (tris > 6000) bad.push(id + ' 三角形 ' + tris)
  })
  assert.deepEqual(bad, [])
})

test('所有物品都有 3D 模型', function () {
  const missing = ITEMS.filter(function (d) { return !MODELS[d.id] }).map(function (d) { return d.id + ' ' + d.name })
  assert.deepEqual(missing, [], '还没做模型的物品')
})

test('物品模型尺寸表是最新的（不是就跑 node tools/build-spots.mjs）', function () {
  const { MODELS, BONUS, DIMS, measureDims } = require('./models/index')
  const now = {}
  Object.keys(MODELS).concat(Object.keys(BONUS)).forEach(function (id) { now[id] = measureDims(id) })
  assert.deepEqual(DIMS, now)
})
