# 小屋寻物记

简体中文 | [English](README.en.md)

一款 3D 找东西的微信小游戏。拖动、缩放一栋黏土风格的小屋，按清单把乱放的东西找出来。用原生 JavaScript 和 three.js 写成，没有用游戏引擎。

想直接玩：微信搜“小屋寻物记”。

![游戏画面](images/share/default.jpg)

## 玩法

- **清单寻物**：主线 200 关，通关后可以自由选房子接着玩。
- **今日难题**：每天所有人玩同一关，和微信好友比谁更快。
- **双人接力**：一张清单分两半，和朋友各找一半。
- **不速之客**：读谜语，找出混进屋里的稀客和放错房间的东西。
- **我的小屋**：用过关拿到的星星布置自己的客厅。

一共六栋房子：温馨小屋、海边小屋、森林木屋、城市公寓、雪山小屋和甜品童话屋，每栋都有自己的配乐。

## 运行

在微信里跑，需要[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)：

1. 把 `project.config.json` 里的 `appid` 换成你自己的。
2. 打开微信开发者工具，从“小游戏”分类导入项目根目录。

在浏览器里跑，需要 Node.js：

```bash
npm --prefix tools ci
node tools/build.mjs offline
```

然后用浏览器打开 `dist/小屋寻物记.html`。

跑测试：

```bash
node --test js/*.test.js js/game/*.test.js js/world/*.test.js js/scenes/*.test.js
```

## 目录

| 位置 | 内容 |
|---|---|
| `game.js`、`js/main.js` | 入口和主循环 |
| `js/scenes/` | 各个页面 |
| `js/game/` | 玩法、关卡和存档 |
| `js/world/` | 房子、物品模型和 3D 渲染 |
| `open-data/` | 好友排名（微信开放数据域） |
| `images/`、`audio/` | 图片和声音 |
| `tools/` | 构建、检查和素材脚本 |

更细的设计和约定见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 许可证

Required Notice: Copyright (c) 2026 XX888QM (https://github.com/XX888QM/xiaowu-xunwuji)

源代码公开，禁止商用。代码、图片和声音使用 [PolyForm Noncommercial 1.0.0 许可证](LICENSE)：可以为非商业目的使用、修改和分发，不得用于商业用途；分发时须附上许可证和上面的版权声明。

`js/world/vendor-three.js` 来自 [three.js](https://github.com/mrdoob/three.js)，按 MIT 许可证使用，原文见 [docs/three-LICENSE.txt](docs/three-LICENSE.txt)。

“小屋寻物记”的名称和图标不在授权范围内。发布自己的版本时，请换成自己的名称、图标和 AppID。
