// node tools/build.mjs        → 重建 three 子集 + 预览包
// node tools/build.mjs vendor → 只重建 three 子集（改了 three-entry.mjs 才需要）
// node tools/build.mjs offline → 把音频、贴纸、房子和程序打成一个可直接打开的 HTML
// node tools/build.mjs demo    → 只用内存的通关样本，直接体验自由寻物
// 微信里直接 require('./js/main.js')；three 子集提交在 js/world/vendor-three.js，不依赖 node_modules。
import { build } from 'esbuild'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const only = process.argv[2]

if (only === 'offline' || only === 'demo') {
  const require = createRequire(import.meta.url)
  const { ITEMS } = require('../js/game/items')
  const { manifest } = require('../js/menu-art')
  const { FILES, VOICE, HOUSE_BGM } = require('../js/audio')
  const demo = only === 'demo'
  const trial = {}
  if (demo) {
    const { LEVEL_COUNT } = require('../js/game/plan')
    // 只在本次网页打开期间保留进度，不访问浏览器存储。游戏和正常试玩包都没有预置存档。
    trial.define = { localStorage: 'trialStorage' }
    trial.banner = { js: `(() => {
      const levels = {}
      for (let i = 0; i < ${LEVEL_COUNT}; i++) levels[i] = { stars: 1 + (i % 3), best: 42 + i % 25 }
      const sample = { clears: ${LEVEL_COUNT}, clearsBy: { checklist: ${LEVEL_COUNT} }, levels: { checklist: levels }, tutorialDone: true }
      const memory = new Map([['zhaoyizhao-save-v3', JSON.stringify(sample)]])
      const trialStorage = { getItem: key => memory.get(key), setItem: (key, value) => memory.set(key, value) };` }
    trial.footer = { js: '})()' }
  }
  const paths = ITEMS.concat(manifest()).map(item => item.src).concat(Object.values(FILES), Object.values(VOICE), Object.values(HOUSE_BGM))
  paths.push('js/adventure/prizes.png')
  const assets = {}
  for (const file of paths) {
    const mime = file.endsWith('.mp3') ? 'audio/mpeg' : 'image/png'
    assets[file] = 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, file)).toString('base64')
  }
  const { outputFiles } = await build({
    ...trial,
    stdin: {
      resolveDir: root,
      contents: `
        const files = ${JSON.stringify(assets)}
        const { ITEMS } = require('./js/game/items')
        const { manifest } = require('./js/menu-art')
        const { FILES, VOICE, HOUSE_BGM } = require('./js/audio')
        for (const item of ITEMS.concat(manifest())) item.src = files[item.src]
        for (const group of [FILES, VOICE, HOUSE_BGM]) {
          for (const key of Object.keys(group)) group[key] = files[group[key]]
        }
        const { art } = require('./js/adventure/game')
        art.src = files[art.src]
        require('./js/main')
      `,
    },
    bundle: true, format: 'iife', target: 'es2018', minify: true, write: false,
  })
  let html = fs.readFileSync(path.join(root, 'preview.html'), 'utf8')
  if (demo) {
    if (outputFiles[0].text.includes('localStorage')) throw new Error('体验包不能访问浏览器存档')
    html = html.replace('<title>小屋寻物记</title>', '<title>自由寻物试玩 · 刷新后重置</title>')
      .replace('在这里开启你的寻物旅程', '体验存档 · 刷新后重置')
  }
  html = html.replace(/src="(images\/(?:menu|souvenirs)\/[a-z]+\.png)"/g, (_, file) => {
    if (!assets[file]) throw new Error('缺少展示图 ' + file)
    return 'src="' + assets[file] + '"'
  })
  // 图标许可随打包器的保留注释输出；三维库在裁剪子集时已移除注释，单独补回。
  const license = fs.readFileSync(path.join(root, 'tools/node_modules/three/LICENSE'), 'utf8')
  const page = html.replace(/<script src="dist\/preview\.js[^"]*"><\/script>/,
    () => `<!--\n${license}\n-->\n  <script>${outputFiles[0].text}</script>`)
  if (page === html) throw new Error('预览入口未找到')
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true })
  fs.writeFileSync(path.join(root, 'dist', demo ? '自由寻物-体验存档.html' : '小屋寻物记.html'), page)
}

if (!only || only === 'vendor') {
  await build({
    entryPoints: [path.join(root, 'tools/three-entry.mjs')],
    outfile: path.join(root, 'js/world/vendor-three.js'),
    bundle: true,
    format: 'cjs',
    minify: true,
    target: 'es2018',
    legalComments: 'none',
    logLevel: 'info',
  })
}

if (!only || only === 'preview' || only === 'dev') {
  const common = { bundle: true, format: 'iife', target: 'es2018', logLevel: 'info', sourcemap: false }
  if (only !== 'dev') {
    await build({
      ...common,
      entryPoints: [path.join(root, 'js/main.js')],
      outfile: path.join(root, 'dist/preview.js'),
    })
  }
  await build({
    ...common,
    entryPoints: [path.join(root, 'js/world/dev.js')],
    outfile: path.join(root, 'dist/world-dev.js'),
  })
}
