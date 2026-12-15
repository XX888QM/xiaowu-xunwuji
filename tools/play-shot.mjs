// 游戏内截图：node tools/play-shot.mjs "play=checklist&clears=0&seed=7" out.png [w h] [actions]
// actions 用分号分隔：wait:1500  drag:x1,y1,x2,y2  click:x,y  wheel:dy  key:n  shot:路径
// 例：node tools/play-shot.mjs "play=checklist" a.png 390 844 "wait:1500;drag:300,600,100,600;wait:800;shot:b.png"
// 每次现场打包 js/main.js（内存里），不写 dist。
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')

const query = process.argv[2] || 'play=checklist'
const out = path.resolve(process.argv[3] || 'play.png')
const W = Number(process.argv[4] || 390)
const H = Number(process.argv[5] || 844)
const actions = (process.argv[6] || 'wait:1500').split(';').filter(Boolean)

const bundled = await build({
  entryPoints: [path.join(root, 'js/main.js')],
  bundle: true, format: 'iife', target: 'es2018', write: false, logLevel: 'error',
})
const bundleText = bundled.outputFiles[0].text
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' }
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/dist/preview.js')) {
    res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(bundleText); return
  }
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]))
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const port = server.address().port

const cacheDir = path.join(os.homedir(), 'Library/Caches/ms-playwright')
const shell = fs.readdirSync(cacheDir).filter((d) => d.startsWith('chromium_headless_shell')).sort().pop()
const exe = path.join(cacheDir, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
})
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DPR || 2) })
const logs = []
page.on('console', (m) => { if (m.type() === 'error') logs.push('error: ' + m.text()) })
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message))
await page.addInitScript(() => {
  localStorage.setItem('zhaoyizhao-howto-v1', '1')
  if (!localStorage.getItem('zhaoyizhao-save-v3')) {
    localStorage.setItem('zhaoyizhao-save-v3', JSON.stringify({ clears: 0, best: {}, bestFound: {}, warmupDone: true, lastMode: 'checklist' }))
  }
})
await page.goto(`http://127.0.0.1:${port}/preview.html?${query}`)
let shots = 0
for (const act of actions) {
  const [cmd, rest = ''] = [act.slice(0, act.indexOf(':') < 0 ? act.length : act.indexOf(':')), act.indexOf(':') < 0 ? '' : act.slice(act.indexOf(':') + 1)]
  if (cmd === 'wait') await page.waitForTimeout(Number(rest))
  else if (cmd === 'click') { const [x, y] = rest.split(',').map(Number); await page.mouse.click(x, y) }
  else if (cmd === 'drag') {
    const [x1, y1, x2, y2] = rest.split(',').map(Number)
    await page.mouse.move(x1, y1); await page.mouse.down()
    for (let i = 1; i <= 8; i++) { await page.mouse.move(x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8); await page.waitForTimeout(16) }
    await page.mouse.up()
  } else if (cmd === 'wheel') { await page.mouse.move(W / 2, H / 2); await page.mouse.wheel(0, Number(rest)) }
  else if (cmd === 'key') await page.keyboard.press(rest)
  else if (cmd === 'shot') { await page.screenshot({ path: path.resolve(rest) }); shots++ }
}
await page.screenshot({ path: out })
console.log('saved', out, shots ? `(+${shots} more)` : '')
if (logs.length) console.log(logs.slice(0, 10).join('\n'))
await browser.close()
server.close()
