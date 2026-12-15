// 无头 Chrome 截图：node tools/shot.mjs "room=living&yaw=0.3&items=1&house=classic" out.png（house 不给 = 第一栋）
// 参数就是 world-dev.html 的查询串；w、h、dpr 控制画布大小。把控制台错误也打出来。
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

const query = process.argv[2] || ''
const out = path.resolve(process.argv[3] || 'shot.png')
const params = new URLSearchParams(query)
const W = Number(params.get('w') || 780)
const H = Number(params.get('h') || 1100)

// 每次截图现场打包（内存里，不写 dist，多人同时跑也不会互相踩）。
// 指定 room=xxx 时，其它房间换成空壳，别人改一半的文件不会影响你。
const only = params.get('room') || ''
const stubOthers = {
  name: 'stub-other-rooms',
  setup(b) {
    // 房间文件都按槽位起名（rooms/kitchen.js、houses/xx/kitchen.js）
    b.onResolve({ filter: /\/(kitchen|living|study|bath|bedroom|kids|hall)(\.js)?$/ }, (a) => {
      const id = a.path.split('/').pop().replace(/\.js$/, '')
      if (!only || id === only) return null
      return { path: id, namespace: 'stub' }
    })
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({
      contents: `module.exports={id:'${a.path}',name:'${a.path}',style:{wall:'#ddd',floor:'#ccc',floorKind:'wood'},build:function(){return []}}`,
      loader: 'js',
    }))
  },
}
const bundled = await build({
  entryPoints: [path.join(root, 'js/world/dev.js')],
  bundle: true, format: 'iife', target: 'es2018', write: false, logLevel: 'error',
  plugins: [stubOthers],
})
const bundleText = bundled.outputFiles[0].text

const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/dist/world-dev.js')) {
    res.writeHead(200, { 'Content-Type': 'text/javascript' })
    res.end(bundleText)
    return
  }
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]))
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end(); return
  }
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
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: W, height: H } })
const logs = []
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()) })
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message))
await page.goto(`http://127.0.0.1:${port}/tools/world-dev.html?${query}`)
try {
  await page.waitForFunction('window.__ready === true', null, { timeout: 30000 })
} catch (e) {
  logs.push('timeout waiting for __ready')
}
await page.waitForTimeout(300)
await page.screenshot({ path: out })
const info = await page.evaluate('JSON.stringify(window.__info || null)')
if (params.get('picktest') === '1') console.log('pickTest', JSON.stringify(await page.evaluate('window.__pickTest()')))
console.log('saved', out, info)
if (logs.length) console.log(logs.slice(0, 12).join('\n'))
await browser.close()
server.close()
