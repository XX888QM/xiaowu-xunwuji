const { dayKey } = require('./progress')

const KEY = 'zhaoyizhao-adventure-v1'
const COSTS = Object.freeze([0, 1, 3, 6, 9, 12])
const VERBS = ['pet', 'eat', 'fetch']
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

function index(n, limit) {
  return Number.isInteger(n) && n >= 0 && n < limit
}

function distinct(list, limit) {
  if (!Array.isArray(list) || list.length > limit) return false
  for (let i = 0; i < list.length; i++) {
    if (!index(list[i], limit) || list.indexOf(list[i]) !== i) return false
  }
  return true
}

function encodeHunt(hunt) {
  if (!hunt || !index(hunt.room, 6) || !distinct(hunt.items, 36) || hunt.items.length !== 3 ||
      !distinct(hunt.spots, 7) || hunt.spots.length !== 3) return ''
  let value = hunt.room
  for (const n of hunt.items) value = value * 36 + n
  for (const n of hunt.spots) value = value * 7 + n
  let code = ''
  let check = 0
  for (let i = 1; i <= 6; i++) {
    const digit = value % LETTERS.length
    check += i * digit
    code = LETTERS[digit] + code
    value = Math.floor(value / LETTERS.length)
  }
  return code + LETTERS[check % LETTERS.length]
}

function decodeHunt(code) {
  if (typeof code !== 'string' || code.length !== 7) return null
  let value = 0
  for (let i = 0; i < 6; i++) {
    const digit = LETTERS.indexOf(code[i])
    if (digit < 0) return null
    value = value * LETTERS.length + digit
  }
  function triple(limit) {
    const out = []
    for (let i = 0; i < 3; i++) {
      out.unshift(value % limit)
      value = Math.floor(value / limit)
    }
    return out
  }
  const spots = triple(7)
  const items = triple(36)
  const hunt = { room: value, items, spots }
  return encodeHunt(hunt) === code ? hunt : null
}

function decode(raw) {
  if (raw === '') return { done: [], paws: [], outfit: 0, bond: 0, display: -1, days: ['', '', ''] }
  const d = typeof raw === 'string' && JSON.parse(raw)
  if (!d || Object.keys(d).length !== 6 || !distinct(d.done, 12) || !distinct(d.paws, 12) ||
      !d.paws.every(n => d.done.includes(n)) || !index(d.outfit, COSTS.length) || COSTS[d.outfit] > d.paws.length ||
      (d.display !== -1 && !d.done.includes(d.display)) || !Array.isArray(d.days) || d.days.length !== VERBS.length ||
      !d.days.every(day => day === '' || (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && dayKey(new Date(day + 'T12:00:00')) === day)) ||
      !Number.isSafeInteger(d.bond) || d.bond < d.done.length + d.days.filter(Boolean).length) {
    throw new Error('无法识别奇遇存档')
  }
  return d
}

function createAdventure(storage, onProblem) {
  let base = null
  let pending = ''
  let attempted = ''
  let problem = ''

  function report(kind) {
    if (kind === problem) return
    problem = kind
    if (onProblem) onProblem(kind)
  }

  function read() {
    const raw = storage.get(KEY)
    return raw == null ? '' : raw
  }

  function accept(raw) {
    const data = decode(raw)
    if (pending && base !== null && raw !== pending) report('conflict')
    base = raw
    attempted = pending = problem = ''
    return data
  }

  function update(change) {
    let data
    let writable = true
    try {
      const raw = read()
      if (pending && raw !== pending && (raw === (base || '') || (attempted && raw === attempted))) {
        base = raw
        data = decode(pending)
      } else data = accept(raw)
    } catch (err) {
      writable = false
      report('read')
      data = decode(pending || base || '')
    }
    if (change) {
      const before = JSON.stringify(data)
      change(data)
      data.bond = Math.min(Number.MAX_SAFE_INTEGER, data.bond)
      const after = JSON.stringify(data)
      if (before !== after) pending = after
    }
    if (writable && pending) {
      try {
        let raw = read()
        if (raw === base && raw !== pending) {
          attempted = pending
          storage.set(KEY, attempted)
          raw = read()
        }
        if (raw === base && raw !== pending) report('write')
        else data = accept(raw)
      } catch (err) {
        report('write')
      }
    }
    delete data.days
    return data
  }

  function load() { return update() }

  return {
    load, flush: load,
    complete(n, paw) {
      return update(d => {
        if (!index(n, 12)) return
        if (!d.done.includes(n)) {
          if (!d.done.length) d.display = n
          d.done.push(n)
          d.bond++
        }
        if (paw === true && !d.paws.includes(n)) d.paws.push(n)
      })
    },
    wear(outfit) {
      return update(d => {
        if (index(outfit, COSTS.length) && d.paws.length >= COSTS[outfit]) d.outfit = outfit
      })
    },
    bond(verb) {
      return update(d => {
        const i = VERBS.indexOf(verb)
        const today = dayKey()
        if (i >= 0 && d.days[i] < today) {
          d.days[i] = today
          d.bond++
        }
      })
    },
    place(n) {
      return update(d => {
        if (n === -1 || d.done.includes(n)) d.display = n
      })
    },
  }
}

module.exports = { COSTS, LETTERS, createAdventure, encodeHunt, decodeHunt }
