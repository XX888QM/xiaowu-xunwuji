// 问号盒先给谜面，物品落进自己的盒子才揭晓。错位物还会标出它跑到了哪间房。
const RIDDLES = {
  shark: '海里游，笑起来露出一排尖牙',
  camel: '背着两座小山走沙漠',
  cow: '穿着花斑衣，吃草会产奶',
  lion: '脖子围着一圈蓬松的鬃毛',
  frog: '披绿衣，在荷叶上呱呱唱',
  snail: '出门背着家，爬过留银线',
  starfish: '海底也有一颗五角星',
  snowman: '胡萝卜当鼻子，最怕出太阳',
  penguin: '穿燕尾服的鸟，游泳比飞拿手',
  ladybug: '小小红斗篷，背上黑圆点',
  octopus: '八只手一起抱，住在大海里',
  anchor: '我一沉下去，船就不乱跑',
  computer: '有屏幕，会算数，还能打字',
  keyboard: '一排排小方块，敲敲就出字',
  mouse: '桌上滑一滑，屏幕箭头跑',
  toothbrush: '小刷子，早晚都要进嘴里',
  whisk: '一圈圈细铁丝，搅出小泡泡',
  pot: '两只小耳朵，肚子里炖汤',
  pan: '长把手，圆圆底，最会煎蛋',
  kettle: '大肚子，长嘴巴，会倒开水',
  egg: '敲开薄薄的壳，藏着小太阳',
  milk: '纸盒里装着白白的早餐饮料',
  cutboard: '切菜时，垫在下面挨刀子',
  shirt: '能套进脑袋，还能伸出双手',
  hanger: '弯钩挂上去，肩膀撑衣服',
  nightcap: '睡觉才戴在头上的小帽子',
  eyemask: '盖住双眼，白天也能变黑夜',
  toothpaste: '挤出一小段，和牙刷是搭档',
  shampoo: '揉出泡泡，专门洗头发',
  carrot: '橙色尖尖身，兔子爱啃我',
}

// 线索只读本局目标，既不算“看一眼”，也不提前移动镜头。
function createClues(mine, mystery, rooms) {
  let selected = mystery ? mine[0] : null
  let notice = ''
  let until = 0
  const cleared = {}
  const roomIds = []
  mine.forEach(function (item) {
    if (roomIds.indexOf(item.room) < 0) roomIds.push(item.room)
  })

  function select(id, now) {
    const left = mine.filter(function (item) { return item.id === id && !item.found })
    if (!left.length) {
      const item = mine.find(function (v) { return v.id === id })
      if (!item) return
      notice = item.name + '已经找齐啦'
      until = now + 1.6
      return
    }
    selected = left[(left.indexOf(selected) + 1) % left.length]
    until = 0
  }

  function found(item, now) {
    if (selected === item) selected = mystery ? mine.find(function (v) { return !v.found }) : null
    const done = !mine.some(function (v) { return v.room === item.room && !v.found })
    if (done) cleared[item.room] = true
    if (mystery || done) {
      notice = mystery ? (item.astray ? '找到了放错的' : '原来是') + item.name + '！' : rooms[item.room].name + '找齐啦！'
      until = now + 1.5
    }
  }

  function message(now) {
    if (now < until) return notice
    if (!selected) return '点收纳盒看房间线索'
    const name = rooms[selected.room].name
    if (!mystery) return '去' + name + '找找' + selected.name
    return (selected.astray ? name + '里，' : '') + (RIDDLES[selected.id] || '有件东西走错了地方')
  }

  return {
    select: select,
    found: found,
    current: function () { return selected },
    announcing: function (now) { return now < until },
    cleared: function (id) { return !!cleared[id] },
    message: message,
    progress: function () { return Object.keys(cleared).length + '/' + roomIds.length + ' 间' },
  }
}

module.exports = { createClues, RIDDLES }
