// 关卡里的小特效：星星/圆点/彩纸粒子、光圈、飘字、点错的红叉。
// 全部放在固定大小的对象池里循环用（满了就覆盖最老的），不每帧 new 对象。
// 带墨色描边的东西（星星、红叉、飘字）收尾时不靠整体变透明：半透明的深描边和亮填充叠在一起会发灰发脏，
// 星星/红叉改成缩小消失，飘字的描边比填充先淡掉。
const theme = require('./theme')
const draw = require('./draw')

const COLORS = [theme.butter, theme.amber, theme.sky, theme.white, theme.coral, '#7FDDA4']
const CONFETTI = ['#FF5D73', '#FFE56A', '#7ED4FF', '#7FDDA4', '#FF8A34', '#C9A2FF', '#FFFFFF']

function makePool(n, make) {
  const list = []
  for (let i = 0; i < n; i++) {
    const o = make()
    o.on = false
    list.push(o)
  }
  return { list: list, cursor: 0 }
}

// 拿一个空位；都在用就覆盖最老的那个（游戏里看不出来）
function take(pool) {
  const list = pool.list
  for (let k = 0; k < list.length; k++) {
    const i = (pool.cursor + k) % list.length
    if (!list[i].on) {
      pool.cursor = (i + 1) % list.length
      list[i].on = true
      return list[i]
    }
  }
  const o = list[pool.cursor]
  pool.cursor = (pool.cursor + 1) % list.length
  o.on = true
  return o
}

function bit() {
  return { x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 0, max: 1, size: 4, color: '', kind: 'dot', rot: 0, vr: 0, shape: 0 }
}

// 彩纸形状：0 方片、1 圆片、2 细长纸条、3 三角
const SHAPES = 4
function paperShape(ctx, b) {
  const s = b.size
  if (b.shape === 1) {
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.38, 0, Math.PI * 2)
    ctx.fill()
  } else if (b.shape === 2) {
    ctx.fillRect(-s * 0.16, -s * 0.8, s * 0.32, s * 1.6)
  } else if (b.shape === 3) {
    ctx.beginPath()
    ctx.moveTo(0, -s * 0.5)
    ctx.lineTo(s * 0.48, s * 0.38)
    ctx.lineTo(-s * 0.48, s * 0.38)
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.fillRect(-s / 2, -s * 0.3, s, s * 0.6)
  }
}

function createFx() {
  const bits = makePool(360, bit)
  const rings = makePool(16, function () { return { x: 0, y: 0, life: 0, max: 0.5, r0: 8, r1: 40, color: '', width: 4 } })
  const texts = makePool(16, function () { return { text: '', x: 0, y: 0, life: 0, max: 1, size: 18, color: '', rise: 36, x0: 0, x1: 0 } })
  const marks = makePool(8, function () { return { x: 0, y: 0, life: 0, max: 0.6 } })
  const timed = [rings.list, texts.list, marks.list]
  const everything = [bits.list, rings.list, texts.list, marks.list]
  const byName = { bits: bits.list, rings: rings.list, texts: texts.list, marks: marks.list }

  function spawn(x, y, vx, vy, opts) {
    const b = take(bits)
    b.x = x
    b.y = y
    b.vx = vx
    b.vy = vy
    b.g = opts.g == null ? 260 : opts.g
    b.drag = opts.drag || 0
    b.life = 0
    b.max = opts.max || 0.8
    b.size = opts.size || 5
    b.color = opts.color || theme.butter
    b.kind = opts.kind || 'dot'
    b.rot = opts.rot || 0
    b.vr = opts.vr || 0
    b.shape = opts.shape || 0
    return b
  }

  return {
    // 找到东西时炸开的一圈星星和圆点
    burst: function (x, y, n, power) {
      const count = n || 16
      const p = power || 1
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.3
        const sp = (90 + Math.random() * 110) * p
        const star = i % 2 === 0
        spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 70 * p, {
          g: 320, drag: 1.6, max: 0.6 + Math.random() * 0.35,
          size: star ? 6 + Math.random() * 4 : 3 + Math.random() * 2.5,
          color: COLORS[i % COLORS.length], kind: star ? 'star' : 'dot',
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
        })
      }
    },
    // 收纳盒上冒的小星星（往上飘）
    sparkle: function (x, y, n) {
      for (let i = 0; i < (n || 6); i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2
        const sp = 60 + Math.random() * 80
        spawn(x + (Math.random() - 0.5) * 16, y, Math.cos(a) * sp, Math.sin(a) * sp, {
          g: 120, drag: 2, max: 0.55 + Math.random() * 0.3, size: 4 + Math.random() * 3,
          color: i % 2 ? theme.butter : theme.white, kind: 'star', rot: Math.random() * 6, vr: 6,
        })
      }
    },
    // 满屏彩纸：一下子撒满整屏（先往上蹦一下再飘落）；大小 8–14、方片/圆片/纸条/三角混着
    confetti: function (w, h, n) {
      for (let i = 0; i < (n || 90); i++) {
        const x = Math.random() * w
        const y = -h * 0.15 + Math.random() * h * 0.75
        spawn(x, y, (Math.random() - 0.5) * 160, -220 + Math.random() * 200, {
          g: 260, drag: 1.1, max: 1.8 + Math.random() * 0.9, size: 8 + Math.random() * 6,
          color: CONFETTI[i % CONFETTI.length], kind: 'paper', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
          shape: Math.floor(Math.random() * SHAPES),
        })
      }
    },
    // 从一个点往上喷的彩纸（过关时从收纳盒里冒出来）；power 调喷多高、飘多久（默认 1）
    fountain: function (x, y, n, power) {
      const p = power || 1
      for (let i = 0; i < (n || 20); i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2
        const sp = (200 + Math.random() * 200) * p
        spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
          g: 420, drag: 0.9, max: (1.3 + Math.random() * 0.7) * Math.max(1, p), size: 7 + Math.random() * 6,
          color: CONFETTI[i % CONFETTI.length], kind: 'paper', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16,
          shape: Math.floor(Math.random() * SHAPES),
        })
      }
    },
    // 心碎时掉下来的碎片
    shards: function (x, y, color) {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * 0.15 + Math.random() * Math.PI * 0.7
        spawn(x, y, Math.cos(a) * 60 * (i % 2 ? 1 : -1), -40 - Math.random() * 50, {
          g: 380, max: 0.7, size: 3 + Math.random() * 2, color: color || theme.coral, kind: 'paper', rot: Math.random() * 6, vr: 9,
        })
      }
    },
    ring: function (x, y, color, r1, width) {
      const r = take(rings)
      r.x = x
      r.y = y
      r.life = 0
      r.max = 0.5
      r.r0 = 8
      r.r1 = r1 || 46
      r.color = color || theme.amber
      r.width = width || 5
    },
    // opts.x0 / x1：飘字整行（连描边）要留在这两条竖线之间（比如房子窗口里），不给就只夹在屏幕里
    text: function (str, x, y, opts) {
      const o = opts || {}
      const t = take(texts)
      t.text = str
      t.x = x
      t.y = y
      t.life = 0
      t.max = o.max || 0.95
      t.size = o.size || 18
      t.color = o.color || theme.ink
      t.rise = o.rise == null ? 36 : o.rise
      t.x0 = o.x0 || 0
      t.x1 = o.x1 || 0
    },
    cross: function (x, y) {
      const m = take(marks)
      m.x = x
      m.y = y
      m.life = 0
      m.max = 0.65
    },
    update: function (dt) {
      const list = bits.list
      for (let i = 0; i < list.length; i++) {
        const b = list[i]
        if (!b.on) continue
        b.life += dt
        if (b.life >= b.max) { b.on = false; continue }
        if (b.drag) {
          const k = Math.exp(-b.drag * dt)
          b.vx *= k
          b.vy *= k
        }
        b.vy += b.g * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.rot += b.vr * dt
      }
      for (let g = 0; g < timed.length; g++) {
        const arr = timed[g]
        for (let i = 0; i < arr.length; i++) {
          if (!arr[i].on) continue
          arr[i].life += dt
          if (arr[i].life >= arr[i].max) arr[i].on = false
        }
      }
    },
    // 画在 3D 画面和界面上面（飘字、粒子）；w 用来把飘字夹在屏幕里
    draw: function (ctx, w) {
      const rl = rings.list
      for (let i = 0; i < rl.length; i++) {
        const r = rl[i]
        if (!r.on) continue
        const u = r.life / r.max
        ctx.globalAlpha = 1 - u
        ctx.beginPath()
        ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - u, 3)), 0, Math.PI * 2)
        ctx.strokeStyle = r.color
        ctx.lineWidth = r.width * (1 - u * 0.6)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      const bl = bits.list
      for (let i = 0; i < bl.length; i++) {
        const b = bl[i]
        if (!b.on) continue
        const u = b.life / b.max
        const tail = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3
        if (b.kind === 'star') {
          // 带描边：缩小消失，不变透明
          ctx.globalAlpha = 1
          if (tail > 0.04) draw.star(ctx, b.x, b.y, b.size * tail, b.color)
          continue
        }
        ctx.globalAlpha = tail
        if (b.kind === 'paper') {
          ctx.save()
          ctx.translate(b.x, b.y)
          ctx.rotate(b.rot)
          ctx.scale(1, Math.cos(b.rot * 1.7))
          ctx.fillStyle = b.color
          paperShape(ctx, b)
          ctx.restore()
        } else {
          ctx.fillStyle = b.color
          ctx.beginPath()
          ctx.arc(b.x, b.y, b.size * 0.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      const ml = marks.list
      for (let i = 0; i < ml.length; i++) {
        const m = ml[i]
        if (!m.on) continue
        const u = m.life / m.max
        const pop = u < 0.2 ? 0.5 + (u / 0.2) * 0.7 : 1.2 - Math.min(0.2, (u - 0.2) * 0.8)
        // 后 40% 缩小消失（红叉有墨边，变透明会成暗红）
        const shrink = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4
        if (shrink > 0.05) draw.drawCross(ctx, m.x, m.y, 15 * pop * shrink)
      }
      ctx.globalAlpha = 1
      const tl = texts.list
      for (let i = 0; i < tl.length; i++) {
        const t = tl[i]
        if (!t.on) continue
        const u = t.life / t.max
        const fade = u < 0.6 ? 0 : (u - 0.6) / 0.4
        const a = 1 - fade
        const pop = (u < 0.15 ? 0.6 + (u / 0.15) * 0.55 : 1.15 - Math.min(0.15, (u - 0.15))) * (1 - 0.2 * fade)
        ctx.font = theme.sans(Math.round(t.size * pop), 700)
        const half = ctx.measureText(t.text).width / 2 + 8
        const lo = Math.max(0, t.x0) + half
        const hi = (t.x1 > 0 ? Math.min(t.x1, w || 9999) : (w || 9999)) - half
        const x = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, t.x))
        const y = t.y - t.rise * (1 - Math.pow(1 - u, 2))
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineJoin = 'round'
        ctx.lineWidth = Math.max(4, t.size * 0.32)
        // 描边先淡（a³），填充后淡（a）：快消失时几乎只剩亮色字，不会糊成橄榄色/灰色
        ctx.globalAlpha = a * a * a
        ctx.strokeStyle = theme.ink
        ctx.strokeText(t.text, x, y)
        ctx.globalAlpha = a
        ctx.fillStyle = t.color
        ctx.fillText(t.text, x, y)
      }
      ctx.globalAlpha = 1
    },
    // 现在有多少个在用（自检/调试用）
    alive: function () {
      let n = 0
      everything.forEach(function (arr) {
        for (let i = 0; i < arr.length; i++) if (arr[i].on) n++
      })
      return n
    },
    // 不给 kinds 全清；给了只清这几种：'bits'（粒子）、'rings'（光圈）、'texts'（飘字）、'marks'（红叉）
    clear: function (kinds) {
      const lists = kinds ? kinds.map(function (k) { return byName[k] }).filter(Boolean) : everything
      lists.forEach(function (arr) {
        for (let i = 0; i < arr.length; i++) arr[i].on = false
      })
    },
  }
}

module.exports = { createFx, makePool, take }

// 自检：node js/fx.js —— 对象池不长个、关卡排版在各尺寸下房子窗口够大、收纳盒不挤出屏幕、声音默认开。
if (typeof require !== 'undefined' && require.main === module) {
  // 不用 require('assert')：打包器会去找它（微信/网页包里都没有）
  function assert(ok, msg) { if (!ok) throw new Error('自检失败：' + msg) }
  assert.ok = assert
  assert.strictEqual = function (a, b, msg) { assert(a === b, msg + '（' + a + ' ≠ ' + b + '）') }
  const pool = makePool(3, function () { return {} })
  const a = take(pool)
  take(pool)
  take(pool)
  const d = take(pool)
  assert.strictEqual(pool.list.length, 3, '池子满了不该长个')
  assert.strictEqual(d, a, '满了覆盖最老的')
  const fx = createFx()
  for (let i = 0; i < 50; i++) fx.confetti(390, 844, 90)
  for (let i = 0; i < 10; i++) fx.fountain(100, 100, 20, 0.7)
  assert.ok(fx.alive() <= 360, '粒子不超过池子大小')
  for (let i = 0; i < 200; i++) fx.update(0.05)
  assert.strictEqual(fx.alive(), 0, '粒子到时间都回收')
  // 过关时只清飘字/光圈/红叉，彩纸留着
  fx.confetti(390, 844, 10)
  fx.text('+1', 10, 10)
  fx.ring(10, 10)
  fx.cross(10, 10)
  fx.clear(['texts', 'rings', 'marks'])
  assert.strictEqual(fx.alive(), 10, '只清掉指定的几种')
  fx.clear()
  assert.strictEqual(fx.alive(), 0, '不给种类就全清')
  // 飘字夹在 x0..x1 里：贴着左边框的字整行挪进来
  const seen = []
  const fake = {
    font: '', textAlign: '', textBaseline: '', lineJoin: '', lineWidth: 0, globalAlpha: 1, strokeStyle: '', fillStyle: '',
    measureText: function (s) { return { width: s.length * 16 } },
    strokeText: function () {}, fillText: function (s, x) { seen.push(x) },
  }
  fx.text('点上面清单里的东西哦', 20, 300, { x0: 8, x1: 382 })
  fx.draw(fake, 390)
  assert.ok(seen[0] - 64 - 8 >= 8 - 0.01, '飘字左边不出房子窗口 ' + seen[0])
  fx.clear()

  const { layoutPlay } = require('./scenes/play')
  const sizes = [
    [360, 640, { top: 62, bottom: 0 }, 0.55], [360, 640, { top: 90, bottom: 20 }, 0.55],
    [375, 667, { top: 62, bottom: 0 }, 0.55], [390, 844, { top: 92, bottom: 34 }, 0.65],
    [430, 932, { top: 92, bottom: 34 }, 0.65], [390, 844, { top: 20, bottom: 18 }, 0.65],
  ]
  sizes.forEach(function (sz) {
    // 接力后期每人最多 15 个盒子
    for (let n = 1; n <= 16; n++) {
      const L = layoutPlay(sz[0], sz[1], Object.assign({ left: 0, right: 0 }, sz[2]), n)
      const tag = sz[0] + 'x' + sz[1] + ' top' + sz[2].top + ' n' + n
      assert.ok(L.board.h / sz[1] >= sz[3], tag + ' 房子窗口 ' + (L.board.h / sz[1]).toFixed(2))
      L.cells.forEach(function (c) {
        assert.ok(c.x >= 8 && c.x + c.s <= sz[0] - 8, tag + ' 收纳盒出了屏幕')
        assert.ok(c.y + c.h <= L.board.y, tag + ' 收纳盒压到房子窗口')
      })
      assert.ok(L.shelf.y >= L.bar.y + L.bar.h, tag + ' 收纳盒压到顶栏')
      assert.ok(L.cells[0].s >= 34, tag + ' 收纳盒太小 ' + L.cells[0].s)
      assert.ok(L.bar.h >= 48 && L.bar.h <= 56, tag + ' 顶栏高度')
    }
  })
  const { createAudio } = require('./audio')
  const empty = { get: function () { return '' }, set: function () {} }
  const s = createAudio('', empty).getSettings()
  assert.ok(s.music && s.sfx, '没存档时音乐音效默认开')
  const off = { get: function () { return '0' }, set: function () {} }
  const s2 = createAudio('', off).getSettings()
  assert.ok(!s2.music && !s2.sfx, '玩家关掉后记住')
  console.log('fx/layout/audio 自检通过')
}
