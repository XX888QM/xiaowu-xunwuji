// 把 tools/items/*.mjs 里的 SVG 物品画成 320×320 透明 PNG，写到 images/items/<id>.png。
// 用法：node tools/make_items.mjs <组名|all> [--sheet 路径.png]
//   组名 = tools/items/<组名>.mjs（不含 kit / example 以外的都行）；all = 所有组（除 kit）
//   --sheet 只生成一张“联系表”（所有物品并排，带 id）方便看，不写 images/items
//   --only id1,id2   只画这几个
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const { wrap } = await import(pathToFileURL(path.join(here, 'items/kit.mjs')).href)

const args = process.argv.slice(2)
const group = args[0] || 'all'
const sheetIdx = args.indexOf('--sheet')
const sheetPath = sheetIdx >= 0 ? path.resolve(args[sheetIdx + 1]) : null
const onlyIdx = args.indexOf('--only')
const only = onlyIdx >= 0 ? args[onlyIdx + 1].split(',') : null

const files = fs.readdirSync(path.join(here, 'items')).filter((f) => f.endsWith('.mjs') && f !== 'kit.mjs')
  .filter((f) => group === 'all' ? f !== 'example.mjs' : f === group + '.mjs')
let items = []
for (const f of files) {
  const mod = await import(pathToFileURL(path.join(here, 'items', f)).href + '?t=' + Date.now())
  items = items.concat(mod.ITEMS)
}
if (only) items = items.filter((it) => only.includes(it.id))
if (!items.length) { console.log('没有找到物品：', group); process.exit(1) }

const cacheDir = path.join(os.homedir(), 'Library/Caches/ms-playwright')
const shell = fs.readdirSync(cacheDir).filter((d) => d.startsWith('chromium_headless_shell')).sort().pop()
const exe = path.join(cacheDir, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')
const browser = await chromium.launch({ executablePath: exe })

if (sheetPath) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
  const cell = (it) => `<div style="width:200px;text-align:center;font:12px sans-serif;color:#3A2A22"><div style="width:200px;height:200px;transform-origin:0 0;">${wrap(it.svg).replace('width="320" height="320"', 'width="200" height="200"')}</div>${it.id} ${it.name}</div>`
  await page.setContent(`<body style="margin:8px;background:#FFF8EE"><div style="display:flex;flex-wrap:wrap;gap:6px">${items.map(cell).join('')}</div></body>`)
  await page.screenshot({ path: sheetPath, fullPage: true })
  console.log('sheet', sheetPath, items.length)
} else {
  const page = await browser.newPage({ viewport: { width: 320, height: 320 } })
  const out = path.join(root, 'images/items')
  for (const it of items) {
    await page.setContent(`<body style="margin:0;background:transparent">${wrap(it.svg)}</body>`)
    await page.screenshot({ path: path.join(out, it.id + '.png'), omitBackground: true, clip: { x: 0, y: 0, width: 320, height: 320 } })
    console.log('wrote', it.id)
  }
}
await browser.close()
if (!sheetPath) console.log('画完记得规整：python3 tools/normalize_items.py ' + items.map((it) => it.id).join(' '))
