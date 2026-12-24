# 小屋寻物记

游戏名「小屋寻物记」（2026-11 由「找一找」改名）。项目目录、`project.config.json` 的 projectname 和存档键前缀 `zhaoyizhao-` 还用旧名，改了会丢玩家存档，别动。

在 3D 黏土小屋里拖动、缩放，按清单寻物，或和朋友接力。主线 200 关。通关后可以选房子、换清单、重玩自由局，收集六枚旅行纪念章。

- 微信由 `game.js` 启动 `js/main.js`。场景在 `js/scenes/`，房屋、模型与渲染在 `js/world/`，玩法和存档在 `js/game/`。微信直接使用随项目提供的 `js/world/vendor-three.js`。
- `js/game/round-spec.js` 统一确定开局、预热、重试和分享参数。明确选房与同局挑战保持房号和种子，没有房号的老分享沿用原规则。局内由 `js/scenes/play.js` 协调，拾取、计时和连找在 `js/game/round-state.js`，结算在 `js/game/settle.js`。手势、相机、收纳盒、教程和画面在 `js/scenes/play/`。
- 主线地图只统计前 200 关的星星，称号、收纳盒和装修仍按原来的总星数或可花余额计算。只有 `clearsBy.checklist >= 200` 才开放自由寻物。沿用原存档键及 `levels.checklist` 连续编号，索引 199 是主线末关，200 是自由第 1 局，209 是自由第 10 局。重玩保留最高星数和最快用时，已开宝箱不重复奖励。
- `js/scenes/free.js` 负责自由选房和历史记录。首次完成一局时，记录实际使用的 `house` 和 `seed`。过往成绩如缺少布局，保留成绩，重玩时重新布置，完成后补录。好友进度超前的自由局不推进、不记星、不提前开箱。
- 在自己的自由局按图示顺序各找一件，再找齐整张清单，就能收下该屋纪念章。中途可找其他物品，不达成也照常通关。每栋的章单存于 `zhaoyizhao-stamp-<house>`，不折算星星。`js/game/souvenirs.js` 管理顺序和回执，`js/scenes/passport.js` 展示旅行册。
- 首页主按钮和 200 关地图走清单主线。双人接力（`app.openRelay`）和不速之客（`app.openMismatch`）各自记关数，不会跳过主线。完成或跳过教程后，可以从首页或图鉴进入不速之客。点问号盒读谜语，到屋里找出 12 种稀客和放错房间的物品。自主开局优先抽还没收集到的稀客，重玩和好友挑战按同一个种子还原。
- 清单和接力中，点收纳盒看房间线索，再点可换同类物品的线索。点“全屋”可直接选房间，黄底指向线索所在房间，绿勾标记已经找齐的房间。谜语不会标出稀客位置。读线索和看地图不耗提示，不影响星星。线索在 `js/game/clues.js`，全屋路牌在 `js/scenes/room-map.js`。
- 今日难题（存档和链接里仍叫 `daily`）：同一天所有人同一颗种子、同一栋房子、同一难度（`progress.js` 的 `DAILY_CLEARS`），没有自动提示。当天房子记在 `daily.house`，不同日期、难度或房子的挑战只算练习，仍能和好友比用时。旧难度留下的用时不带进新成绩，连续天数保留。
- 好友排名：`js/rank.js`（主域）只在玩家同意 `scope.WxFriendInteraction` 后，用 `wx.setUserCloudStorage` 存当天日期和最快用时；`open-data/`（开放数据域）读好友成绩并画榜单，主域拿不到头像和昵称。共享画布用 `screenCanvas` 模式，离开今日难题页就移出屏幕。微信版本不支持时页面只提示升级。
- 装修小屋（“我的小屋”）：过关拿的星星可以花，布置一间自己的客厅——8 个位置（墙纸、地板、地毯、沙发、茶几、落地灯、绿植、挂画）× 3 种风格（温馨原木 / 海边清新 / 甜品糖果）。规则和价钱是纯函数 `js/game/decor.js`（能花的 = 累计星星 + 宝箱 × 2 − 已花；称号、收纳盒皮肤照旧按累计星星算），存档 `decor = { spent, own, on, chests }`；界面 `js/scenes/decor.js`（点没买的先试摆，再买；买过的点一下换上；“整套换上”一次把 8 样换成同一个风格，没买的一起买，`decor.buySet`）；3D 是单独一间房 `js/world/decor-room.js`（家具积木 `js/world/decor/pieces-a.js`、`pieces-b.js`，`room3d.paint` 的 `custom` 选项画它）。首页卡片右上方是入口（有买得起的新家具打红点）。**晒小屋**：3D 窗口右下角的按钮，`captureShareImage` 把刚画好的客厅（`room3d.snapshot()`）拍成 750×600（5:4）的 jpg 当分享封面（只在微信里能拍，靠 `toTempFilePathSync`；网页或出错就回退默认分享图），标题 `shareTitle` 按布置进度写；右上角转发的默认文案也跟着布置进度走。调试：`?scene=decor`。
- 找到物品后，`js/scenes/play/feedback.js` 触发立体物品弹起，`js/scenes/play/crates.js` 把贴纸沿弧线送入对应的收纳盒。连找提示和实际判定共用前台计时。
- 关卡页（`scenes/levels.js`）：每 10 关一段（段头写关数范围和这一段的星星），每段 2 排 × 5 个，格子带那关房子的代表色（`HOUSE_TINTS`，顺序要和 `houses/index.js` 的 ORDER 一致）。
- 音效（`tools/make_audio.py`）：合成完走 `finish()`——结尾 12 毫秒淡出，响度按用途拉齐（`LOUDNESS`：奖励类最响，点按 / 开盖这类界面音轻一些）。
- 每栋小屋一首循环配乐。同屋沿用当前播放进度，换屋时上一首淡出 0.4 秒，讲解期间降低背景音量。温馨小屋用主包的 `audio/bgm.mp3`，另五首在音乐分包 `audio/house/<id>.mp3`。分包未就绪时先用温馨小屋的音乐。原有音乐、音效开关的存储键保持不变。
- 从原曲重做循环可运行 `python3 -B tools/prepare_bgm.py 原曲.wav 新文件.mp3 --bpm 96`，需要 NumPy、ffmpeg 和 ffprobe。六屋按 `classic / beach / forest / city / snow / sweet` 顺序，参考拍速依次为 96、100、92、88、84、108。脚本会实测拍速、取整句、交叉淡化，校验编码后时长和电平。输出为 44.1 kHz、单声道、64 kbps。试听通过后再替换对应文件。可用 `python3 -B tools/music_loop.py` 自检切点。
- 菜单摆件和旅行章分别在 `images/menu/`、`images/souvenirs/`。用 Blender 后台从 `tools/make_menu_art.py` 和 `tools/make_souvenirs.py` 生成，按各自文件头的命令在独立空目录渲染、导出。现有图片可直接使用，游戏启动不依赖 Blender。
- 普通清单开场短句由 `js/game/story.js` 按种子选取。自由局有待收集的纪念章时，开场先显示该屋的三步顺序。
- 彩蛋宝箱：正式关每 10 关的大关里藏一个宝箱（`level.js` 留位置、`models/index.js` 的 `BONUS.chest`），不在清单上，点到就开，多 2 颗能花的星星，每关只算一次（`save.openChest`）；开过以后重玩不再摆，屋里别的东西位置不变。网页预览里按 `c` 把镜头对准宝箱。
- 成就：定义和判定是纯函数（`js/game/achievements.js`，分组、徽章颜色形状、每个成就的目标数都在这里）；存档 `ach = { got: {id: 解锁时间 ms，补算的是 0}, houses: [过过关的房子], seen: 成就页上次看时解锁了几个 }`。过关（`addClear`）、今日难题（`recordDaily`）、收图鉴（`collect`，输了也算）、教程完成（`markTutorial`）时在写存档前判定，这局新解锁的放进 `last.newAchievements`，结算页弹卡庆祝；读存档时进度已够但没记上的（老存档、新加的成就）静默补记，不弹。只给徽章不给道具，不做和分享挂钩的成就。首页星星胶囊旁边是成就入口（有没看过的新解锁打红点）。
- 房子：`js/world/houses/`。所有房子共用一副骨架（`house.js`：后墙 4 间、左墙 2 间、中间大厅，7 个房间槽位位置固定），每栋自己给 7 个房间文件（文件名就是槽位名：kitchen/living/study/bath/bedroom/kids/hall）、外壳颜色、天空三色和屋外风景，主包只带第一栋（`houses/classic.js`），其余几栋放在微信分包 `houses`（`js/world/houses/extra/<id>/`，入口 `extra/game.js` 负责登记；`game.json` 的 subpackages 配置），启动时后台下载，开关卡前没下完会先等。新加一栋：建 `extra/<id>/`、在 `extra/game.js` 和 `houses/index.js` 的 ORDER 里各加一行。主线前 12 关按 ORDER 轮流用，之后每走完一轮把起点挪一栋（`houseIndex`）。教程固定第一栋，今日难题按日期选房。普通开局分包下载失败可用第一栋，今日难题、好友比时和双人接力须加载对应的房子，失败时留在说明页重试。新分享带 `house`，老链接按原来的顺序还原。屋外风景积木在 `js/world/scenery.js`。
- 3D 物品摆放：位置表里每个位置还有四周的空（`clear`：后/前/左/右，量到墙、家具和台面边）。`room3d.prepViews` 用 `models/index.js` 的 `fitItem` 按这个定朝向（朝镜头摆不下就正面朝前或侧过来）和大小上限（`item.fit`），所以不戳墙、不伸出台面；`level.js` 的 `fitSpan` 让要找的东西只放在能显得 ≥ 0.27 米的位置。房间文件里写高了的位置点会自动落到下面的面上，下面全是空的不进表。物品的墨线比家具细（`kit.bake(g, { item: true })`）。查摆放：`node tools/item-placement.mjs`（悬空 / 戳进家具 / 大小）。
- 3D 物品：`js/world/models/`（每件一个积木函数，单位米、底面 y=0）。游戏里的大小由 `view.js` 的 `itemScale` 定：关卡缩放 × 大小档 × `MODEL_BOOST`（1.25，放大后最大 `MAX_SPAN` 0.46 米），放大部分按位置的头顶空间 `head` 和离邻位距离 `gap`（`house.js` 的 `collectSpots` 算）封顶。画面不够清楚的兜底：画布没有多重采样时 `view.js` 改画进 4 倍采样的离屏图再贴上（网页预览 `?msaa=1|0` 强制开关）；3D 图贴到屏幕时按物理像素 1:1 对齐（`room3d.paint`）。
- 前 6 个正式关卡连续 12 秒、其他关卡连续 18 秒没找到东西时，自动闪 3 秒橙圈。优先提示手选线索，再考虑集章的当前目标，最后按可见性选择。逛地图、拖动和切换镜头时暂缓自动提示。自动提醒不扣星。手动点“看一眼”会影响三星，同一个提示亮着时重复点击只拉近，不重复扣次。
- 不卡的几条规矩（手机上算得慢，这些都是踩过的坑）：
  - 物品位置和那几个“看不看得清”的数是**提前量好的表**（`js/world/houses/classic-spots.js`、`houses/extra/<id>/spots.js`，每件物品模型的长宽高 `js/world/models/dims.js`），运行时 `collectSpots` / `dimsOf` / `isLong` 只读表。**改了房间文件、物品模型或量法，跑 `node tools/build-spots.mjs` 重新生成**（`world.test.js`、`models.test.js` 会查表是不是最新的）。
  - 建房子、搭物品模型都拆成小步（`room3d.prepWork(platform, houseId, 预算毫秒)`）：`house.js` 的 `planHouse` 把一栋房子拆成外壳、屋外、每个房间各一步，每步建完不上屏地画一帧（网格传到显卡）；物品模型一件一步（`view.warm`：搭好模板再单独画一次，也是为了提前传到显卡）；最后 `view.prime` 按正式画面的画法带一件物品画一帧（着色器提前编译）。
  - 什么时候干：启动时加载画面后面（`main.js` 的 `bootJob`）、首页闲着时、结算页显示 1.6 秒以后（`app.prepareNext` / `app.prepStep`），都是一帧干几毫秒，提前把下一关的房子和物品备好。
  - 点“开始 / 下一关”时（`openPlay`）：先干 24 毫秒，备好了就直接进；没备好就盖一张**会动的加载卡片**（`drawLoading`：三颗跳动的小点 + 进度条，至少亮 0.35 秒），一帧干 12 毫秒，干完再进关。所以不会出现“点了没反应卡半天”。
  - 进“我的小屋”时原来那栋房子留着不拆（`view.js` 的 `stash`），回首页直接放回去。游戏里的 3D 视图开始是空的（`lazyHouse`）。
  - 手机画不动时（拖动掉帧）：`room3d.paint` 里的 `dyn`——镜头在动的帧按 `dyn.k`（1 / 0.85 / 0.7 / 0.55）只画画布左下角那一块再放大贴上（`view.render(…, k)`，画布大小不变），停下 0.14 秒补一帧高清；`trackSpeed` 量连续在动的帧间隔，慢了降档、快了过一阵再升，档位记在本地（`zhaoyizhao-dynk`）。网页预览 `?dyn=0~3` 固定档位。
  - 物品模型的段数打七五折（`models/index.js` 的 `ITEM_DETAIL` + `kit.withDetail`，三角形少 27%）；镜头拉到看全屋那么远（`dist > 26`）不画物品墨线。
- 难度（`js/game/plan.js`，老板要求开头好找、整体别太难）：前 3 关屋里只有 24～36 件、点错不扣分、要找的只放在一眼能看到的位置（`level.js` 的 `EASY_UNTIL`）；之后慢慢加，屋里最多 110 件（`MAX_TOTAL`）、物品大小最低 0.88、要找的最多 24 个（大关 28 个）。“看一眼”每关 `2 + 要找的个数 / 8` 次；卡住 12 秒（前 6 关）/ 18 秒自动闪一件。
- 教程录音位于 `audio/voice/<key>.mp3`。文件名与 `js/game/tutorial.js` 中的文字编号对应，播放时降低音乐音量，关闭音效也会停止讲解。
- 在根目录运行 `npm --prefix tools ci` 安装工具依赖。`node tools/build.mjs preview` 生成网页预览包，使用静态服务打开 `preview.html`。运行 `node tools/build.mjs offline` 生成带普通浏览器存储的 `dist/小屋寻物记.html`。`node tools/build.mjs demo` 生成 `dist/自由寻物-体验存档.html`，仅用临时内存样本，刷新后回到刚完成第 200 关。两份均包含全部房子、图片和音频，离线文件不支持对外分享。
- 运行 `node tools/item-visibility.mjs --free` 检查当天自由局前 11 局的六栋房子和各自换过一次的清单，共 132 局。普通全量抽查命令见下方。
- 网页调试可用 `?play=checklist|mismatch|relay|daily|tutorial&clears=N&seed=N&house=<房子 id>`、`?scene=collection`、`?scene=levels`、`?scene=achievements`、`?quality=low|high`；关卡里按 `n` 直接收齐过关、`l` 触发失败。
- 运行 `node --test js/*.test.js js/game/*.test.js js/world/*.test.js js/scenes/*.test.js`，再跑 `node js/fx.js`（特效/布局/音频自检）。房间自检 `node tools/room-check.mjs <房间> [房子 id]`；物品位置会不会被家具挡住 `node tools/spot-visibility.mjs [--house <id>]`（不给就查所有房子）（立着和平躺两种姿势都查，< 0.5 不合格；平躺放不下的位置在房间文件里加 `stand: true`）；摆上真 3D 模型后要找的东西看不看得见（算上容器边沿和别的物品）`node tools/item-visibility.mjs --levels 200`。该命令按清单、不速之客、接力各取 200 局，从提示镜头抽样模型顶点，低于 0.6 会报出位置。`house.js` 的 `liftSpot` 把位置点对齐实际承托面，底下被遮挡的点记为 `low`。还给每个位置量 `show`（放一件东西能露出多少，算上两面墙）和 `showLong`（细长的东西顺着墙摆时）；`level.js` 只把要找的东西放在 `show ≥ 0.9` 的位置，身边 0.55 米内和它与镜头之间不摆别的东西（`crowds`），摆不下的杂物宁可少摆。细长的东西（`models/index.js` 的 `isLong`）在窗台、架子上顺着墙摆（`item.face`）。网页预览里关卡中按 `f` 依次把镜头对准还没找到的目标。
- 截图/画图工具在 `tools/`：`shot.mjs`（房间/整栋，`house=<id>`）、`play-shot.mjs`（游戏内）、`ui-shot.mjs`（各页面×各尺寸，含成就页和结算页成就弹卡 `r-ach-*`）、`make_items.mjs`（物品贴纸 SVG→PNG）。新画或改了贴纸后跑 `python3 tools/normalize_items.py [id …]`（裁边贴底、压到 256×256/256 色，并更新 `js/world/sticker-box.js`）。音效/背景音乐 `python3 tools/make_audio.py`；分享图 `python3 tools/make_share.py`（房子或贴纸改了要重跑）。
- 上传微信前，核实项目版本与“关于”页一致。只使用正式游戏资源，排除本地工具、素材底稿和测试文件。
- 没入库的：`images/raw`、`audio/raw`（原始素材）、`dist/`（构建产物）、`tools/node_modules`。
