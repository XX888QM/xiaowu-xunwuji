const ITEMS = [
  { id: 'computer', name: '电脑', unit: '台', role: 'normal', src: 'images/items/computer.png' },
  { id: 'pen', name: '钢笔', role: 'normal', src: 'images/items/pen.png' },
  { id: 'notebook', name: '记事本', role: 'normal', src: 'images/items/notebook.png' },
  { id: 'mug', name: '杯子', role: 'normal', src: 'images/items/mug.png' },
  { id: 'keyboard', name: '键盘', role: 'normal', src: 'images/items/keyboard.png' },
  { id: 'phone', name: '手机', role: 'normal', src: 'images/items/phone.png' },
  { id: 'glasses', name: '眼镜', role: 'normal', src: 'images/items/glasses.png' },
  { id: 'stapler', name: '订书机', role: 'normal', src: 'images/items/stapler.png' },
  { id: 'eraser', name: '橡皮', role: 'normal', src: 'images/items/eraser.png' },
  { id: 'ruler', name: '尺子', role: 'normal', src: 'images/items/ruler.png' },
  { id: 'mouse', name: '鼠标', role: 'normal', src: 'images/items/mouse.png' },
  { id: 'headphones', name: '耳机', role: 'normal', src: 'images/items/headphones.png' },
  { id: 'watch', name: '手表', role: 'normal', src: 'images/items/watch.png' },
  { id: 'car', name: '玩具车', role: 'normal', src: 'images/items/car.png' },
  { id: 'bear', name: '小熊', role: 'normal', src: 'images/items/bear.png', odd: true },
  { id: 'ball', name: '皮球', role: 'normal', src: 'images/items/ball.png' },
  { id: 'blocks', name: '积木', role: 'normal', src: 'images/items/blocks.png' },
  { id: 'robot', name: '机器人', role: 'normal', src: 'images/items/robot.png', odd: true },
  { id: 'lamp', name: '台灯', role: 'normal', src: 'images/items/lamp.png' },
  { id: 'clock', name: '闹钟', role: 'normal', src: 'images/items/clock.png' },
  { id: 'spoon', name: '勺子', role: 'normal', src: 'images/items/spoon.png' },
  { id: 'toothbrush', name: '牙刷', role: 'normal', src: 'images/items/toothbrush.png' },
  { id: 'umbrella', name: '雨伞', role: 'normal', src: 'images/items/umbrella.png' },
  { id: 'slipper', name: '拖鞋', role: 'normal', src: 'images/items/slipper.png' },
  { id: 'apple', name: '苹果', role: 'normal', src: 'images/items/apple.png' },
  { id: 'yoyo', name: '悠悠球', role: 'normal', src: 'images/items/yoyo.png' },
  { id: 'balloon', name: '气球', role: 'normal', src: 'images/items/balloon.png' },
  { id: 'scissors', name: '剪刀', role: 'normal', src: 'images/items/scissors.png' },
  { id: 'crayon', name: '蜡笔', role: 'normal', src: 'images/items/crayon.png' },
  { id: 'remote', name: '遥控', role: 'normal', src: 'images/items/remote.png' },
  { id: 'candle', name: '蜡烛', role: 'normal', src: 'images/items/candle.png' },
  { id: 'flashlight', name: '手电', role: 'normal', src: 'images/items/flashlight.png' },
  { id: 'comb', name: '梳子', role: 'normal', src: 'images/items/comb.png' },
  { id: 'whisk', name: '打蛋器', role: 'normal', src: 'images/items/whisk.png' },
  { id: 'kite', name: '风筝', role: 'normal', src: 'images/items/kite.png' },
  { id: 'drum', name: '小鼓', role: 'normal', src: 'images/items/drum.png' },
  { id: 'top', name: '陀螺', role: 'normal', src: 'images/items/top.png' },
  { id: 'dino', name: '恐龙', role: 'normal', src: 'images/items/dino.png', odd: true },
  { id: 'rocket', name: '火箭', role: 'normal', src: 'images/items/rocket.png' },
  { id: 'plane', name: '飞机', role: 'normal', src: 'images/items/plane.png' },
  { id: 'teapot', name: '茶壶', role: 'normal', src: 'images/items/teapot.png' },
  { id: 'broom', name: '扫帚', role: 'normal', src: 'images/items/broom.png' },
  { id: 'bucket', name: '水桶', role: 'normal', src: 'images/items/bucket.png' },
  { id: 'pillow', name: '枕头', role: 'normal', src: 'images/items/pillow.png' },
  { id: 'camera', name: '相机', role: 'normal', src: 'images/items/camera.png' },
  { id: 'basket', name: '篮子', role: 'normal', src: 'images/items/basket.png' },
  // 室内新增（厨房、客厅、卧室、浴室/书房/工具）
  { id: 'plate', name: '盘子', role: 'normal', src: 'images/items/plate.png' },
  { id: 'bowl', name: '碗', role: 'normal', src: 'images/items/bowl.png' },
  { id: 'fork', name: '叉子', role: 'normal', src: 'images/items/fork.png' },
  { id: 'chopsticks', name: '筷子', role: 'normal', src: 'images/items/chopsticks.png' },
  { id: 'pot', name: '汤锅', role: 'normal', src: 'images/items/pot.png' },
  { id: 'pan', name: '平底锅', role: 'normal', src: 'images/items/pan.png' },
  { id: 'kettle', name: '水壶', role: 'normal', src: 'images/items/kettle.png' },
  { id: 'bread', name: '面包', role: 'normal', src: 'images/items/bread.png' },
  { id: 'egg', name: '鸡蛋', role: 'normal', src: 'images/items/egg.png' },
  { id: 'milk', name: '牛奶盒', role: 'normal', src: 'images/items/milk.png' },
  { id: 'cutboard', name: '砧板', role: 'normal', src: 'images/items/cutboard.png' },
  { id: 'photo', name: '相框', role: 'normal', src: 'images/items/photo.png' },
  { id: 'vase', name: '花瓶', role: 'normal', src: 'images/items/vase.png' },
  { id: 'book', name: '书本', role: 'normal', src: 'images/items/book.png' },
  { id: 'plant', name: '盆栽', role: 'normal', src: 'images/items/plant.png' },
  { id: 'newspaper', name: '报纸', role: 'normal', src: 'images/items/newspaper.png' },
  { id: 'gamepad', name: '游戏手柄', role: 'normal', src: 'images/items/gamepad.png' },
  { id: 'speaker', name: '音箱', role: 'normal', src: 'images/items/speaker.png' },
  { id: 'bulb', name: '灯泡', role: 'normal', src: 'images/items/bulb.png' },
  { id: 'mirror', name: '手镜', role: 'normal', src: 'images/items/mirror.png' },
  { id: 'globe', name: '地球仪', role: 'normal', src: 'images/items/globe.png' },
  { id: 'sock', name: '袜子', role: 'normal', src: 'images/items/sock.png' },
  { id: 'hat', name: '帽子', role: 'normal', src: 'images/items/hat.png' },
  { id: 'scarf', name: '围巾', role: 'normal', src: 'images/items/scarf.png' },
  { id: 'shirt', name: '衣服', role: 'normal', src: 'images/items/shirt.png' },
  { id: 'hanger', name: '衣架', role: 'normal', src: 'images/items/hanger.png' },
  { id: 'nightcap', name: '睡帽', role: 'normal', src: 'images/items/nightcap.png' },
  { id: 'eyemask', name: '眼罩', role: 'normal', src: 'images/items/eyemask.png' },
  { id: 'glove', name: '手套', role: 'normal', src: 'images/items/glove.png' },
  { id: 'bunny', name: '毛绒兔', role: 'normal', src: 'images/items/bunny.png', odd: true },
  { id: 'bag', name: '书包', role: 'normal', src: 'images/items/bag.png' },
  { id: 'towel', name: '毛巾', role: 'normal', src: 'images/items/towel.png' },
  { id: 'soap', name: '肥皂', role: 'normal', src: 'images/items/soap.png' },
  { id: 'toothpaste', name: '牙膏', role: 'normal', src: 'images/items/toothpaste.png' },
  { id: 'shampoo', name: '洗发水', role: 'normal', src: 'images/items/shampoo.png' },
  { id: 'tissue', name: '纸巾', role: 'normal', src: 'images/items/tissue.png' },
  { id: 'hairdryer', name: '吹风机', role: 'normal', src: 'images/items/hairdryer.png' },
  { id: 'pencil', name: '铅笔', role: 'normal', src: 'images/items/pencil.png' },
  { id: 'clip', name: '回形针', role: 'normal', src: 'images/items/clip.png' },
  { id: 'calculator', name: '计算器', role: 'normal', src: 'images/items/calculator.png' },
  { id: 'magnifier', name: '放大镜', role: 'normal', src: 'images/items/magnifier.png' },
  { id: 'hammer', name: '锤子', role: 'normal', src: 'images/items/hammer.png' },
  { id: 'tape', name: '胶带', role: 'normal', src: 'images/items/tape.png' },
  // 错位模式的“外来物”：一眼就知道不该在屋里的东西
  { id: 'shark', name: '鲨鱼', role: 'foreign', src: 'images/items/shark.png' },
  { id: 'camel', name: '骆驼', role: 'foreign', src: 'images/items/camel.png' },
  { id: 'cow', name: '奶牛', role: 'foreign', src: 'images/items/cow.png' },
  { id: 'lion', name: '狮子', role: 'foreign', src: 'images/items/lion.png' },
  { id: 'frog', name: '青蛙', role: 'foreign', src: 'images/items/frog.png' },
  { id: 'snail', name: '蜗牛', role: 'foreign', src: 'images/items/snail.png' },
  { id: 'starfish', name: '海星', role: 'foreign', src: 'images/items/starfish.png' },
  { id: 'snowman', name: '雪人', role: 'foreign', src: 'images/items/snowman.png' },
  { id: 'goldfish', name: '金鱼', role: 'normal', src: 'images/items/goldfish.png', odd: true },
  { id: 'watermelon', name: '西瓜', role: 'normal', src: 'images/items/watermelon.png', odd: true },
  { id: 'key', name: '钥匙', role: 'normal', src: 'images/items/key.png' },
  { id: 'duck', name: '橡皮鸭', role: 'normal', src: 'images/items/duck.png', odd: true },
  { id: 'cactus', name: '仙人掌', role: 'normal', src: 'images/items/cactus.png', odd: true },
  { id: 'crown', name: '皇冠', role: 'normal', src: 'images/items/crown.png', odd: true },
  { id: 'carrot', name: '胡萝卜', role: 'normal', src: 'images/items/carrot.png' },
  { id: 'shell', name: '贝壳', role: 'normal', src: 'images/items/shell.png', odd: true },
  { id: 'pineapple', name: '菠萝', role: 'normal', src: 'images/items/pineapple.png', odd: true },
  { id: 'penguin', name: '企鹅', role: 'foreign', src: 'images/items/penguin.png' },
  { id: 'mushroom', name: '蘑菇', role: 'normal', src: 'images/items/mushroom.png', odd: true },
  { id: 'ladybug', name: '瓢虫', role: 'foreign', src: 'images/items/ladybug.png' },
  { id: 'octopus', name: '章鱼', role: 'foreign', src: 'images/items/octopus.png' },
  { id: 'strawberry', name: '草莓', role: 'normal', src: 'images/items/strawberry.png' },
  { id: 'anchor', name: '船锚', role: 'foreign', src: 'images/items/anchor.png' },
]

// —— 物品归属 ——————————————————————————————————————————————
// rooms：平时会放在哪几间（kitchen 厨房 / bath 浴室 / bedroom 卧室 / kids 童房 / living 客厅 / study 书房 / hall 大厅，
// any = 哪都行）。摆杂物时大部分放进对口的房间，错位模式里普通物品全部放对，外来物才显眼。
const HOME = {
  computer: 'study', pen: 'study kids', notebook: 'study kids', mug: 'kitchen living study hall', keyboard: 'study',
  phone: 'living bedroom study hall', glasses: 'study bedroom living', stapler: 'study', eraser: 'study kids',
  ruler: 'study kids', mouse: 'study', headphones: 'study bedroom living', watch: 'bedroom bath',
  car: 'kids living', bear: 'kids bedroom', ball: 'kids living hall', blocks: 'kids', robot: 'kids',
  lamp: 'study bedroom living', clock: 'bedroom study', spoon: 'kitchen hall', toothbrush: 'bath',
  umbrella: 'hall living', slipper: 'bedroom bath hall living', apple: 'kitchen hall living', yoyo: 'kids',
  balloon: 'kids living hall', scissors: 'study kitchen kids', crayon: 'kids', remote: 'living',
  candle: 'living hall bath bedroom', flashlight: 'bedroom study hall', comb: 'bath bedroom', whisk: 'kitchen',
  kite: 'kids', drum: 'kids', top: 'kids', dino: 'kids', rocket: 'kids', plane: 'kids',
  teapot: 'kitchen living hall', broom: 'kitchen hall', bucket: 'bath kitchen', pillow: 'bedroom living',
  camera: 'living study bedroom', basket: 'kitchen bath living',
  plate: 'kitchen hall', bowl: 'kitchen hall', fork: 'kitchen hall', chopsticks: 'kitchen hall', pot: 'kitchen',
  pan: 'kitchen', kettle: 'kitchen', bread: 'kitchen hall', egg: 'kitchen', milk: 'kitchen', cutboard: 'kitchen',
  photo: 'living bedroom study', vase: 'living hall', book: 'study living bedroom kids', plant: 'any',
  newspaper: 'living study hall', gamepad: 'living kids', speaker: 'living study kids', bulb: 'study hall',
  mirror: 'bath bedroom', globe: 'study kids', sock: 'bedroom kids', hat: 'bedroom hall', scarf: 'bedroom hall',
  shirt: 'bedroom', hanger: 'bedroom', nightcap: 'bedroom', eyemask: 'bedroom', glove: 'hall bedroom',
  bunny: 'kids bedroom', bag: 'kids study hall', towel: 'bath', soap: 'bath', toothpaste: 'bath', shampoo: 'bath',
  tissue: 'living bedroom bath', hairdryer: 'bath bedroom', pencil: 'study kids', clip: 'study',
  calculator: 'study', magnifier: 'study', hammer: 'hall kitchen', tape: 'study kids',
  goldfish: 'living kids', watermelon: 'kitchen', key: 'hall living', duck: 'bath kids', cactus: 'study living',
  crown: 'kids', carrot: 'kitchen', shell: 'bath kids', pineapple: 'kitchen', mushroom: 'kitchen',
  strawberry: 'kitchen',
}
// floor：能直接放在地上（玩具、球、拖鞋、书包、水桶、扫帚、篮子…）；锅、键盘、相框、碗这类不放地上。外来物随便放。
const FLOOR = 'car bear ball blocks robot slipper yoyo balloon kite drum top dino rocket plane broom bucket basket ' +
  'pillow plant bag bunny sock umbrella newspaper duck'
// prop：房子里有同款 3D 摆件（落地灯/夜灯、地球仪、盆栽、挂钟、书、毛巾、玩具篮/洗衣篮、镜子、墙上的画、枕头靠垫、
// 茶几上的杯子、玩具箱里的球和积木），点 3D 那件没反应会让人困惑，所以不拿来当清单/接力的目标（当杂物没关系）。
const PROP = 'lamp globe plant clock book towel basket bucket mirror photo pillow mug ball blocks'
// size：大小档（贴纸统一裁边以后再按实物大小微调，不按真实比例，只做轻微区分）
const SMALL = 'key clip eraser glasses watch egg strawberry soap mouse top yoyo bulb stapler tape'
const BIG = 'umbrella broom bag bucket basket pillow kite drum computer bear bunny robot dino plant globe watermelon ' +
  'pineapple shark camel cow lion penguin octopus snowman'

// 放错房间（不速之客从第 3 关起的第二类目标）：只挑“搬到这几间屋，谁看都知道不对”的东西。
// 玩具、杯子、书这类到处都可能出现的不放进来；hall（大厅）什么都可能有，也不算放错。
const WRONG = [
  ['pot pan kettle whisk cutboard', 'bath bedroom kids study'], // 锅碗瓢盆进了浴室/卧室/童房/书房
  ['egg milk carrot', 'bath bedroom study'], // 生鸡蛋、牛奶、胡萝卜进了浴室/卧室/书房
  ['toothbrush toothpaste shampoo', 'kitchen bedroom kids study living'], // 洗漱用品离开浴室
  ['shirt hanger nightcap eyemask', 'kitchen'], // 衣服、衣架、睡帽、眼罩进了厨房
  ['computer keyboard mouse', 'kitchen bath'], // 电脑键盘鼠标进了厨房、浴室
]

;(function tag() {
  const BY_ID_EARLY = {}
  const set = function (list) {
    const out = {}
    list.split(/\s+/).forEach(function (id) { if (id) out[id] = true })
    return out
  }
  const floor = set(FLOOR)
  const prop = set(PROP)
  const small = set(SMALL)
  const big = set(BIG)
  WRONG.forEach(function (row) {
    row[0].split(' ').forEach(function (id) { BY_ID_EARLY[id] = row[1].split(' ') })
  })
  ITEMS.forEach(function (item) {
    if (HOME[item.id]) item.rooms = HOME[item.id].split(' ')
    if (BY_ID_EARLY[item.id]) item.wrongRooms = BY_ID_EARLY[item.id]
    if (floor[item.id]) item.floor = true
    if (prop[item.id]) item.prop = true
    item.size = small[item.id] ? 0.85 : big[item.id] ? 1.15 : 1
  })
})()

// 这件东西放在 room 里合不合理（外来物哪都“不合理”，这里按合理算，摆放时不挑房间）
function fitsRoom(item, room) {
  if (!item.rooms) return true
  return item.rooms[0] === 'any' || item.rooms.indexOf(room) >= 0
}

// 能不能放在地上
function canFloor(item) {
  return !!item.floor || item.role === 'foreign'
}

// 长得像、容易认错的物品组：同一关里，要找的东西和它的“像”不会同时出现
// （不会一个当目标、一个当杂物，也不会两个都当目标）。一件东西可以在好几组里。
// 注意：一组里最多放一个外来物（错位关的几个外来物会同时当目标，它们之间不能算“像”）。
const LOOKALIKE = [
  ['teapot', 'kettle'],
  ['book', 'notebook'],
  ['eraser', 'soap'],
  ['clock', 'watch'],
  ['mirror', 'magnifier'],
  ['pot', 'pan'],
  ['hat', 'nightcap'],
  ['pen', 'pencil', 'crayon'],
  ['lamp', 'bulb', 'flashlight'],
  ['remote', 'calculator', 'phone', 'keyboard'],
  ['apple', 'yoyo', 'ball'],
  ['strawberry', 'ladybug', 'watermelon', 'mushroom'],
  ['sock', 'glove'],
  ['photo', 'newspaper', 'camera'],
  ['plant', 'cactus', 'vase'],
  ['fork', 'spoon', 'whisk'],
  ['towel', 'pillow'],
  ['bear', 'bunny', 'lion'],
  ['mug', 'candle'],
  ['bucket', 'basket'],
  ['comb', 'octopus'],
  ['shell', 'starfish'],
  ['goldfish', 'shark'],
  ['dino', 'frog'],
  ['eraser', 'duck'], // 名字像：“橡皮”和“橡皮鸭”
]
// 玩偶/动物形状的玩具，和每一种外来动物（加雪人）都算“像”：错位关里它们绝不会混在外来物旁边当杂物
;['lion', 'cow', 'camel', 'penguin', 'frog', 'snail', 'ladybug', 'octopus', 'shark', 'starfish', 'snowman'].forEach(function (id) {
  LOOKALIKE.push(['bear', 'bunny', 'robot', 'dino', 'duck', id])
})

const ALIKE = {}
LOOKALIKE.forEach(function (group) {
  group.forEach(function (id) {
    if (!ALIKE[id]) ALIKE[id] = {}
    group.forEach(function (other) { if (other !== id) ALIKE[id][other] = true })
  })
})

// a 和 b 是否长得像（同一件不算）
function alike(a, b) {
  return !!(ALIKE[a] && ALIKE[a][b])
}

// 和 chosen 里任何一件长得像（或就是同一件）
function clashes(id, chosen) {
  for (let i = 0; i < chosen.length; i++) {
    if (chosen[i].id === id || alike(id, chosen[i].id)) return true
  }
  return false
}

function byRole(role) {
  return ITEMS.filter(function (item) { return item.role === role })
}

// 摆放姿势：扁平/细长的小东西（笔、书、手机、毛巾…）放在敞开的台面、床、地上就平躺，像随手一放；
// 放进柜格、篮子、窗台这类地方，或别的东西就一律端正立着（不歪不晃）。
const LIE = {}
;['pen', 'notebook', 'keyboard', 'phone', 'glasses', 'ruler', 'spoon', 'toothbrush', 'umbrella', 'scissors',
  'crayon', 'remote', 'flashlight', 'comb', 'whisk', 'kite', 'broom', 'plate', 'fork', 'chopsticks', 'cutboard',
  'photo', 'book', 'newspaper', 'gamepad', 'sock', 'scarf', 'shirt', 'hanger', 'eyemask', 'glove', 'towel',
  'toothpaste', 'pencil', 'clip', 'calculator', 'magnifier', 'hammer', 'key', 'starfish', 'mirror',
].forEach(function (id) { LIE[id] = true })
const OPEN_KINDS = {}
;['floor', 'table', 'desk', 'bed', 'counter', 'coffee', 'sofa', 'bench', 'stool', 'pouf', 'chair', 'armchair',
  'cushion', 'nightstand', 'dresser', 'cart',
].forEach(function (k) { OPEN_KINDS[k] = true })

// spot 缺省按地板算；spot.stand=true 表示这个位置放不下平躺的东西（太窄/挨着家具）
function poseFor(id, spot) {
  const kind = (spot && spot.kind) || 'floor'
  return LIE[id] && OPEN_KINDS[kind] && !(spot && spot.stand) ? 'lie' : 'stand'
}

// 按 id 查物品
const BY_ID = {}
ITEMS.forEach(function (item) { BY_ID[item.id] = item })
function itemById(id) {
  return BY_ID[id] || null
}

module.exports = { ITEMS, byRole, LOOKALIKE, alike, clashes, LIE, OPEN_KINDS, poseFor, fitsRoom, canFloor, itemById }
