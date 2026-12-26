// Axiom desktop shell (Electron, provisional target — ADR-002).
// Security baseline: contextIsolation on, nodeIntegration off, sandbox on,
// webSecurity on, all permissions denied, no in-app navigation, no Node IPC
// surface beyond a read-only identity flag exposed by preload.cjs.
const { app, BrowserWindow, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const isSmoke = process.argv.includes('--smoke');
const SMOKE_TIMEOUT_MS = 20_000;
const APP_TITLE = 'Axiom';

let mainWindow = null;
let smokeFinished = false;

function isExternalHttps(target) {
  try {
    const parsed = new URL(target);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function finishSmoke(ok, detail) {
  if (smokeFinished) return;
  smokeFinished = true;
  if (ok) {
    console.log(`AXIOM_SMOKE_OK ${detail}`);
    app.exit(0);
  } else {
    console.error(`AXIOM_SMOKE_FAIL ${detail}`);
    app.exit(1);
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    show: !isSmoke,
    backgroundColor: '#F7F5EF',
    title: APP_TITLE,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
    },
  });
  mainWindow = win;

  const ses = win.webContents.session;
  ses.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);

  // External HTTPS links open in the system browser; nothing opens inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternalHttps(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });

  // Block navigation away from the bundled app; never load remote content.
  win.webContents.on('will-navigate', (event, target) => {
    if (target !== win.webContents.getURL()) {
      event.preventDefault();
      if (isExternalHttps(target)) void shell.openExternal(target);
    }
  });

  win.webContents.on('will-attach-webview', (event) => event.preventDefault());
  win.on('closed', () => {
    mainWindow = null;
  });

  const indexFile = path.join(__dirname, '..', 'dist', 'index.html');
  if (!fs.existsSync(indexFile)) {
    const message = 'Axiom: dist/index.html was not found. Run `npm run build` before launching the desktop shell.';
    if (isSmoke) {
      finishSmoke(false, 'missing dist/index.html');
    } else {
      console.error(message);
      app.exit(1);
    }
    return;
  }

  if (isSmoke) {
    const timer = setTimeout(() => finishSmoke(false, 'timeout waiting for renderer'), SMOKE_TIMEOUT_MS);
    win.webContents.once('did-finish-load', () => {
      win.webContents
        .executeJavaScript(
          '(() => { const root = document.getElementById("root"); return root ? root.innerText : ""; })()',
          true,
        )
        .then((text) => {
          clearTimeout(timer);
          const ok = typeof text === 'string' && text.includes(APP_TITLE) && text.includes('Student Player');
          finishSmoke(ok, ok ? 'renderer loaded with the Axiom app shell' : 'app shell text was not found in the renderer');
        })
        .catch((err) => {
          clearTimeout(timer);
          finishSmoke(false, `renderer script failed: ${String(err && err.message ? err.message : err)}`);
        });
    });
    win.webContents.once('did-fail-load', (_e, code, desc) => {
      clearTimeout(timer);
      finishSmoke(false, `did-fail-load ${code} ${desc}`);
    });
  }

  win.loadFile(indexFile).catch((err) => {
    if (isSmoke) finishSmoke(false, `loadFile failed: ${String(err && err.message ? err.message : err)}`);
    else console.error('Axiom: failed to load the app shell.', err);
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-attach-webview', (event) => event.preventDefault());
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
