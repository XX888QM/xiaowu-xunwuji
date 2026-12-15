// 提前量好的表（手机上现场量要卡好几秒）：node tools/build-spots.mjs
//   每栋房子每个物品位置的坐标和 [抬高, 底下被挡, 头顶空间, 露出多少, 细长的露出多少, 离邻位多远]
//     → js/world/houses/classic-spots.js、js/world/houses/extra/<id>/spots.js（house.spotData，house.js 的 collectSpots 读）
//   每件物品模型的长宽高 → js/world/models/dims.js（models/index.js 的 dimsOf / isLong / fitItem 读）
// 改了房间文件、物品模型、或 house.js / models/index.js 里的量法以后重跑；world.test.js、models.test.js 会查表是不是最新的。
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const require = createRequire(import.meta.url)
const { measureRows } = require(path.join(root, 'js/world/house.js'))
const { HOUSES } = require(path.join(root, 'js/world/houses/index.js'))
const { MODELS, BONUS, measureDims } = require(path.join(root, 'js/world/models/index.js'))

const HEAD = '// 自动生成，别手改：node tools/build-spots.mjs\n'
HOUSES.forEach((house) => {
  const rows = measureRows(house)
  const file = house.id === 'classic'
    ? path.join(root, 'js/world/houses/classic-spots.js')
    : path.join(root, 'js/world/houses/extra', house.id, 'spots.js')
  fs.writeFileSync(file, HEAD + '// ' + house.name + '：每个物品位置一行 [房间槽位序号, kind, ax, ay, az, 标记位, r, lift, head, show, showLong, gap]（见 house.js 的 collectSpots）\nmodule.exports = [\n'
    + rows.map((r) => '  ' + JSON.stringify(r) + ',').join('\n') + '\n]\n')
  console.log(house.id, rows.length, '个位置 →', path.relative(root, file))
})
const dims = {}
Object.keys(MODELS).concat(Object.keys(BONUS)).sort().forEach((id) => { dims[id] = measureDims(id) })
fs.writeFileSync(path.join(root, 'js/world/models/dims.js'), HEAD + '// 每件物品模型的长宽高（米）：id → [x, y, z]\nmodule.exports = {\n'
  + Object.keys(dims).map((id) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(dims[id]) + ',').join('\n') + '\n}\n')
console.log('物品模型尺寸', Object.keys(dims).length, '件 → js/world/models/dims.js')
