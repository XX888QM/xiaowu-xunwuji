const test = require('node:test')
const assert = require('node:assert/strict')
const kit = require('./kit')
const { THREE } = kit
const { hideout, NAMES } = require('../adventure/hideouts')
const { PALETTES } = require('../adventure/roomset')
const { TYPES } = require('../adventure/episodes')
const { POS, aim } = require('../adventure/stage')

const palette = PALETTES[0]
const camera = new THREE.Vector3(0.105, 0.625, 1).normalize()
const bake = { parts: true, item: true }

test('七处藏点合并网格后能命中，拖到一半可逆，反复开合不漂移', () => {
  assert.equal(TYPES.length, 7)
  assert.deepEqual(Object.keys(NAMES), TYPES)
  const scene = new THREE.Group()
  assert.throws(() => hideout(scene, kit, 'constructor', palette), RangeError)
  assert.equal(scene.children.length, 0)
  for (const type of Object.keys(NAMES)) {
    const { root, anchor, hit, open } = hideout(scene, kit, type, palette)
    assert.equal(root.parent, scene)
    kit.bake(root, bake)
    function pose(p) {
      open(p)
      root.updateMatrixWorld(true)
      const state = [anchor.matrixWorld.toArray()]
      root.traverse(o => { if (o.isMesh) state.push(o.matrixWorld.toArray()) })
      return state
    }
    const closed = pose(0)
    const eye = new THREE.Vector3(...hit).addScaledVector(camera, 2)
    const tap = new THREE.Raycaster(eye, camera.clone().negate())
    assert.ok(tap.intersectObject(root).length, type)
    const half = pose(0.5)
    const full = pose(1)
    assert.notDeepEqual(closed, half, type)
    assert.notDeepEqual(half, full, type)
    assert.deepEqual(pose(0.5), half, type)
    assert.deepEqual(pose(-0.15), closed, type)
    assert.deepEqual(pose(1.2), full, type)
  }
})

test('你藏我找同时展开七处，前排家具不会挡住后排的道具', () => {
  const scene = new THREE.Group()
  const spots = TYPES.map((type, i) => {
    const slot = hideout(scene, kit, type, palette)
    slot.root.position.set(...POS[i])
    slot.open(1)
    return slot.anchor.getWorldPosition(new THREE.Vector3())
  })
  kit.bake(scene, bake)
  scene.updateMatrixWorld(true)
  for (const w of [0.56, 0.9, 1.5]) {
    const cam = aim({}, { w, h: 1 }, 0, -1)
    const eye = new THREE.Vector3().setFromSphericalCoords(cam.dist, Math.PI / 2 - cam.pitch, cam.yaw)
    eye.add(new THREE.Vector3(cam.tx, cam.ty, cam.tz))
    spots.forEach((pos, i) => {
      for (const x of [-0.255, 0, 0.255]) {
        for (const z of [-0.225, 0, 0.225]) {
          const point = pos.clone().add(new THREE.Vector3(x, 0.005, z))
          const ray = new THREE.Raycaster(point, eye.clone().sub(point).normalize())
          assert.equal(ray.intersectObject(scene).length, 0, TYPES[i] + ' ' + [w, x, z])
        }
      }
    })
  }
})

test('藏处打开后托住道具，左右视角和正面都能看全最大道具', () => {
  for (const type of Object.keys(NAMES)) {
    const { root, anchor, open } = hideout(new THREE.Group(), kit, type, palette)
    kit.bake(root, bake)
    open(1)
    root.updateMatrixWorld(true)
    const pos = anchor.getWorldPosition(new THREE.Vector3())
    const support = new THREE.Raycaster(pos.clone().add(new THREE.Vector3(0, 0.01, 0)), new THREE.Vector3(0, -1, 0))
    const surface = support.intersectObject(root).find(hit => !hit.object.userData.ink)
    assert.ok(surface && Math.abs(surface.distance - 0.01) < 0.001, type)
    for (const toward of [camera, new THREE.Vector3(-0.35, 0.7, 1).normalize(), new THREE.Vector3(0.35, 0.7, 1).normalize()]) {
      const ray = new THREE.Raycaster(pos.clone(), toward)
      for (const x of [-0.26, 0, 0.26]) {
        for (const y of [0.001, 0.24, 0.48]) {
          for (const z of [-0.26, 0, 0.26]) {
            ray.ray.origin.set(pos.x + x, pos.y + y, pos.z + z)
            assert.equal(ray.intersectObject(root).length, 0, type + ' ' + [x, y, z])
          }
        }
      }
    }
  }
})
