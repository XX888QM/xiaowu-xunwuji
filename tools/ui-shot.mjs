// 界面截图巡检：node tools/ui-shot.mjs <输出目录> [过滤词...]
// 现场把 js/main.js 打包进内存（不写 dist），用 preview.html 打开，按「页面 × 视口」逐张截图。
// 视口两种：wx-*（画布铺满整屏 + 模拟微信胶囊安全区）和 stage-*（preview.html 原样的 9:19.5 舞台）。
// 打包时给内存里的 main.js 加一行把 app 挂到 window.__app，源文件不动。
// 启动页（健康游戏忠告）至少停 2 秒才自己换到首页：每张图都先等它换完，再开要截的页面（不然会被首页盖掉）。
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

// 自检：折行不把标点放行首、不拆数字（假 ctx：每个字宽 10）
{
  const draw = require(path.join(root, 'js/draw.js'))
  const fake = { measureText: (t) => ({ width: t.length * 10 }) }
  const lines = draw.wrapText(fake, '时间先走完了。这一轮找到 12 个。', 70)
  if (lines.some((l) => /^[，。、」]/.test(l)) || lines.some((l) => /1$/.test(l))) throw new Error('wrapText 避头尾坏了: ' + JSON.stringify(lines))
}

const outDir = path.resolve(process.argv[2] || 'ui-shots')
const filters = process.argv.slice(3)
fs.mkdirSync(outDir, { recursive: true })

const expose = {
  name: 'expose-app',
  setup(b) {
    b.onLoad({ filter: /js[\\/]main\.js$/ }, (a) => {
      const src = fs.readFileSync(a.path, 'utf8')
      const hook = '  app.openResult = openResult\n'
      if (!src.includes(hook)) throw new Error('main.js 结构变了，找不到挂钩点')
      return {
        contents: src.replace(hook, hook + '  window.__app = app; window.__ui = { setScene: setScene, createBootScene: createBootScene, current: function () { return current } }\n'),
        loader: 'js',
      }
    })
  },
}

async function bundle() {
  for (let i = 0; i < 5; i++) {
    try {
      const r = await build({
        entryPoints: [path.join(root, 'js/main.js')],
        bundle: true, format: 'iife', target: 'es2018', write: false, logLevel: 'silent', plugins: [expose],
      })
      return r.outputFiles[0].text
    } catch (e) {
      console.log('打包失败（可能别人正改到一半），60 秒后重试：', String(e.message).split('\n')[0])
      await new Promise((r) => setTimeout(r, 60000))
    }
  }
  throw new Error('打包一直失败')
}
const bundleText = await bundle()

const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' }
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/dist/preview.js')) {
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

// 微信里 safe.top = 胶囊底 + 6：普通屏约 62，刘海屏约 92；底部 home 条 34。
const VIEWPORTS = [
  { id: 'wx-360x640', w: 360, h: 640, full: true, safe: { top: 62, bottom: 0 } },
  { id: 'wx-375x667', w: 375, h: 667, full: true, safe: { top: 62, bottom: 0 } },
  { id: 'wx-360x640-safe90', w: 360, h: 640, full: true, safe: { top: 90, bottom: 20 } },
  { id: 'wx-390x844', w: 390, h: 844, full: true, safe: { top: 92, bottom: 34 } },
  { id: 'wx-414x896', w: 414, h: 896, full: true, safe: { top: 92, bottom: 34 } },
  { id: 'wx-430x932', w: 430, h: 932, full: true, safe: { top: 92, bottom: 34 } },
  { id: 'stage-360x640', w: 360, h: 640 },
  { id: 'stage-390x844', w: 390, h: 844 },
]

const FRESH = { clears: 0, best: {}, bestFound: {}, warmupDone: false, lastMode: 'mismatch' }
const VETERAN = { clears: 1234, best: { mismatch: 123.4, checklist: 9999.9, relay: 88.8 }, bestFound: { rush: 999 }, warmupDone: true, lastMode: 'checklist' }
const tier = require(path.join(root, 'js/game/difficulty.js')).getTier(15)
const replay = { phase: 'formal', selectedMode: 'mismatch', seat: 'a', seed: 1, clears: 3, variant: 0 }
// 成就：有一些进度的存档（成就页、首页红点）；结算页的成就弹卡要先真的过一关，让存档算出 last.newAchievements
const ITEM_IDS = require(path.join(root, 'js/game/progress.js')).COLLECTABLE.map((it) => it.id)
const ACH_SAVE = {
  clears: 17, clearsBy: { checklist: 12, mismatch: 3, relay: 2 }, tutorialDone: true, warmupDone: true, lastMode: 'checklist',
  levels: { checklist: { 0: { stars: 3 }, 1: { stars: 3 }, 2: { stars: 2 }, 3: { stars: 1 } } },
  collection: ITEM_IDS.slice(0, 31), daily: { date: '2026-11-14', best: 60, streak: 2, lastDate: '2026-11-14' },
  ach: { got: { combo5: Date.now() - 86400000 * 2 }, houses: ['classic', 'beach', 'forest'], seen: 0 },
}
// 全解锁（看每组亮起来的徽章）；SCROLL 把成就页往下滚一段再截
const ACH_ALL = Object.assign({}, ACH_SAVE, { ach: { got: Object.fromEntries(require(path.join(root, 'js/game/achievements.js')).LIST.map((a) => [a.id, Date.now()])), houses: [], seen: 99 } })
const SCROLL = (dy) => '__app.openAchievements(); setTimeout(function () { document.querySelector("canvas").dispatchEvent(new WheelEvent("wheel", { deltaY: ' + dy + ', clientX: 60, clientY: 500, bubbles: true })) }, 300)'
const ACH_STATS = '{timeLimit:100,timeLeft:60,mistakes:0,hintsUsed:0,maxCombo:6,foundIds:["frog"],house:"classic"}'
const ACH_WIN = '__app.save.beginRound({mode:"checklist",clears:0,phase:"formal"}); __app.save.addClear("checklist", 20, 3, ' + ACH_STATS + '); __app.save.collect(["frog"]);'
  + ' __app.openResult({kind:"win",elapsed:20,found:3,selectedMode:"checklist",stats:' + ACH_STATS + ',replay:{phase:"formal",selectedMode:"checklist",seat:"a",seed:1,clears:0,variant:0}})'
const ACH_LOSE = '__app.save.beginRound({mode:"checklist",clears:1,phase:"formal"}); __app.save.collect(' + JSON.stringify(ITEM_IDS.slice(24, 26)) + ');'
  + ' __app.openResult({kind:"lose",reason:"time",elapsed:60,found:2,selectedMode:"checklist",replay:{phase:"formal",selectedMode:"checklist",seat:"a",seed:1,clears:1,variant:0}})'
const DECOR_SLOTS = require(path.join(root, 'js/game/decor.js')).SLOTS.map((x) => x.id)
const DECOR_RICH = Object.assign({}, ACH_SAVE, { levels: { checklist: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i, { stars: 3 }])) } })
const DECOR_TAPS = '__app.openDecor();var tap=function(x,y){var s=__ui.current();s.pointer({type:"down",x:x,y:y});s.pointer({type:"up",x:x,y:y})};'
const PAGES = [
  { id: 'home-fresh', save: FRESH },
  { id: 'home-vet', save: VETERAN },
  { id: 'home-relay', save: VETERAN, run: '__app.openRelay()' },
  { id: 'tutorial', save: FRESH, run: '__app.openTutorial("checklist")' },
  // 关卡页：新玩家（只开了第 1 关）、打到第 24 关（前面有星星）
  { id: 'levels-fresh', save: Object.assign({}, FRESH, { tutorialDone: true, lastMode: 'checklist' }), run: '__app.openLevels("checklist")' },
  { id: 'levels-mid', save: Object.assign({}, ACH_SAVE, { clears: 23, clearsBy: { checklist: 23 }, levels: { checklist: Object.fromEntries(Array.from({ length: 23 }, (_, i) => [i, { stars: 1 + ((i * 7) % 3), best: 30 + i }])) } }), run: '__app.openLevels("checklist")' },
  { id: 'decor-empty', save: ACH_SAVE, run: '__app.openDecor()' },
  // 试摆 / 买下（点位按 390×844 的排版写的，只看 wx-390x844 那张）
  { id: 'decor-try', save: DECOR_RICH, run: DECOR_TAPS + 'setTimeout(function(){tap(148,595)},500);setTimeout(function(){tap(316,679)},800)', wait: 1900 },
  { id: 'decor-buy', save: DECOR_RICH, run: DECOR_TAPS + 'setTimeout(function(){tap(148,595)},500);setTimeout(function(){tap(316,679)},800);setTimeout(function(){tap(195,761)},1200)', wait: 2300 },
  ...['cozy', 'beach', 'candy'].map((st) => ({
    id: 'decor-set-' + st,
    save: Object.assign({}, ACH_SAVE, {
      levels: { checklist: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i, { stars: 3 }])) },
      decor: { spent: 0, own: DECOR_SLOTS.map((k) => k + ':' + st), on: Object.fromEntries(DECOR_SLOTS.map((k) => [k, st])) },
    }),
    run: '__app.openDecor()',
  })),
  { id: 'decor-some', save: Object.assign({}, ACH_SAVE, { levels: { checklist: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i, { stars: 3 }])) }, decor: { spent: 30, own: ['wall:cozy', 'floor:cozy', 'rug:beach', 'sofa:candy', 'table:cozy'], on: { wall: 'cozy', floor: 'cozy', rug: 'beach', sofa: 'candy', table: 'cozy' } } }), run: '__app.openDecor()' },
  { id: 'settings', save: VETERAN, run: '__app.openSettings("home")' },
  { id: 'boot', save: VETERAN, run: '__ui.setScene(function(){var s=__ui.createBootScene(__app); s.setProgress(0.6); return s})' },
  { id: 'r-win', result: { kind: 'win', elapsed: 23.4, nextTier: tier, replay } },
  { id: 'r-lose', result: { kind: 'lose', reason: 'mistake', elapsed: 60, found: 3, selectedMode: 'mismatch', replay } },
  { id: 'r-lose-rush', result: { kind: 'lose', reason: 'time', elapsed: 999.9, found: 12, selectedMode: 'rush', replay } },
  { id: 'r-relay-offer', result: { kind: 'relay-offer', elapsed: 31.2, selectedMode: 'relay', replay } },
  { id: 'r-rush', result: { kind: 'rush-done', elapsed: 59.9, found: 27, nextTier: require(path.join(root, 'js/game/difficulty.js')).getTier(18), replay } },
  { id: 'r-relay-done', result: { kind: 'relay-done', aTime: 123.4, bTime: 567.8, replay } },
  { id: 'pause', save: VETERAN, run: '__app.openPlay({phase:"formal",selectedMode:"mismatch",seat:"a",clears:3,variant:0})', key: 'Escape' },
  { id: 'home-ach', save: ACH_SAVE },
  { id: 'achievements', save: ACH_SAVE, run: '__app.openAchievements()' },
  { id: 'achievements-fresh', save: FRESH, run: '__app.openAchievements()' },
  { id: 'achievements-mid', save: ACH_SAVE, run: SCROLL(1500) },
  { id: 'achievements-all', save: ACH_ALL, run: SCROLL(2300) },
  { id: 'achievements-bottom', save: ACH_ALL, run: SCROLL(99999) },
  // 成就弹卡：wait 是开页后等多久再截（毫秒）。mid = 徽章正一个个盖下来；end = 收成卡片里的小胶囊
  { id: 'r-ach-mid', save: FRESH, run: ACH_WIN, wait: 4600 },
  { id: 'r-ach-end', save: FRESH, run: ACH_WIN, wait: 9000 },
  { id: 'r-ach-lose', save: Object.assign({}, ACH_SAVE, { collection: ITEM_IDS.slice(0, 24) }), run: ACH_LOSE, wait: 1500 },
]

// 想用别的 headless chrome：CHROME_EXE=/路径/chrome-headless-shell node tools/ui-shot.mjs ...
let exe = process.env.CHROME_EXE
if (!exe) {
  const cacheDir = path.join(os.homedir(), 'Library/Caches/ms-playwright')
  const shell = fs.readdirSync(cacheDir).filter((d) => d.startsWith('chromium_headless_shell')).sort().pop()
  exe = path.join(cacheDir, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')
}
const browser = await chromium.launch({ executablePath: exe })

function want(name) {
  return !filters.length || filters.some((f) => name.includes(f))
}

let count = 0
for (const vp of VIEWPORTS) {
  for (const pg of PAGES) {
    const name = pg.id + '__' + vp.id
    if (!want(name)) continue
    const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 2 })
    const logs = []
    page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()) })
    page.on('pageerror', (e) => logs.push('pageerror: ' + e.message))
    const save = pg.save || VETERAN
    await page.addInitScript((s) => {
      localStorage.setItem('zhaoyizhao-save-v3', JSON.stringify(s))
    }, save)
    if (vp.full) {
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          const st = document.createElement('style')
          st.textContent = '#stage{width:100vw!important;height:100vh!important;max-width:none!important;border-radius:0!important}'
          document.head.appendChild(st)
        })
      })
    }
    await page.goto(`http://127.0.0.1:${port}/preview.html`)
    await page.waitForFunction('window.__app && window.__app.images && Object.keys(window.__app.images).length > 0', null, { timeout: 20000 }).catch(() => logs.push('timeout'))
    await page.waitForFunction('window.__ui.current() && !window.__ui.current().isBoot', null, { timeout: 20000 }).catch(() => logs.push('boot 没结束'))
    // 铺满样式是 DOMContentLoaded 才加的，游戏脚本已按旧舞台量过尺寸，补一次 resize 让它重新量
    if (vp.full) await page.evaluate(() => window.dispatchEvent(new Event('resize')))
    if (vp.safe) await page.evaluate((s) => { window.__app.platform.safe = Object.assign({ left: 0, right: 0 }, s) }, vp.safe)
    if (pg.run) await page.evaluate(pg.run)
    if (pg.result) await page.evaluate((p) => window.__app.openResult(p), pg.result)
    if (pg.key) {
      await page.waitForTimeout(600)
      await page.keyboard.press(pg.key)
    }
    await page.waitForTimeout(pg.wait || 1500)
    const file = path.join(outDir, name + '.png')
    await page.screenshot({ path: file })
    count += 1
    if (logs.length) console.log(name, logs.slice(0, 5).join(' | '))
    await page.close()
  }
}
console.log('saved', count, 'shots to', outDir)
await browser.close()
server.close()
