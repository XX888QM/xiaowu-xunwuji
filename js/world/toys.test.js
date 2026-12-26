const test = require('node:test')
const assert = require('node:assert/strict')
const kit = require('./kit')
const { Group, Box3, Vector3 } = kit.THREE
const { PARTS, toy, trinket } = require('../adventure/toys')

const ids = Object.keys(PARTS)

function stageToy(id) {
  const scene = new Group()
  const model = kit.withDetail(0.69, () => toy(scene, kit, id))
  kit.bake(scene, { parts: true, item: true })
  assert.equal(model.root.parent, scene)
  return model
}

function visible(root) {
  root.updateMatrixWorld(true)
  const mesh = []
  root.traverseVisible(o => {
    if (o.isMesh && !o.userData.ink) mesh.push([o.geometry.uuid, ...o.matrixWorld.elements])
  })
  return mesh
}

test('十二个摆件的三件藏物能按任意顺序归位，改变顺序不留旧姿态', () => {
  assert.equal(ids.length, 12)
  assert.equal(new Set(Object.values(PARTS).flat()).size, 36)
  for (const id of ids) {
    const { root, pose } = stageToy(id)
    const masks = new Set()
    for (let mask = 0; mask < 8; mask++) {
      pose(0, mask, -1, 0)
      const meshes = visible(root)
      assert.ok(meshes.length > 0, id)
      masks.add(meshes.map(row => row[0]).join())
    }
    assert.equal(masks.size, 8, id)
    pose(1, 7, -1, 0.45)
    const almost = visible(root)
    pose(2, 7, 0.4, 1)
    const start = visible(root)
    pose(3, 7, 1.4, 1)
    assert.notDeepEqual(visible(root), start, id)
    assert.notDeepEqual(start, almost, id)
    pose(1, 7, -1, 0.45)
    assert.deepEqual(visible(root), almost, id)
  }
})

test('庆祝动画贴台、不越界，持续播放时复用已烘焙的网格', () => {
  for (const id of ids) {
    const { root, pose } = stageToy(id)
    const box = new Box3()
    function measure() {
      const meshes = []
      root.traverse(o => {
        if (o.isMesh && !o.userData.ink) meshes.push(o.geometry)
      })
      return meshes
    }
    const geometry = measure()
    const tris = geometry.reduce((sum, geo) => sum + geo.attributes.position.count / 3, 0)
    assert.ok(tris > 0 && tris <= 6000, id)
    let peak = 0
    for (let i = -4; i < 64; i++) {
      pose(91 + i / 16, 7, i < 0 ? -1 : i / 16, i < 0 ? 1 + i / 4 : 1)
      box.setFromObject(root, true)
      assert.ok(Math.abs(box.min.y) < 0.001 && box.max.y < 1.16, id)
      assert.ok(box.min.x >= -0.8 && box.max.x <= 0.8 && box.min.z >= -0.66 && box.max.z <= 0.66, id)
      peak = Math.max(peak, box.max.y)
    }
    assert.ok(peak > 0.85, id)
    assert.deepEqual(measure(), geometry, id)
  }
})

test('藏物以底面中心为锚点，无效编号不向场景插入空组', () => {
  const scene = new Group()
  assert.throws(() => toy(scene, kit, 'constructor'), RangeError)
  assert.throws(() => trinket(scene, kit, 'cake', 3), RangeError)
  assert.throws(() => trinket(scene, kit, '__proto__', 0), RangeError)
  assert.equal(scene.children.length, 0)
  for (const id of ids) {
    assert.equal(PARTS[id].length, 3)
    for (let i = 0; i < 3; i++) {
      const piece = kit.withDetail(0.69, () => trinket(scene, kit, id, i))
      kit.bake(piece, { parts: true, item: true })
      const box = new Box3().setFromObject(piece, true)
      const center = box.getCenter(new Vector3())
      assert.ok(Math.abs(box.min.y) < 0.001 && Math.hypot(center.x, center.z) < 0.001, PARTS[id][i])
      assert.ok(box.max.y > 0.01 && Number.isFinite(box.max.y), PARTS[id][i])
    }
  }
})
