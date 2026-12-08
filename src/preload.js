'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pet', {
  /* 主进程 → 渲染进程 */
  onTap: (cb) => ipcRenderer.on('tap', (_e, payload) => cb(payload)),
  onState: (cb) => ipcRenderer.on('state', (_e, payload) => cb(payload)),
  onHistoryToggled: (cb) => ipcRenderer.on('history-toggled', (_e, open) => cb(open)),
  onSkinChanged: (cb) => ipcRenderer.on('skin-changed', (_e, id) => cb(id)),

  /* 渲染进程 → 主进程 */
  getState: () => ipcRenderer.invoke('get-state'),
  setSkin: (id) => ipcRenderer.invoke('set-skin', id),
  tap: () => ipcRenderer.invoke('local-tap'),
  toggleHistory: (open) => ipcRenderer.invoke('toggle-history', open),
  moveBy: (dx, dy) => ipcRenderer.send('move-by', { dx, dy }),
  contextMenu: () => ipcRenderer.send('context-menu'),
  quit: () => ipcRenderer.send('quit')
});
