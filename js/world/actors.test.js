const test = require('node:test')
const assert = require('node:assert/strict')
const kit = require('./kit')
const { actor, OUTFITS } = require('../adventure/actors')
const { Box3, Group, Vector3 } = kit.THREE

function build(kind, outfit) {
  const stage = new Group()
  const model = actor(stage, kit, kind, outfit)
  kit.bake(stage, { parts: true, item: true })
  assert.equal(model.root.parent, stage)
  return model
}

test('六套侦探装和五位小伙伴烘焙后贴地、动作不穿地，单只不超过 7000 个实体三角形', () => {
  assert.equal(OUTFITS.length, 6)
  assert.equal(new Set(OUTFITS).size, 6)
  const animals = OUTFITS.map((_, i) => build('dog', i))
  for (const kind of ['cat', 'penguin', 'chick', 'bear', 'rabbit']) animals.push(build(kind))
  for (const { root, pose } of animals) {
    let triangles = 0
    root.traverse(mesh => {
      if (mesh.isMesh && !mesh.userData.ink) triangles += mesh.geometry.attributes.position.count / 3
    })
    assert.ok(triangles > 0 && triangles <= 7000)
    const box = new Box3().setFromObject(root, true)
    assert.ok(Math.abs(box.min.y) < 0.001 && box.max.y > 0.9 && box.max.y < 1.2)
    assert.ok(box.min.x > -0.5 && box.max.x < 0.5)
    for (const action of ['idle', 'sad', 'cheer', 'run', 'pet', 'eat', 'fetch', 'sleep']) {
      for (const u of [0.08, 0.5, 0.92]) {
        pose(1 + u, action, u)
        box.setFromObject(root, true)
        assert.ok(box.min.y > -0.001 && box.max.y < 1.4, action)
      }
    }
  }
})

test('小狗衔球点随低头、跳起和停步变化，姿势不改外部定位', () => {
  const { root, pose, mouth } = build('dog')
  root.position.set(-0.45, 0.024, 0.25)
  root.scale.setScalar(1.37)
  root.rotation.y = 0.5
  function at(action, phase) {
    pose(0.33, action, phase)
    return mouth.getWorldPosition(new Vector3())
  }
  const idle = at('idle')
  assert.ok(at('eat', 0.5).y < idle.y - 0.3)
  assert.ok(at('fetch', 0.5).y > idle.y + 0.4)
  assert.ok(at('run').distanceTo(idle) > 0.05)
  assert.deepEqual(at('run', 0), idle)
  for (const action of ['pet', 'eat', 'fetch']) assert.deepEqual(at(action, 1), idle)
  assert.deepEqual(root.position.toArray(), [-0.45, 0.024, 0.25])
  assert.equal(root.rotation.y, 0.5)
  assert.deepEqual(root.scale.toArray(), [1.37, 1.37, 1.37])
})
