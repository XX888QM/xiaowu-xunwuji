# Xiaowu Xunwuji (小屋寻物记)

[简体中文](README.md) | English

A 3D hidden-object mini game for WeChat. Drag and zoom around a clay-style cottage and find the misplaced items on your list. Written in plain JavaScript with three.js, without a game engine.

To play it, search for “小屋寻物记” in WeChat. The game itself is in Chinese only.

![Screenshot](images/share/default.jpg)

## Game modes

- **Checklist**: 200 main levels. Finish them to pick any house and keep playing.
- **Daily challenge**: everyone gets the same level each day, and you can compare times with WeChat friends.
- **Relay**: split one list with a friend, and each of you finds half of it.
- **Uninvited guests**: read riddles to find rare visitors and items left in the wrong room.
- **My cottage**: spend the stars you earn on decorating your own living room.

There are six houses (cozy cottage, beach house, forest cabin, city apartment, snowy mountain lodge and candy house), each with its own music.

## Running it

In WeChat, you need [WeChat DevTools](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html):

1. Replace `appid` in `project.config.json` with your own.
2. Open WeChat DevTools and import the project root as a mini game.

In a browser, you need Node.js:

```bash
npm --prefix tools ci
node tools/build.mjs offline
```

Then open `dist/小屋寻物记.html` in your browser.

To run the tests:

```bash
node --test js/*.test.js js/game/*.test.js js/world/*.test.js js/scenes/*.test.js
```

## Layout

| Path | Contents |
|---|---|
| `game.js`, `js/main.js` | Entry point and main loop |
| `js/scenes/` | Screens |
| `js/game/` | Game rules, levels and saves |
| `js/world/` | Houses, item models and 3D rendering |
| `open-data/` | Friend ranking (WeChat open data context) |
| `images/`, `audio/` | Images and sound |
| `tools/` | Build, check and asset scripts |

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for design details and conventions (in Chinese).

## License

Required Notice: Copyright (c) 2026 XX888QM (https://github.com/XX888QM/xiaowu-xunwuji)

The source is available, but commercial use is not allowed. The code, images and audio are licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE): you may use, change and share them for noncommercial purposes, and copies must include the license and the notice above.

`js/world/vendor-three.js` comes from [three.js](https://github.com/mrdoob/three.js) and is used under the MIT License; see [docs/three-LICENSE.txt](docs/three-LICENSE.txt).

The name “小屋寻物记” and the game icon are not covered by the license. If you publish your own version, use your own name, icon and AppID.
