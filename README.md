# torras-woodblock

一只住在桌面角落的木鱼。你每敲一下键盘，它就替你敲一下木鱼、念一句佛，顺便把今天的敲击数记下来 —— 到了零点，一切归零，重新开始。

极简、无边框、透明窗口，只占屏幕右下角一小块；不抢焦点、不进任务栏。

![preview](docs/preview.gif)

## 功能

- **全局键盘监听**：在任何窗口打字都会计入，不需要把焦点切到它身上
- **敲击动效**：木槌抬起 → 加速下击 → 命中时木鱼被压扁、荡出声波环、飘出光点
- **实时计数**：计数胶囊就在木鱼下方，命中时数字弹一下
- **按日归档**：数据按 `YYYY-MM-DD` 分桶存本地，**每天 00:00 自动归零**，零点后第一下从 1 开始
- **历史记录**：点计数胶囊向上展开最近 7 天的柱状对照 + 累计总数
- **随手挪**：按住拖动换位置，位置不保存（下次启动回右下角）
- **右键菜单**：展开历史 / 置顶 / 退出

## 快速开始

需要 Node.js 18+（开发时用的是 22）和 Windows / macOS 桌面环境。

```bash
git clone https://github.com/<your-name>/torras-woodblock.git
cd torras-woodblock
npm install
npm start
```

国内网络如果卡在下载 Electron 二进制，可以走镜像：

```bash
# Windows PowerShell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
$env:npm_config_registry="https://registry.npmmirror.com"
npm install
```

> `uiohook-napi` 是原生模块，首次安装会为当前 Electron 版本下载预编译包；Windows 上若报 MSBuild 相关错误，装一下 VS Build Tools 的 C++ 工作负载即可。

## 使用

| 操作 | 效果 |
| --- | --- |
| 敲键盘 | 木鱼被敲一下，计数 +1 |
| 单击木鱼 | 手动敲一下（不碰键盘也想敲的时候） |
| 按住拖动 | 换位置 |
| 点数字胶囊 | 展开 / 收起最近 7 天历史 |
| 右键 | 菜单：历史 / 置顶 / 退出 |

连续快打时每 120ms 内同一按键只算一次，按住不放不会滚成一长串数字。

## 数据存在哪

Electron 的 `userData` 目录下的 `counts.json`：

- Windows: `%APPDATA%\torras-woodblock\counts.json`
- macOS: `~/Library/Application Support/torras-woodblock/counts.json`

结构非常简单，随时可以手改：

```json
{ "records": { "2026-12-03": 3120, "2026-12-04": 198 } }
```

写入用「临时文件 + rename」的原子写法，进程被强杀也不会写出半个 JSON。

## 动效是怎么做的

木鱼、木槌和底板是三层透明底的渲染图（`src/renderer/assets/`）：底板就是图拉斯手机壳的磁吸环区域（银色金属环 + 白色背板），木鱼坐在环里，木槌从右下方斜插进来。没有用 WebGL —— 试过手写 shader，做不出这种「产品照」的质感，就换成了更笨但更稳的做法：**图层 + CSS 变换**。

一条 520ms 的时间轴，三个元素各自跑自己的关键帧：

| 时间 | 木槌 | 木鱼 | 投影 |
| --- | --- | --- | --- |
| 0–110ms | 抬槌蓄力（30° → 41°） | 静止 | 静止 |
| 110–180ms | 加速下击（41° → 21°） | 静止 | 静止 |
| 180ms | **命中** | 压扁 `scale(1.055, .905)` | 压扁变重 |
| 180–290ms | 过冲回弹（21° → 27°） | 弹回、轻微过冲 | 回弹 |
| 290–520ms | 停稳归位 | 静止 | 静止 |

另外命中瞬间会在 canvas 上补一圈声波椭圆 + 几颗橙色光点，命中点用木鱼元素的 `getBoundingClientRect()` 实时算，所以窗口缩放也不会错位。

连击时不是叠加动画，而是把同一条 `Animation` 的 `currentTime` 归零重放 —— 快速打字下不会抖。

## 目录结构

```
src/
  main.js              主进程：窗口、全局键盘监听、IPC、零点刷新、右键菜单
  store.js             计数持久化（按日分桶，原子写）
  preload.js           contextBridge 暴露 window.pet
  renderer/
    index.html         240px 宽的透明窗口布局
    pet.js             动画时间轴、命中特效、计数/历史渲染、拖动判定
    assets/            case.png / muyu.png / mallet.png（透明底渲染图）
docs/preview.gif       上面那张动图
```

## 开发调试

```bash
npm run dev                        # 打开 DevTools，打印窗口 bounds
npx electron . --capture           # 2.5s 后把窗口截图存到 capture.png（透明底）
npx electron . --pose=200          # 把动画定格在第 200ms 再截图，用来调关键帧
npx electron . --capture --pose=0,110,200   # 一次截多帧
```

> `--capture` 会自动关掉硬件加速，否则 `capturePage()` 会漏掉 `will-change` / `filter` 提升过的图层。这个坑踩过。

## Roadmap

- [ ] 敲击音效（木鱼声 + 静音开关）
- [ ] 快捷键手动静音 / 暂停计数
- [ ] 周报 / 月报视图，导出 CSV
- [ ] 打包成安装包（electron-builder）
- [ ] 木鱼皮肤切换

## License

[MIT](LICENSE)

---

非官方作品。木鱼形象取自 TORRAS 手机壳上那枚木质木鱼的设计，仅供个人使用与学习交流，与 TORRAS 官方无关。字体、图标如涉及第三方版权，请自行替换。
