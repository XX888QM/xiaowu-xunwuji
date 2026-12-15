const test = require('node:test')
const assert = require('node:assert/strict')
const { paintAmbience } = require('./ambience')
const { ORDER } = require('../world/houses/index')

// 记录每一笔的锚点和透明度。无需 WebGL，也能发现循环时在景窗中间跳位的笔画。
function frame(house, rect, time, turn, low) {
  const stack = []
  const marks = []
  let x = 0, y = 0, a = 1, b = 0, c = 0, d = 1
  let point, clip
  function at(u, v) { return [x + a * u + c * v, y + b * u + d * v] }
  function mark() { marks.push([...point, ctx.globalAlpha]) }
  const ctx = {
    globalAlpha: 0.75, lineCap: 'butt',
    save() { stack.push([x, y, a, b, c, d, this.globalAlpha, this.lineCap]) },
    restore() { [x, y, a, b, c, d, this.globalAlpha, this.lineCap] = stack.pop() },
    translate(u, v) { [x, y] = at(u, v) },
    scale(u, v) { a *= u; b *= u; c *= v; d *= v },
    rotate(theta) {
      const co = Math.cos(theta), si = Math.sin(theta)
      ;[a, b, c, d] = [a * co + c * si, b * co + d * si, c * co - a * si, d * co - b * si]
    },
    beginPath() {}, closePath() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    rect(u, v, w, h) { point = [...at(u, v), w, h] },
    clip() { clip = point },
    arc(u, v) { point = at(u, v) },
    moveTo(u, v) { point = at(u, v) },
    fillRect(u, v) { point = at(u, v); mark() },
    fill: mark, stroke: mark,
    createRadialGradient() { return { addColorStop() {} } },
  }
  paintAmbience(ctx, rect, house, time, turn, low)
  assert.equal(stack.length, 0)
  assert.equal(ctx.globalAlpha, 0.75)
  assert.equal(ctx.lineCap, 'butt')
  assert.deepEqual(clip, [rect.x, rect.y, rect.w, rect.h - 70])
  return marks
}

const phone = { x: 0, y: 126, w: 320, h: 145 }
const tablet = { x: 8, y: 180, w: 768, h: 560 }

test('六种景窗按时间直接取帧，低画质有更少的笔画', function () {
  const scenes = new Set()
  for (const id of ORDER) {
    const first = frame(id, phone, 0, 0, false)
    scenes.add(JSON.stringify(first))
    assert.notDeepEqual(frame(id, phone, 2.5, 0, false), first)
    assert.notDeepEqual(frame(id, phone, 0, 0.47, false), first)
    assert.deepEqual(frame(id, phone, 0, 0, false), first)
    const low = frame(id, phone, 0, 0, true)
    assert.ok(low.length > 0 && low.length <= first.length * 0.7, id)
  }
  assert.equal(scenes.size, ORDER.length)
  paintAmbience({}, { w: 320, h: 90 }, 'city', 0, 0, false)
})

test('小屏与平板转动时，中央留空，轨迹循环只在边缘或淡出后换位', function () {
  for (const rect of [phone, tablet]) {
    for (const id of ORDER) {
      let prev
      for (let i = 0; i <= 240; i++) {
        const t = i / 12
        const marks = frame(id, rect, t, 0.47 * Math.cos(t), false)
        for (let j = 0; j < marks.length; j++) {
          const [x, y, alpha] = marks[j]
          assert.ok(Number.isFinite(x + y) && alpha >= 0 && alpha <= 0.75, id)
          assert.ok(y <= rect.y + Math.max(48, rect.h * 0.28) || Math.abs(x - rect.x - rect.w / 2) >= rect.w * 0.3, id)
          if (!prev || alpha < 0.14 || prev[j][2] < 0.14) continue
          if (x < rect.x || x > rect.x + rect.w) continue
          assert.ok(Math.hypot(x - prev[j][0], y - prev[j][1]) < 13, id + ' ' + t)
        }
        prev = marks
      }
    }
  }
})
