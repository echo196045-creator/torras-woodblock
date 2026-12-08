'use strict';

const { app, BrowserWindow, ipcMain, Menu, screen, shell, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const store = require('./store');
const { SKINS } = require('./skins');

const W = 240;
const H_PET = 268;
const H_HISTORY = 486;

let win = null;
let historyOpen = false;
let keyHookReady = false;

/* 截图调试时关掉硬件合成，否则 capturePage 会漏掉分层（will-change/filter）的元素 */
if (process.argv.includes('--capture')) app.disableHardwareAcceleration();

/* ---------------------------------------------------------
   窗口
   --------------------------------------------------------- */
function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const x = workArea.x + workArea.width - W - 48;
  const y = workArea.y + workArea.height - H_PET - 48;

  win = new BrowserWindow({
    width: W,
    height: H_PET,
    x,
    y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    title: 'TORRAS Woodblock',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  // 'screen-saver' 让桌宠悬浮在其他窗口之上
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.once('ready-to-show', () => {
    win.show();
    if (process.argv.includes('--dev')) {
      console.log('[win] bounds', win.getBounds(), 'scale', screen.getPrimaryDisplay().scaleFactor);
      win.webContents.openDevTools({ mode: 'detach' });
    }
  });
  win.webContents.on('console-message', (_e, level, message) => {
    console.log('[renderer]', level, message);
  });
  win.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error('[win] load failed', code, desc);
  });

  /* 调试：把窗口内容截成 PNG（透明底），便于检查渲染
     --capture            截当前画面
     --capture --pose=190 先把动画定格到 190ms 再截图 */
  if (process.argv.includes('--probe')) {
    setTimeout(async () => {
      const out = await win.webContents.executeJavaScript(`(() => {
        const f = document.getElementById('fish');
        const m = document.getElementById('mallet');
        const r = f.getBoundingClientRect();
        return JSON.stringify({
          fishComplete: f.complete, fishW: f.naturalWidth, fishH: f.naturalHeight,
          rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
          malletW: m.naturalWidth, poseFn: typeof window.__pose,
          count: document.getElementById('count').textContent
        });
      })()`);
      console.log('[probe]', out);
    }, 2000);
  }
  if (process.argv.includes('--capture')) {
    const poseArg = process.argv.find((a) => a.startsWith('--pose='));
    const poses = poseArg ? poseArg.split('=')[1].split(',').map(Number) : [null];
    setTimeout(async () => {
      try {
        for (const pose of poses) {
          if (pose !== null) {
            await win.webContents.executeJavaScript(`window.__pose(${pose})`);
            await new Promise((r) => setTimeout(r, 150));
          }
          const img = await win.webContents.capturePage();
          const out = pose !== null ? `capture-${pose}.png` : 'capture.png';
          require('fs').writeFileSync(path.join(process.cwd(), out), img.toPNG());
          console.log('[capture] saved', out);
        }
      } catch (err) {
        console.error('[capture] failed', err);
      }
    }, 2500);
  }
  win.on('closed', () => { win = null; });
}

/* ---------------------------------------------------------
   核心：一次敲击
   --------------------------------------------------------- */
function tap(source = 'key') {
  const count = store.inc();
  if (win && !win.isDestroyed()) {
    win.webContents.send('tap', { count, day: store.dayKey(), source });
  }
  return count;
}

/* ---------------------------------------------------------
   全局键盘监听
   --------------------------------------------------------- */
const lastByKey = new Map();
const REPEAT_WINDOW_MS = 120;

function startKeyHook() {
  let uIOhook;
  try {
    ({ uIOhook } = require('uiohook-napi'));
  } catch (err) {
    console.warn('[keys] uiohook-napi 加载失败，全局监听不可用：', err.message);
    return;
  }

  uIOhook.on('keydown', (e) => {
    const now = Date.now();
    const prev = lastByKey.get(e.keycode) || 0;
    lastByKey.set(e.keycode, now);
    if (now - prev < REPEAT_WINDOW_MS) return; // 过滤长按产生的自动重复
    tap('key');
  });

  try {
    uIOhook.start();
    keyHookReady = true;
  } catch (err) {
    console.warn('[keys] 启动全局监听失败：', err.message);
  }
}

/* ---------------------------------------------------------
   零点归零：计数按日期分桶，这里只负责到点刷新界面
   --------------------------------------------------------- */
let midnightTimer = null;
function scheduleMidnight() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2, 0);
  midnightTimer = setTimeout(() => {
    if (win && !win.isDestroyed()) win.webContents.send('state', store.snapshot());
    scheduleMidnight();
  }, next - now);
}

/* ---------------------------------------------------------
   IPC
   --------------------------------------------------------- */
ipcMain.handle('get-state', () => ({ ...store.snapshot(), keyHookReady }));
ipcMain.handle('local-tap', () => tap('click'));

ipcMain.handle('set-skin', (_e, id) => {
  const skin = store.setSkin(id);
  if (win && !win.isDestroyed()) win.webContents.send('skin-changed', skin);
  return skin;
});

ipcMain.handle('toggle-history', (_e, open) => {
  historyOpen = typeof open === 'boolean' ? open : !historyOpen;
  if (win && !win.isDestroyed()) {
    const [x, y] = win.getPosition();
    const target = historyOpen ? H_HISTORY : H_PET;
    // 向上生长，底边保持不动
    win.setBounds({ x, y: y + (win.getSize()[1] - target), width: W, height: target });
  }
  return historyOpen;
});

ipcMain.on('move-by', (_e, { dx, dy }) => {
  if (!win || win.isDestroyed()) return;
  const [x, y] = win.getPosition();
  win.setPosition(Math.round(x + dx), Math.round(y + dy), false);
});

ipcMain.on('quit', () => app.quit());

ipcMain.on('open-link', (_e, url) => {
  if (typeof url === 'string' && /^https?:\/\//.test(url)) shell.openExternal(url);
});

/* ---------------------------------------------------------
   右键菜单
   --------------------------------------------------------- */
ipcMain.on('context-menu', () => {
  if (!win || win.isDestroyed()) return;
  const currentSkin = store.getSkin();
  const groups = ['O 系列', 'Q 系列', 'D 系列'];
  const skinMenu = groups.map((group) => ({
    label: group,
    submenu: SKINS.filter((s) => s.group === group).map((s) => {
      const iconPath = path.join(__dirname, 'renderer', 'assets', 'menu', `${s.id}.png`);
      return {
        label: s.name,
        type: 'radio',
        checked: s.id === currentSkin,
        icon: fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : undefined,
        click: () => {
          const id = store.setSkin(s.id);
          if (win && !win.isDestroyed()) win.webContents.send('skin-changed', id);
        }
      };
    })
  }));

  Menu.buildFromTemplate([
    {
      label: historyOpen ? '收起历史记录' : '查看历史记录',
      click: () => {
        historyOpen = !historyOpen;
        const [x, y] = win.getPosition();
        const target = historyOpen ? H_HISTORY : H_PET;
        win.setBounds({ x, y: y + (win.getSize()[1] - target), width: W, height: target });
        win.webContents.send('history-toggled', historyOpen);
      }
    },
    { label: '皮肤', submenu: skinMenu },
    { type: 'separator' },
    {
      label: '重置今日计数',
      click: () => {
        store.resetToday();
        win.webContents.send('state', store.snapshot());
      }
    },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() }
  ]).popup({ window: win });
});

/* ---------------------------------------------------------
   生命周期
   --------------------------------------------------------- */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) win.show();
  });

  app.whenReady().then(() => {
    store.init(app.getPath('userData'));
    const skinArg = process.argv.find((a) => a.startsWith('--skin='));
    if (skinArg) store.setSkin(skinArg.split('=')[1]);
    createWindow();
    startKeyHook();
    scheduleMidnight();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => {
    if (midnightTimer) clearTimeout(midnightTimer);
  });
}
