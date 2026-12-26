// 3D 视图：渲染器、灯光、相机、物品贴纸、点选。canvas 由调用方给（网页或微信的离屏 canvas）。
const kit = require('./kit')
const THREE = kit.THREE
const { buildHouse, planHouse, LAYOUT } = require('./house')
// 每张贴纸“内容”占方片的比例 [宽, 高]（tools/normalize_items.py 生成；内容底边贴着方片底边、水平居中）
const BOXES = require('./sticker-box')
// 有 3D 模型的物品画成立体小模型（受光、投影子），没有的照旧画贴纸
const { MODELS, BONUS, buildModel } = require('./models/index')

// 贴墙/在格子里的物品（窗台、书架、格子柜）：贴纸朝向在“正对镜头”和“和墙平行”之间取一半，
// 免得斜插进窗玻璃或柜子侧板里。北墙房间墙面朝 +z（yaw 0），西墙房间朝 +x（yaw π/2）。
const WALL_YAW = {}
LAYOUT.forEach(function (d) { WALL_YAW[d.id] = d.wall === 'west' ? Math.PI / 2 : 0 })
const FLAT_KINDS = { sill: true }
function stickerYaw(camYaw, item) {
  const kind = item && (item.home || item.kind)
  if (kind && FLAT_KINDS[kind] && item.room in WALL_YAW) return (camYaw + WALL_YAW[item.room]) / 2
  return camYaw
}

const FOV = 32 // 视角窄一点，更接近 2.5D 的“斜俯视”，透视变形小
// 贴纸方片的边长（米）。贴纸裁过边、内容撑满方片，所以比以前的 0.44 小一点，平均看上去一样大
const ITEM_H = 0.36
// 平躺的物品离台面抬高一点点，免得和台面打架闪烁
const LIE_LIFT = 0.008

// 每件物品一个固定的小角度（按 uid 算，重画不会变）：大体朝着镜头，但不是一排排整齐地正对着
function jitterOf(uid) {
  let h = 7
  const s = String(uid)
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0
  return (((h >>> 0) % 1000) / 1000 - 0.5) * 0.9
}
// 物品朝向：大体朝镜头、带一点随手放的角度；item.face（细长的东西在窄位置上）就顺着墙摆，只留一点点歪
function itemYaw(item, camYaw, jitter) {
  return item.face != null ? item.face + jitter * 0.25 : camYaw + jitter
}

// 3D 物品的缩放：模型“看上去多大”（span）对到 ITEM_H × 关卡缩放 × 大小档，再整体放大 MODEL_BOOST 倍好找。
// 封顶：最大 MAX_SPAN 米（前几关本来就大，不能大得不像话）；不顶到上一层隔板（item.head）；不比离邻位的距离还宽（item.gap）；
// 不戳进墙里、不伸到台面外（item.fit：这个位置这样摆最多放多大，room3d.prepViews 按位置四周的空算的）。
// 再小也不小于 MIN_SPAN 米（太小看不清；真放不下的位置关卡会尽量不用）。
const MODEL_BOOST = 1.25
const MAX_SPAN = 0.46
const MIN_SPAN = 0.2
function itemScale(item, tmpl) {
  const base = (ITEM_H * (item.scale || 1) * (item.size || 1)) / tmpl.span
  let f = base * MODEL_BOOST
  if (item.gap > 0) f = Math.min(f, item.gap / tmpl.width)
  f = Math.max(base, f)
  // 格子柜有上沿，从斜上方看还要留出约三分之一格，否则高个玩偶的脸会被上一层挡住。
  // 头顶限高也适用于原始大小，不能再被上面的保底放大顶回去。
  if (item.head > 0) {
    const height = item.home === 'cubby' ? item.head * 2 / 3 : item.head - 0.03
    f = Math.min(f, height / tmpl.height)
  }
  if (item.fit > 0) f = Math.min(f, item.fit)
  return Math.max(MIN_SPAN / tmpl.span, Math.min(f, MAX_SPAN / tmpl.span))
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v))
}

function boxOf(item) {
  return (item && BOXES[item.id]) || FULL
}
const FULL = [1, 1]

function createView(opts) {
  const canvas = opts.canvas
  // 微信 canvas 没有 style / addEventListener，补个空壳，three 初始化时会碰到。
  if (!canvas.style) canvas.style = {}
  if (!canvas.addEventListener) canvas.addEventListener = function () {}
  if (!canvas.removeEventListener) canvas.removeEventListener = function () {}
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    context: opts.context,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    // 画面没变时 room3d 不重画、直接拿上一帧（snapshot() 也要读上一帧），所以默认保留绘图缓冲
    preserveDrawingBuffer: opts.preserve !== false,
  })
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // 柔和的色调映射：亮处不发白，糖果色不变脏
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.09
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 140)
  // lazyHouse（游戏里）：先不建房子，第一次画的时候再建（首页是一帧建一步，界面先出来）
  let house = opts.lazyHouse && !opts.only ? { id: '', root: new THREE.Group() } : buildHouse(opts.only, opts.hooks, opts.house)
  // 仅整栋房子的静态场景。带检查钩子的预览、单间、装修和物品保留各自的网格。
  const batchHouse = !opts.only && !opts.hooks
  if (batchHouse) house.root.children.forEach(kit.batchStatic)
  scene.add(house.root)

  const sun = new THREE.DirectionalLight(0xffedde, 3.2)
  const single = !!opts.only
  // 太阳和阴影图固定不动，一张阴影图盖住整栋房子（拖动画面时不重画阴影）。
  // 以前太阳跟着镜头每 0.5 米挪一格、挪一次重画一次阴影图，拖动时影子一跳一跳的，看着像局部在闪。
  const SUN_OFFSET = single ? [-4, 7, 6] : [-6, 14, 8]
  const SUN_TARGET = single ? [0, 0.5, 0] : [0, 0.5, 0.75]
  // 影子在地上朝哪边：太阳的水平反方向。SHADOW_YAW 让 x 轴指向影子方向（贴地小圆片用）；
  // SUN_YAW 让竖直方片正对太阳（投影用的替身，影子才是完整的贴纸轮廓）
  const sunH = Math.hypot(SUN_OFFSET[0], SUN_OFFSET[2])
  const SHADOW_DIR = [-SUN_OFFSET[0] / sunH, -SUN_OFFSET[2] / sunH]
  const SHADOW_YAW = Math.atan2(-SHADOW_DIR[1], SHADOW_DIR[0])
  const SUN_YAW = Math.atan2(SUN_OFFSET[0], SUN_OFFSET[2])
  sun.position.set(SUN_TARGET[0] + SUN_OFFSET[0], SUN_TARGET[1] + SUN_OFFSET[1], SUN_TARGET[2] + SUN_OFFSET[2])
  sun.target.position.set(SUN_TARGET[0], SUN_TARGET[1], SUN_TARGET[2])
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  // 阴影相机的范围：整栋房子（含墙、地基）在太阳方向上的投影，按 x∈[-8.3,8.3]、y∈[-0.3,3]、z∈[-5.1,6.6] 算出来再留一点边
  const sc = sun.shadow.camera
  sc.left = single ? -5 : -10.4
  sc.right = single ? 5 : 10.4
  sc.top = single ? 5 : 9.6
  sc.bottom = single ? -4 : -8.6
  sc.near = single ? 1 : 8
  sc.far = single ? 50 : 26
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 5
  // 投影替身放在第 1 层：主镜头只看第 0 层（看不见替身），阴影相机两层都看
  sun.shadow.camera.layers.enable(1)
  scene.add(sun)
  scene.add(sun.target)
  // 蓝天从上面照进来，背光处留一点暖色反射。只有主光投影，拖动时不重算阴影图。
  const skyLight = new THREE.HemisphereLight(0xe3f6ff, 0xddbac7, 1.62)
  scene.add(skyLight)
  let dusk = 0
  const bounce = new THREE.HemisphereLight(0xb4ceff, 0xffdcad, 0.93)
  bounce.position.set(1, 0.4, -1)
  scene.add(bounce)

  let quality = 'high'
  // 两档都有家具影子：精致 = 阴影图 2048 + 立着的贴纸投出轮廓影子；流畅 = 阴影图 1024，贴纸只垫一块偏向影子方向的淡圆片。
  // 分辨率由调用方（room3d）按画质换算。
  function setQuality(q) {
    quality = q === 'low' ? 'low' : 'high'
    sun.castShadow = true
    const size = quality === 'high' ? 2048 : 1024
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size)
      if (sun.shadow.map) {
        sun.shadow.map.dispose()
        sun.shadow.map = null
      }
    }
    shadowKey = -1
    renderer.shadowMap.needsUpdate = true
  }
  // 场景是静止的：阴影图只在太阳挪格、换画质时重画，平时不用每帧重画一遍
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  // WebGL 上下文丢了又恢复（切后台久了可能发生）：阴影图要重画
  canvas.addEventListener('webglcontextrestored', function () { renderer.shadowMap.needsUpdate = true })
  let shadowKey = -1

  const pickMeshes = []
  function collectPickMeshes() {
    pickMeshes.length = 0
    house.root.traverse(function (o) {
      if (o.isMesh && o.userData.baked && !o.userData.ink) pickMeshes.push(o)
    })
  }
  collectPickMeshes()

  // 换一栋房子（每关不一样）：拆掉旧的、建新的。材质是全局共用的（kit 缓存），只释放合并出来的网格。
  // 返回 true = 换了（调用方要重画）
  function disposeHouse(h) {
    h.root.traverse(function (o) {
      if (o.isMesh && o.userData.baked && o.geometry) o.geometry.dispose()
    })
  }
  // 装修小屋盖在上面时，原来那栋房子留着（从场景里拿掉、但不拆），回首页直接放回去，不用重建
  let stash = null
  // 正在分步建的房子：{ plan, i }。手机上整栋一口气建完要卡一下，一帧建一步（外壳、屋外、每个房间）
  let building = null
  function showHouse(next) {
    scene.remove(house.root)
    house = next
    scene.add(house.root)
    collectPickMeshes()
    renderer.shadowMap.needsUpdate = true
  }
  function dropHouse() {
    scene.remove(house.root)
    disposeHouse(house)
    building = null
  }
  // 往 id 这栋房子走一步。返回 true = 这一步动了画面（要重画）；已经是这栋、建完了就返回 false
  function stepHouse(id) {
    if (opts.only || !id) return false
    if (!building && id === house.id) return false
    if (!building || building.plan.id !== id) {
      if (stash && stash.id === id) {
        // 回到留着的那栋（从装修小屋回来）
        const back = stash
        stash = null
        dropHouse()
        house = { id: '', root: new THREE.Group() }
        showHouse(back)
        return true
      }
      // 换一栋：旧的先拆（省内存），新的一步步建
      if (stash) {
        disposeHouse(stash)
        stash = null
      }
      dropHouse()
      const plan = planHouse(null, opts.hooks, id)
      house = plan
      scene.add(house.root)
      pickMeshes.length = 0
      building = { plan: plan, i: 0 }
    }
    const b = building
    const children = b.plan.root.children
    const first = children.length
    b.plan.steps[b.i++]()
    if (batchHouse) {
      for (let i = first; i < children.length; i++) kit.batchStatic(children[i])
    }
    if (b.i >= b.plan.steps.length) {
      b.plan.steps = []
      building = null
      collectPickMeshes()
      // 阴影图等整栋建完再重画（中间每一步都重画一遍太费）
      renderer.shadowMap.needsUpdate = true
    }
    return true
  }
  // 马上换好（一口气建完）。返回 true = 换了（调用方要重画）
  function setHouse(id) {
    let did = false
    while (stepHouse(id)) did = true
    return did
  }
  // 换成自己搭的一间（装修小屋）：key 变了才重建；build(root, kit) 只管摆积木，这里合并网格、加描边
  function setCustom(key, build) {
    if (opts.only || (key === house.id && (!house.animate || build === house.build))) return false
    const root = new THREE.Group()
    const result = build(root, kit)
    const animate = typeof result === 'function' ? result : null
    kit.bake(root, animate ? { parts: true, item: true } : null)
    if (house.custom || building) dropHouse() // 上一套摆设 / 建到一半的房子：拆掉
    else {
      scene.remove(house.root)
      stash = house
    }
    house = { id: '', root: new THREE.Group() }
    showHouse({ id: key, root, custom: true, build, animate })
    return true
  }

  // 物品贴纸 ----------------------------------------------------------
  const itemRoot = new THREE.Group()
  scene.add(itemRoot)
  const sprites = {}
  const textures = {}
  const stickerMats = {}
  // 贴纸 = 竖直站着、水平转向镜头的平面（不会像 Sprite 那样往后仰进墙里）。
  // 贴纸图片的内容底边就是方片底边，方片只往下沉 1%（盖住边缘那一像素的半透明），内容正好踩在落点上
  const stickerGeo = new THREE.PlaneGeometry(1, 1)
  stickerGeo.translate(0, 0.49, 0)
  // 平躺物品：同样的方片放倒在台面上，图片上方朝远离镜头的方向（看上去是正着的）
  const lieGeo = new THREE.PlaneGeometry(1, 1)
  lieGeo.rotateX(-Math.PI / 2)
  // 流畅档的“落地感”：一块偏向影子方向、淡淡的椭圆
  const blobGeo = new THREE.CircleGeometry(1, 16)
  const blobMat = new THREE.MeshBasicMaterial({ color: 0x3a2a22, transparent: true, opacity: 0.2, depthWrite: false })
  blobMat.polygonOffset = true
  blobMat.polygonOffsetFactor = -2

  // 3D 物品模型：第一次用到时搭积木、合并网格、加描边，缓存成模板；每件物品克隆一份（共用网格和材质）
  const modelCache = {}
  const mbox = new THREE.Box3()
  const msize = new THREE.Vector3()
  function modelTemplate(id) {
    if (modelCache[id] !== undefined) return modelCache[id]
    if (opts.noModels || !(MODELS[id] || BONUS[id])) {
      modelCache[id] = null
      return null
    }
    const g = new THREE.Group()
    buildModel(id, g)
    kit.bake(g, { item: true })
    mergeByColor(g)
    g.traverse(function (o) { if (o.isMesh && !o.userData.ink) o.castShadow = true })
    mbox.setFromObject(g)
    mbox.getSize(msize)
    const dims = [msize.x, msize.y, msize.z].sort(function (a, b) { return b - a })
    // 缩放按“看上去有多大”：一般按最长边；细长的东西（勺子、筷子、尺子）只按最长边会缩得又细又小，
    // 取最长边和第二长边的平均（最多放大 1/0.75 倍）
    const norm = Math.max(dims[0] * 0.75, (dims[0] + dims[1]) / 2)
    modelCache[id] = { group: g, span: norm, height: msize.y, width: Math.max(msize.x, msize.z) }
    return modelCache[id]
  }
  // 一件物品合成一个网格：各块颜色写进顶点色、共用一个材质，每件只画 2 次（本体 + 描边），物品多了也不卡。
  // 发光的（灯泡、烛火）、半透明的单独留着。
  const itemMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 })
  function mergeByColor(g) {
    const geos = []
    g.children.slice().forEach(function (m) {
      if (!m.isMesh || m.userData.ink) return
      const mtl = m.material
      const glow = mtl.emissive && mtl.emissive.r + mtl.emissive.g + mtl.emissive.b > 0
      if (mtl.transparent || glow || !mtl.color) return
      const geo = m.geometry
      const n = geo.attributes.position.count
      const col = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        col[i * 3] = mtl.color.r
        col[i * 3 + 1] = mtl.color.g
        col[i * 3 + 2] = mtl.color.b
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
      geos.push(geo)
      g.remove(m)
    })
    if (!geos.length) return
    const mesh = new THREE.Mesh(THREE.mergeGeometries(geos, false), itemMat)
    geos.forEach(function (geo) { geo.dispose() })
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData.baked = true
    g.add(mesh)
  }

  function modelScale(item, tmpl) {
    return itemScale(item, tmpl)
  }

  function textureFor(id, image) {
    if (!image) return null
    if (!textures[id]) {
      const t = new THREE.Texture(image)
      t.colorSpace = THREE.SRGBColorSpace
      t.generateMipmaps = true
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.needsUpdate = true
      textures[id] = t
    }
    return textures[id]
  }

  function addModel(item, tmpl) {
    const model = tmpl.group.clone()
    model.visible = false
    itemRoot.add(model)
    const ink = model.children.filter(function (o) { return o.userData.ink })[0] || null
    sprites[item.uid] = { model: model, ink: ink, tmpl: tmpl, item: item, jitter: jitterOf(item.uid) }
  }
  function isModel(id) {
    return !opts.noModels && !!(MODELS[id] || BONUS[id])
  }

  function syncItems(views, images) {
    Object.keys(sprites).forEach(function (uid) {
      const rec = sprites[uid]
      if (rec.model) itemRoot.remove(rec.model)
      else {
        itemRoot.remove(rec.sprite)
        itemRoot.remove(rec.blob)
        itemRoot.remove(rec.caster)
      }
      delete sprites[uid]
    })
    shadowKey = -1
    views.forEach(function (item) {
      // item.flat：强制画贴纸（开发对照页用）
      if (!item.flat && isModel(item.id)) {
        addModel(item, modelTemplate(item.id))
        return
      }
      const tex = textureFor(item.id, images && images[item.id])
      // 同一种物品（同一种姿势）共用一个材质（几个同类一起出现时省材质切换）
      const lie = item.pose === 'lie'
      const key = lie ? item.id + '|lie' : item.id
      let material = stickerMats[key]
      if (!material || material.map !== tex) {
        material = new THREE.MeshBasicMaterial({
          map: tex,
          color: tex ? 0xffffff : 0xffe56a,
          transparent: true,
          alphaTest: 0.04,
          depthWrite: false,
          // 贴纸是要找的东西：颜色原样显示，不跟着场景的色调映射变
          toneMapped: false,
        })
        // 投影替身正对太阳；three 默认只拿背面投影，这里两面都算
        material.shadowSide = THREE.DoubleSide
        if (lie) {
          material.polygonOffset = true
          material.polygonOffsetFactor = -2
          material.polygonOffsetUnits = -2
        }
        stickerMats[key] = material
      }
      const sprite = new THREE.Mesh(lie ? lieGeo : stickerGeo, material)
      sprite.rotation.order = 'YXZ'
      sprite.visible = false
      const blob = new THREE.Mesh(blobGeo, blobMat)
      blob.rotation.order = 'YXZ'
      blob.rotation.set(-Math.PI / 2, SHADOW_YAW, 0)
      blob.visible = false
      // 投影替身：同一张贴纸，正对太阳竖着，只在阴影图里出现（第 1 层）
      const caster = new THREE.Mesh(stickerGeo, material)
      caster.layers.set(1)
      caster.castShadow = true
      caster.rotation.y = SUN_YAW
      caster.visible = false
      itemRoot.add(sprite)
      itemRoot.add(blob)
      itemRoot.add(caster)
      sprites[item.uid] = { sprite: sprite, blob: blob, caster: caster, item: item }
    })
  }

  function spriteHeight(item) {
    const appear = item.appear == null ? 1 : item.appear
    return ITEM_H * (item.scale || 1) * (item.size || 1) * (0.9 + 0.1 * appear)
  }

  // 3D 模型物品在画面里的大小（米）：高、宽（宽取水平方向最长的一边）
  function modelDims(item) {
    const tmpl = item.flat ? null : modelTemplate(item.id)
    if (!tmpl) return null
    const appear = item.appear == null ? 1 : item.appear
    const f = modelScale(item, tmpl) * (0.9 + 0.1 * appear)
    return { h: tmpl.height * f, w: tmpl.width * f, span: tmpl.span * f }
  }

  // 物品就老老实实待在位置上（不再上下飘），平躺的贴着台面
  function itemBase(item) {
    return { x: item.ax, y: item.ay + (item.pose === 'lie' ? LIE_LIFT : 0), z: item.az }
  }

  // far：镜头拉得很远（看全屋）——物品的墨线这时不到半个像素宽，干脆不画（省一半物品三角形）
  function updateItems(views, clock, hintUid, yaw, far) {
    const high = quality === 'high'
    let key = 1
    views.forEach(function (item, i) {
      const rec = sprites[item.uid]
      if (!rec) return
      const lift = item.lift || 0
      const appear = item.appear == null ? 1 : item.appear
      // 刚被找到：item.pop 从 0 走到 1 的这一小会儿还画着（弹一下再缩没）
      const pop = item.pop
      const popping = pop != null && pop < 1
      const show = popping || (lift <= 0.001 && appear > 0.02)
      if (rec.model) {
        // 立体物品：坐在台面上，大体朝镜头、带一点随手放的角度；投真影子（显隐变了重画阴影图）
        rec.model.visible = show
        if (show && appear > 0.5) key = (Math.imul(key, 31) + i + 1) | 0
        if (!show) return
        const pulse = hintUid && item.uid === hintUid ? 1 + Math.sin(clock * 7) * 0.08 : 1
        let f = modelScale(item, rec.tmpl) * (0.9 + 0.1 * appear) * pulse
        let y = item.ay
        let turn = 0
        if (popping) {
          // 前 40%：鼓到 1.4 倍；后 60%：越缩越快直到没了；一边往上跳一点、转小半圈
          const grow = 1 + 0.4 * Math.sin(Math.min(1, pop / 0.4) * Math.PI / 2)
          const k = pop < 0.4 ? 0 : (pop - 0.4) / 0.6
          f *= grow * (1 - k * k)
          y += rec.tmpl.height * f * 0.5 * pop
          turn = pop * 2.4
        }
        rec.model.position.set(item.ax, y, item.az)
        rec.model.rotation.set(0, itemYaw(item, yaw || 0, rec.jitter) + turn, 0)
        if (rec.ink) rec.ink.visible = !far
        rec.model.scale.set(f, f, f)
        return
      }
      const lie = item.pose === 'lie'
      const cast = show && !lie && high && appear > 0.5
      rec.sprite.visible = show
      rec.blob.visible = show && !lie && !high
      rec.caster.visible = cast
      if (cast) key = (Math.imul(key, 31) + i + 1) | 0
      if (!show) return
      const h = spriteHeight(item)
      const box = boxOf(item)
      const base = itemBase(item, clock)
      const pulse = hintUid && item.uid === hintUid ? 1 + Math.sin(clock * 7) * 0.08 : 1
      if (lie) {
        // 贴纸内容贴着方片底边：平躺时把方片往远处推，让内容的中心落在位置点上
        const turn = (yaw || 0) + (item.rot || 0)
        const back = (0.5 - box[1] / 2) * h * pulse
        rec.sprite.position.set(base.x - Math.sin(turn) * back, base.y, base.z - Math.cos(turn) * back)
        rec.sprite.scale.set(h * pulse, 1, h * pulse)
        rec.sprite.rotation.set(0, turn, 0)
      } else {
        rec.sprite.position.set(base.x, base.y, base.z)
        rec.sprite.scale.set(h * pulse, h * pulse, 1)
        rec.sprite.rotation.set(0, stickerYaw(yaw || 0, item), 0)
      }
      rec.sprite.material.opacity = appear
      if (lie) return
      if (cast) {
        // 替身不跟着出场动画缩放（阴影图只在替身显隐变化时重画）
        const full = ITEM_H * (item.scale || 1) * (item.size || 1)
        rec.caster.position.set(base.x, base.y, base.z)
        rec.caster.scale.set(full, full, 1)
      }
      const w = h * Math.max(0.35, box[0])
      rec.blob.position.set(item.ax + SHADOW_DIR[0] * h * 0.16, item.ay + 0.012, item.az + SHADOW_DIR[1] * h * 0.16)
      rec.blob.scale.set(w * 0.42, w * 0.22, 1)
    })
    // 贴纸出现/被找到（投影替身显隐变了）时重画一次阴影图
    if (key !== shadowKey) {
      shadowKey = key
      renderer.shadowMap.needsUpdate = true
    }
  }

  // 相机 --------------------------------------------------------------
  let camYaw = 0
  function applyCam(cam) {
    camYaw = cam.yaw || 0
    const cp = Math.cos(cam.pitch)
    camera.position.set(
      cam.tx + cam.dist * Math.sin(cam.yaw) * cp,
      cam.ty + cam.dist * Math.sin(cam.pitch),
      cam.tz + cam.dist * Math.cos(cam.yaw) * cp
    )
    camera.lookAt(cam.tx, cam.ty, cam.tz)
    camera.updateMatrixWorld(true)
  }

  // 抗锯齿兜底：有的机器（安卓微信、部分离屏画布）建出来的画布没有多重采样，antialias 传了也不生效，
  // 边上一格一格的。那就先画进一张 4 倍采样的离屏图，再整张贴到画布上（WebGL2 都支持，不靠画布属性）。
  const gl = renderer.getContext()
  // opts.msaa：调试时强制开/关（网页预览 ?msaa=1）
  const msaa = (opts.msaa != null ? opts.msaa : !(gl.getContextAttributes && gl.getContextAttributes().antialias && gl.getParameter(gl.SAMPLES) > 0)) &&
    gl.getParameter(gl.MAX_SAMPLES) >= 2
  let target = null
  let blit = null
  if (msaa) {
    // 能画半浮点就用半浮点（色调映射放在贴图这一步，亮处不截断）；不能就用 sRGB 8 位（暗处不出色带）
    const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
    target = new THREE.WebGLRenderTarget(2, 2, { samples: Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), type: half ? THREE.HalfFloatType : THREE.UnsignedByteType })
    if (!half) target.texture.colorSpace = THREE.SRGBColorSpace
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: target.texture, blending: THREE.NoBlending, depthTest: false, depthWrite: false }))
    quad.frustumCulled = false
    blit = { scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }
    blit.scene.add(quad)
  }

  const buf = { w: 2, h: 2 } // 画布有多少像素
  function resize(w, h, dpr) {
    const pw = Math.max(2, Math.round(w * dpr))
    const ph = Math.max(2, Math.round(h * dpr))
    renderer.setPixelRatio(1)
    renderer.setSize(pw, ph, false)
    buf.w = pw
    buf.h = ph
    if (target) target.setSize(pw, ph)
    camera.aspect = w / Math.max(1, h)
    camera.updateProjectionMatrix()
  }

  // k（0~1，默认 1）：只画进画布左下角 k 倍大小的那一块（像素少了 k² 倍，慢手机上拖动时用），
  // 调用方（room3d.paint）再把那一块放大贴到屏幕上。画布本身大小不变，不用重新分配。返回画了多大 { w, h }（像素）
  const drew = { w: 2, h: 2 }
  function drawScene(k) {
    const part = k > 0 && k < 1
    const vw = part ? Math.max(2, Math.round(buf.w * k)) : buf.w
    const vh = part ? Math.max(2, Math.round(buf.h * k)) : buf.h
    drew.w = vw
    drew.h = vh
    if (!target) {
      renderer.setViewport(0, 0, vw, vh)
      renderer.setScissor(0, 0, vw, vh)
      renderer.setScissorTest(part)
      renderer.render(scene, camera)
      return drew
    }
    target.viewport.set(0, 0, vw, vh)
    target.scissor.set(0, 0, vw, vh)
    target.scissorTest = part
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    // 贴回画布：只贴刚画的那一块（左下角对左下角）
    renderer.setViewport(0, 0, buf.w, buf.h)
    renderer.setScissor(0, 0, vw, vh)
    renderer.setScissorTest(part)
    renderer.render(blit.scene, blit.camera)
    renderer.setScissorTest(false)
    return drew
  }
  // 看全屋这么远就不画物品墨线了（6 毫米的线这时不到 0.3 个屏幕点）
  const INK_FAR = 26
  function render(cam, views, clock, hintUid, k) {
    applyCam(cam)
    if (house.animate && house.animate(clock || 0)) renderer.shadowMap.needsUpdate = true
    const night = house.root.userData.night || 0
    if (night !== dusk) {
      dusk = night
      sun.intensity = 3.2 - dusk * 2.15
      skyLight.intensity = 1.62 - dusk * 0.86
      bounce.intensity = 0.93 - dusk * 0.38
    }
    if (views) updateItems(views, clock, hintUid, cam.yaw, cam.dist > INK_FAR)
    return drawScene(k)
  }

  // ---- 提前准备物品模型（room3d.prepWork 一帧做几件，过场卡片 / 首页 / 结算页后面做）----
  // warm：把一件物品的模板搭好，再单独画一次（画进一张 8×8 的小图）——网格这时就传到显卡了，
  // 进关第一帧不用一口气传几十种模型（手机上那一下要卡好一会儿）。返回 true = 这次真干活了
  const warmTarget = new THREE.WebGLRenderTarget(8, 8)
  const warmCam = new THREE.PerspectiveCamera(40, 1, 0.05, 10)
  warmCam.position.set(0.7, 0.6, 0.9)
  warmCam.lookAt(0, 0.12, 0)
  warmCam.updateMatrixWorld(true)
  function alone(group, draw) {
    const hv = house.root.visible
    const iv = itemRoot.visible
    const nu = renderer.shadowMap.needsUpdate
    house.root.visible = false
    itemRoot.visible = false
    renderer.shadowMap.needsUpdate = false // 别在只有一件物品的时候重画阴影图
    scene.add(group)
    try {
      draw()
    } finally {
      scene.remove(group)
      house.root.visible = hv
      itemRoot.visible = iv
      renderer.shadowMap.needsUpdate = nu
    }
  }
  function warm(id) {
    if (!isModel(id) || modelCache[id]) return false
    const tmpl = modelTemplate(id)
    alone(tmpl.group, function () {
      renderer.setRenderTarget(warmTarget)
      renderer.render(scene, warmCam)
      renderer.setRenderTarget(null)
    })
    return true
  }
  // prime：物品的材质在“正式画面”那套光照和输出下的着色器，第一次用要编译一下（几十毫秒）。
  // 房子建好、有了第一件物品模板以后，带着它按正式画面的画法画一帧，把这一下也提前做掉。只做一次。返回 true = 画了（画面被动过）
  let primed = false
  function prime() {
    if (primed || building || !house.id) return false
    const id = Object.keys(modelCache).filter(function (k) { return modelCache[k] })[0]
    if (!id) return false
    primed = true
    const g = modelCache[id].group
    g.traverse(function (o) { o.frustumCulled = false })
    const hv = house.root.visible
    scene.add(g)
    try {
      drawScene(1)
    } finally {
      scene.remove(g)
      house.root.visible = hv
      g.traverse(function (o) { o.frustumCulled = true })
    }
    return true
  }

  const v3 = new THREE.Vector3()
  // 世界点 → 画布上的屏幕点（board 是画面在大画布里的矩形）
  function toScreen(x, y, z, board) {
    v3.set(x, y, z).project(camera)
    const behind = v3.z > 1
    return {
      x: board.x + (v3.x * 0.5 + 0.5) * board.w,
      y: board.y + (0.5 - v3.y * 0.5) * board.h,
      behind: behind,
    }
  }

  function itemScreen(item, board, clock) {
    const md = modelDims(item)
    if (md) {
      // 立体物品：中心取模型半高处，大小取高和宽投影里大的那个
      const c = toScreen(item.ax, item.ay + md.h * 0.5, item.az, board)
      const low = toScreen(item.ax, item.ay, item.az, board)
      const top = toScreen(item.ax, item.ay + md.h, item.az, board)
      const side = toScreen(item.ax + Math.cos(camYaw) * md.w * 0.5, item.ay + md.h * 0.5, item.az - Math.sin(camYaw) * md.w * 0.5, board)
      const hpx = Math.abs(low.y - top.y)
      const wpx = Math.abs(side.x - c.x) * 2
      const size = Math.min(board.h, Math.max(6, hpx, wpx))
      return { x: c.x, y: c.y, size: size, w: Math.max(6, wpx), h: Math.max(6, hpx), behind: c.behind || low.behind || top.behind, dist: camera.position.distanceTo(v3.set(item.ax, item.ay + md.h * 0.5, item.az)) }
    }
    const base = itemBase(item, clock)
    const h = spriteHeight(item)
    if (item.pose === 'lie') {
      // 平躺：中心就在台面上；大小取“前后”和“左右”投影里大的那个（左右打八五折，贴纸四角是透明的）
      const fx = Math.sin(camYaw) * h * 0.5
      const fz = Math.cos(camYaw) * h * 0.5
      const c = toScreen(base.x, base.y, base.z, board)
      const n = toScreen(base.x + fx, base.y, base.z + fz, board)
      const f = toScreen(base.x - fx, base.y, base.z - fz, board)
      const l = toScreen(base.x - fz, base.y, base.z + fx, board)
      const r = toScreen(base.x + fz, base.y, base.z - fx, board)
      const span = Math.max(Math.abs(n.y - f.y), Math.abs(l.x - r.x) * 0.85)
      const size = Math.min(board.h, Math.max(6, span))
      const box = boxOf(item)
      return { x: c.x, y: c.y, size: size, w: size * box[0], h: size * box[1], lie: true, behind: c.behind || n.behind || f.behind, dist: camera.position.distanceTo(v3.set(base.x, base.y, base.z)) }
    }
    const box = boxOf(item)
    // 中心取贴纸“内容”的中心（扁的东西内容只占方片下半截）
    const mid = toScreen(base.x, base.y + h * box[1] * 0.5, base.z, board)
    const low = toScreen(base.x, base.y, base.z, board)
    const top = toScreen(base.x, base.y + h, base.z, board)
    // 物品贴着镜头平面时投影会爆成天文数字，截到画面高度以内
    const size = Math.min(board.h, Math.max(6, Math.abs(low.y - top.y)))
    return {
      x: mid.x,
      y: mid.y,
      size: size,
      w: size * box[0],
      h: size * box[1],
      behind: mid.behind || low.behind || top.behind,
      dist: camera.position.distanceTo(v3.set(base.x, base.y + h * box[1] * 0.5, base.z)),
    }
  }

  // 整张方片的中心和大小（飞走动画用 2D 画整张贴纸，要和 3D 里的方片对齐）
  function squareScreen(item, board, clock) {
    if (item.pose === 'lie' || modelDims(item)) return itemScreen(item, board, clock)
    const base = itemBase(item, clock)
    const h = spriteHeight(item)
    const mid = toScreen(base.x, base.y + h * 0.5, base.z, board)
    const low = toScreen(base.x, base.y, base.z, board)
    const top = toScreen(base.x, base.y + h, base.z, board)
    return { x: mid.x, y: mid.y, size: Math.min(board.h, Math.max(6, Math.abs(low.y - top.y))), behind: mid.behind }
  }

  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  // 点在贴纸本身上（不是靠手指宽容圈蹭到的）：立着的按内容框算，平躺的按圆算
  function onSticker(s, sx, sy) {
    if (s.lie) return Math.hypot(sx - s.x, sy - s.y) <= Math.max(s.w, s.h) * 0.5 + 3
    return Math.abs(sx - s.x) <= s.w * 0.5 + 3 && Math.abs(sy - s.y) <= s.h * 0.5 + 3
  }

  // 点屏幕 (sx,sy)：返回最合适的物品视图，被家具挡住的不算。
  // 物品在屏幕上很小（< TINY 像素，比如全屋视角）时必须点在贴纸上才算，免得远远地乱点也能“找到”。
  const TINY = 16
  function pick(sx, sy, board, views, clock, minPx) {
    ndc.set(((sx - board.x) / board.w) * 2 - 1, -(((sy - board.y) / board.h) * 2 - 1))
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(pickMeshes, false)
    const wall = hit.length ? hit[0].distance : Infinity
    let best = null
    for (let i = 0; i < views.length; i++) {
      const item = views[i]
      if (item.found) continue
      const appear = item.appear == null ? 1 : item.appear
      if (appear < 0.65 || (item.lift || 0) > 0.2) continue
      const s = itemScreen(item, board, clock)
      if (s.behind) continue
      const pad = minPx || 28
      // 物品中心在画面外（或贴着镜头）就不参与点选，免得抢走画面里的点击
      if (s.x < board.x - pad || s.x > board.x + board.w + pad || s.y < board.y - pad || s.y > board.y + board.h + pad) continue
      const tiny = s.size < TINY
      const r = tiny ? Math.max(s.w, s.h) * 0.5 + 3 : Math.max(pad, s.size * 0.55)
      const d = Math.hypot(sx - s.x, sy - s.y)
      if (d > r) continue
      const tight = onSticker(s, sx, sy)
      if (tiny && !tight) continue
      // 平躺的东西点在它靠近镜头的那半边时，射线会先碰到它底下的台面，所以多给半个身位的余量
      const slack = item.pose === 'lie' && !modelDims(item) ? 0.2 + spriteHeight(item) * 0.5 : 0.2
      if (wall < s.dist - slack) continue
      const score = d / r + s.dist * 0.01
      // tight：点在贴纸本身范围里（不是靠手指宽容圈蹭到的）
      if (!best || score < best.score) best = { item: item, score: score, d: d, r: r, screen: s, tight: tight }
    }
    return best
  }

  function dispose() {
    renderer.dispose()
  }

  return {
    renderer: renderer,
    msaa: !!target,
    scene: scene,
    camera: camera,
    get house() { return house },
    get building() { return !!building },
    // 这栋房子还差几步建完（没在建返回 0）
    get buildLeft() { return building ? building.plan.steps.length - building.i : 0 },
    warm: warm,
    prime: prime,
    stepHouse: stepHouse,
    setCustom: setCustom,
    setHouse: setHouse,
    resize: resize,
    render: render,
    applyCam: applyCam,
    syncItems: syncItems,
    toScreen: toScreen,
    itemScreen: itemScreen,
    squareScreen: squareScreen,
    spriteHeight: spriteHeight,
    pick: pick,
    dispose: dispose,
    invalidate: function () { renderer.shadowMap.needsUpdate = true },
    setQuality: setQuality,
    getQuality: function () { return quality },
    fov: FOV,
  }
}

// 摆正后正好看清 w×h（世界米）所需的相机距离。
function fitDist(aspect, w, h) {
  const t = Math.tan((FOV * Math.PI) / 360)
  const byH = (h * 0.5) / t
  const byW = (w * 0.5) / (t * aspect)
  return Math.max(byH, byW)
}

module.exports = { createView, fitDist, FOV, ITEM_H, LIE_LIFT, clamp, stickerYaw, boxOf, itemScale, itemYaw, jitterOf }
