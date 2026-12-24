const KEY = 'daily'

function resultOf(user, day) {
  const kv = ((user && user.KVDataList) || []).find(function (item) { return item.key === KEY })
  if (!kv) return 0
  try {
    const value = JSON.parse(kv.value)
    const time = value && value.day === day ? Number(value.t) : 0
    return time > 0 && time <= 3600 ? time : 0
  } catch (err) {
    return 0
  }
}

function rankRows(users, day, selfId, max) {
  const rows = []
  ;(users || []).forEach(function (user) {
    const time = resultOf(user, day)
    if (!time) return
    rows.push({
      name: user.nickname || '微信好友', avatar: user.avatarUrl || '',
      time: time, me: !!selfId && user.openid === selfId, place: 0,
    })
  })
  rows.sort(function (a, b) { return a.time - b.time })
  rows.forEach(function (row, i) {
    row.place = i && rows[i - 1].time === row.time ? rows[i - 1].place : i + 1
  })
  const mine = rows.findIndex(function (row) { return row.me })
  if (mine >= max) return rows.slice(0, max - 1).concat(rows[mine])
  return rows.slice(0, max)
}

module.exports = { KEY, rankRows }
