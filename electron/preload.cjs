// Minimal, read-only preload bridge. No Node.js APIs, no IPC channels, no ipcRenderer.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('axiomDesktop', Object.freeze({
  isDesktop: true,
  platform: process.platform,
}));
