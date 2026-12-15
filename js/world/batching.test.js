const test = require('node:test')
const assert = require('node:assert/strict')
const kit = require('./kit')
const { THREE } = kit
const { buildHouse, LAYOUT } = require('./house')
const { ORDER } = require('./houses/index')

function meshes(root) {
  const list = []
  root.traverse(function (m) { if (m.isMesh) list.push(m) })
  return list
}

function totals(list) {
  let count = 0
  let bytes = 0
  list.forEach(function (m) {
    const a = m.geometry.attributes
    count += a.position.count
    Object.keys(a).forEach(function (key) { bytes += a[key].array.byteLength })
  })
  return { count, bytes }
}

// 与 view.pick 一样，遮挡只看实体网格上的射线距离。逐间比较所有交点，包含墙和摆件。
function intersections(list) {
  const solids = list.filter(m => m.userData.baked && !m.userData.ink)
  return LAYOUT.map(function (slot) {
    const from = new THREE.Vector3(...slot.pos).add(new THREE.Vector3(4, 5, 4))
    const ray = new THREE.Raycaster(from, new THREE.Vector3(-4, -4, -4).normalize())
    return ray.intersectObjects(solids, false).map(hit => hit.distance)
  })
}

test('六栋房子的静态网格减少，顶点总数、描边和点选距离保持不变', function () {
  assert.ok(new Set(ORDER).size >= 6)
  for (const id of ORDER) {
    const house = buildHouse(null, null, id)
    assert.equal(house.id, id)
    const { root } = house
    root.updateMatrixWorld(true)
    const original = meshes(root)
    const before = totals(original)
    const ink = original.filter(m => m.userData.ink)
    const hits = intersections(original)
    root.children.forEach(kit.batchStatic)
    root.updateMatrixWorld(true)
    const merged = meshes(root)
    const after = totals(merged)
    assert.equal(after.count, before.count, id)
    assert.equal(after.bytes, before.bytes, id)
    assert.ok(merged.length < original.length / 3, id)
    assert.deepEqual(merged.filter(m => m.userData.ink).map(m => m.uuid), ink.map(m => m.uuid))
    assert.ok(hits.some(values => values.length > 0))
    assert.deepEqual(intersections(merged), hits, id)
  }
})

test('合并保留逐顶点位置、法线、线性颜色和阴影，跳过特殊材质和未烘焙对象', function (t) {
  const group = new THREE.Group()
  const add = (x, color, options) => kit.box(group, [1, 1, 1], [x, 0, 0], color, options)
  add(0, '#223355')
  add(1, '#8DA6F1')
  add(2, '#DCA541', { cast: false })
  add(3, '#804FC2', { recv: false })
  add(4, '#FCC452', { double: true })
  add(5, '#EC98D9', { emissive: '#BB4C18' })
  add(6, '#EFA777', { opacity: 0.5 })
  add(7, '#CCDDAA', { noBake: true })
  add(8, new THREE.MeshStandardMaterial({ roughness: 0.4 }))
  const textured = kit.mat('#8DA6F2')
  add(9, textured)
  const custom = kit.mat('#8DA6F3')
  add(10, custom)
  kit.sphere(group, 1, [12, 0, 0], '#8DA6F4', { seg: 80 })
  kit.bake(group)
  const original = meshes(group)
  assert.ok(original.some(m => !m.userData.ink && m.geometry.attributes.position.count > 16384))
  const pair = original.filter(m => m.material === kit.mat('#223355') || m.material === kit.mat('#8DA6F1'))
  assert.equal(pair.length, 2)
  const preserved = original.filter(m => !pair.includes(m))
  let disposed = 0
  pair.forEach(m => m.geometry.addEventListener('dispose', () => disposed++))
  textured.map = new THREE.Texture()
  custom.wireframe = true
  t.after(function () {
    textured.map.dispose()
    textured.map = null
    custom.wireframe = false
  })
  kit.batchStatic(group)
  const after = meshes(group)
  assert.equal(disposed, 2)
  assert.ok(preserved.every(m => after.includes(m)))
  assert.equal(after.length, original.length - 1)
  const batch = after.find(m => m.material.vertexColors)
  assert.ok(batch.userData.baked && batch.castShadow && batch.receiveShadow)
  assert.equal(batch.material.roughness, pair[0].material.roughness)
  assert.equal(batch.material.color.getHex(), 0xffffff)
  const attrs = batch.geometry.attributes
  assert.ok(attrs.uv === undefined)
  assert.ok(attrs.color.normalized && attrs.color.array instanceof Uint16Array)
  assert.equal(attrs.color.itemSize, 4)
  assert.equal(attrs.color.array.byteLength, attrs.position.count * 8)
  let offset = 0
  for (const part of pair) {
    const a = part.geometry.attributes
    const end = offset + a.position.count
    for (const key of ['position', 'normal']) {
      assert.deepEqual(attrs[key].array.subarray(3 * offset, 3 * end), a[key].array)
    }
    const c = part.material.color
    for (let i = offset; i < end; i++) {
      assert.ok(Math.abs(attrs.color.getX(i) - c.r) <= 0.5 / 65535)
      assert.ok(Math.abs(attrs.color.getY(i) - c.g) <= 0.5 / 65535)
      assert.ok(Math.abs(attrs.color.getZ(i) - c.b) <= 0.5 / 65535)
      assert.equal(attrs.color.getW(i), 1)
      assert.equal(attrs.color.array[i * 4 + 3], 65535)
    }
    offset = end
  }
  assert.equal(offset, attrs.color.count)
  kit.batchStatic(group)
  assert.deepEqual(meshes(group).map(m => m.uuid), after.map(m => m.uuid))
})

// 只替代 WebGL 上下文，房屋构建、分步预热和装修切换都走实际视图入口。
function headlessView() {
  class Renderer {
    constructor() { this.shadowMap = {} }
    setClearColor() {}
    getContext() { return {} }
    dispose() {}
  }
  const file = require.resolve('./view')
  const original = require.cache[file]
  delete require.cache[file]
  kit.THREE = Object.assign({}, THREE, { WebGLRenderer: Renderer })
  try {
    return require('./view').createView
  } finally {
    kit.THREE = THREE
    if (original) require.cache[file] = original
    else delete require.cache[file]
  }
}

test('即时建房和分步预热均按组处理，装修不合并，退出装修还原原房子', function () {
  const createView = headlessView()
  const view = createView({ canvas: {}, msaa: false, house: 'classic' })
  const hasBatch = g => meshes(g).some(m => m.material.vertexColors)
  assert.ok(view.house.root.children.every(hasBatch))
  view.setHouse('forest')
  const saved = view.house
  assert.ok(saved.root.children.every(hasBatch))
  view.setCustom('my-room', function (group, parts) {
    parts.box(group, [1, 1, 1], [0, 0, 0], '#425B5A')
    parts.box(group, [1, 1, 1], [2, 0, 0], '#57AFDC')
  })
  assert.equal(hasBatch(view.house.root), false)
  view.setHouse('forest')
  assert.ok(view.house === saved)
  view.dispose()
})
