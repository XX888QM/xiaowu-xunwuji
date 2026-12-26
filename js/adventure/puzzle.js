const { NAMES } = require('./hideouts')
const { ITEMS, CLUES, EMPTY, TYPES } = require('./episodes')

function puzzle(spec, owned, play, complete) {
  const s = {
    open: TYPES.map(() => 0), tried: TYPES.map(() => false),
    mask: 0, paw: owned, phase: 0, night: 0, dark: false, finish: -1, flight: null, active: -1,
    look: null, focus: 0, idle: 0, flash: 0, note: '', life: 0, count: 0, moves: 0, melody: 0,
  }

  function tell(text, life = 2.6) {
    s.note = text
    s.life = life
    s.idle = 0
  }

  function blocked(i) {
    if (i < 0) return ''
    if (spec.lock === i && !(s.mask & 1)) return '先找到' + ITEMS[spec.items[0]] + '，就能打开这里'
    if (spec.moon === i && !s.dark) return '月光下才看得见，点右上角切到夜晚'
    return ''
  }

  function next() {
    for (let i = 0; i < 3; i++) {
      if (!(s.mask & (1 << i)) && !blocked(i)) return i
    }
    return spec.items.findIndex((_, i) => !(s.mask & (1 << i)))
  }

  function hint(i, show) {
    if (s.finish >= 0 || s.flight) return
    s.look = null
    if (i === -1) {
      if (s.paw || spec.paw == null) return tell('这枚爪印已经收好了')
    } else if (s.mask & (1 << i)) return tell(ITEMS[spec.items[i]] + '已经找到了')
    s.focus = i
    const spot = i === -1 ? spec.paw : spec.spots[i]
    const reason = blocked(i)
    if (reason) return tell(reason)
    s.look = show ? spot : null
    const name = i < 0 ? '爪印' : ITEMS[spec.items[i]]
    tell(show ? name + '就在' + NAMES[TYPES[spot]] + '这里' : CLUES[spot], 3.8)
    play('tap')
  }

  function light() {
    if (s.finish >= 0 || s.flight) return
    s.look = null
    s.dark = !s.dark
    play(s.dark ? 'close' : 'open')
    tell(s.dark ? '月亮出来了，听，小屋安静了' : '阳光又照进小屋啦', 1.4)
    if (spec.moon != null && spec.spots[spec.moon] === s.active && !s.dark) s.active = -1
  }

  function open(slot, amount) {
    if (s.finish >= 0 || s.flight || !TYPES[slot]) return
    s.look = null
    const i = spec.spots.indexOf(slot)
    const reason = blocked(i)
    if (reason) return tell(reason)
    const part = i >= 0 && !(s.mask & (1 << i))
    const paw = slot === spec.paw && !s.paw
    if (amount != null) {
      s.open[slot] = Math.min(1, Math.max(0, amount))
      return
    }
    if (s.active === slot && s.open[slot] >= 0.94 && s.tried[slot]) {
      if (part || paw) {
        s.flight = { slot, part: i, progress: 0 }
        s.life = 0
        play('ok')
      } else {
        play('close')
        s.active = -1
      }
      return
    }
    if (!s.tried[slot]) s.moves++
    s.tried[slot] = true
    s.active = slot
    play('open')
    if (part) s.focus = i
    if (part || paw) tell('找到' + (part ? ITEMS[spec.items[i]] : '金爪印') + '了，再点一下收好', 5)
    else tell(i >= 0 || slot === spec.paw ? '这里已经找过啦' : EMPTY[slot], 1.65)
  }

  function finish() {
    if (s.mask !== 7 || s.finish >= 0 || s.flight) return
    s.finish = 0
    s.phase = 1
    s.active = -1
    s.look = null
    s.life = 0
    s.dark = !!spec.id
    play('win')
    complete(s.paw)
  }

  function advance(value) {
    if (s.mask !== 7 || s.finish >= 0 || s.flight || !spec.action) return
    if (spec.action === 'pattern') {
      if (s.melody > 0) return
      if (spec.pattern[s.count] !== value) {
        s.phase = s.count = 0
        s.melody = 0.6 * spec.pattern.length
        play('close')
        return tell('再看一遍，跟着亮起的顺序点', 1.7)
      }
      s.count++
      s.phase = s.count / spec.pattern.length
      play('combo' + (2 + value))
    } else if (Number.isFinite(value)) s.phase = Math.min(1, Math.max(0, s.phase + value))
    if (s.phase >= 0.9999) finish()
  }

  function land() {
    const i = s.flight.part
    s.flight = null
    s.flash = 0.55
    s.active = -1
    s.idle = 0
    if (i < 0) {
      s.paw = true
      s.focus = next()
      play('bonus')
      if (s.extra) return finish()
      return tell('收下金爪印，完成故事就能带回家')
    }
    s.mask |= 1 << i
    s.focus = next()
    play('combo' + (s.mask === 7 ? 4 : (s.mask & (s.mask - 1)) ? 3 : 2))
    if (s.mask === 7) {
      s.life = 0
      if (!spec.action) finish()
      else if (spec.pattern) s.melody = spec.pattern.length * 0.6 + 0.3
    } else if (i === 0 && spec.lock != null) tell('咔哒，' + NAMES[TYPES[spec.spots[spec.lock]]] + '解锁啦')
    else tell(ITEMS[spec.items[i]] + '收好啦', 1.25)
  }

  function step(dt, drag) {
    s.idle += dt
    s.life -= dt
    s.flash -= dt
    if (s.life <= 0) s.look = null
    if (s.finish >= 0) s.finish += dt
    if (s.melody > 0) {
      const was = Math.ceil(s.melody / 0.6)
      s.melody = Math.max(0, s.melody - dt)
      const n = Math.ceil(s.melody / 0.6)
      if (was !== n && n > 0) play('combo' + (2 + spec.pattern[spec.pattern.length - n]))
    }
    const targetNight = s.dark ? 1 : 0
    s.night += Math.max(-dt * 1.9, Math.min(dt * 1.9, targetNight - s.night))
    s.busy = s.night !== targetNight
    for (let i = 0; i < s.open.length; i++) {
      const start = s.open[i]
      if (i !== drag) s.open[i] = i === s.active ? Math.min(1, start + dt * 3.1) : Math.max(0, start - dt * 4.4)
      if (start !== s.open[i] || i === drag) s.busy = true
    }
    if (s.flight) {
      s.flight.progress += dt / 0.43
      if (s.flight.progress >= 1) land()
    }
  }

  return { s, step, hint, light, open, advance, tell }
}

module.exports = { puzzle }
