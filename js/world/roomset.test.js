const test = require('node:test')
const assert = require('node:assert/strict')
const kit = require('./kit')
const { THREE } = kit
const { roomset, PALETTES } = require('../adventure/roomset')
const { POS, TABLE } = require('../adventure/stage')

test('六种舞台在四季、昼夜和庆祝时不越界，不遮住七个藏处和桌面', () => {
  assert.equal(PALETTES.length, 6)
  const eye = new THREE.Vector3(0.85, 7.6, 9.8)
  for (const [room, palette] of PALETTES.entries()) {
    for (const name of ['wood', 'trim', 'accent', 'soft', 'ink', 'sky', 'ground']) assert.match(palette[name], /^#[0-9a-f]{6}$/i)
    const seasons = new Set()
    for (let season = 0; season < 4; season++) {
      const root = new THREE.Group()
      const pose = kit.withDetail(0.69, () => roomset(root, kit, room, season))
      kit.bake(root, { parts: true })
      let count = 0
      root.traverse(o => { if (o.isMesh) count += o.geometry.attributes.position.count })
      seasons.add(count)
      for (const args of [[0, 0, -1], [1.7, 0.54, -1], [3.16, 1, 0.73]]) {
        pose(...args)
        root.updateMatrixWorld(true)
        const box = new THREE.Box3().setFromObject(root, true)
        assert.ok(box.min.distanceTo(new THREE.Vector3(-2.85, -0.31, -2.02)) < 0.001)
        assert.ok(box.max.distanceTo(new THREE.Vector3(2.85, 3.35, 2.15)) < 0.001)
        for (const pos of POS.concat([TABLE])) {
          const origin = new THREE.Vector3(...pos)
          origin.y += 0.22
          const ray = new THREE.Raycaster(origin, eye.clone().sub(origin).normalize())
          assert.equal(ray.intersectObject(root).length, 0, room + '/' + season + '/' + pos)
        }
      }
    }
    assert.equal(seasons.size, 4)
  }
})

test('窗帘和炉火持续活动，昼夜可逆，烟花按结局时间出现并收尾', () => {
  const root = new THREE.Group()
  const pose = roomset(root, kit, 4, 3)
  kit.bake(root, { parts: true })
  function state(t, night, finish) {
    pose(t, night, finish)
    root.updateMatrixWorld(true)
    const meshes = []
    root.traverseVisible(o => { if (o.isMesh) meshes.push(o.matrixWorld.toArray()) })
    return meshes
  }
  const day = state(0, 0, -1)
  assert.notDeepEqual(state(0.85, 0, -1), day)
  const night = state(0, 1, -1)
  assert.notDeepEqual(night, day)
  for (const t of [0.4, 1, 1.96, 2.52]) assert.ok(state(t, 1, t).length > night.length)
  assert.equal(state(4, 1, 4).length, night.length)
  assert.deepEqual(state(0, 0, -1), day)
})
