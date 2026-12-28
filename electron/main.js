'use strict';

const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const { app, BrowserWindow, ipcMain, shell } = require('electron');

let mainWindow = null;

function resolveStoreHelperPath() {
  const unpacked = path.join(
    __dirname.replace('app.asar', 'app.asar.unpacked'),
    'store-helper.exe'
  );
  if (fs.existsSync(unpacked)) return unpacked;
  const local = path.join(__dirname, 'store-helper.exe');
  if (fs.existsSync(local)) return local;
  return null;
}

function runStoreHelper(args) {
  return new Promise((resolve) => {
    const exePath = resolveStoreHelperPath();
    if (!exePath) {
      resolve({ packaged: false, owned: [], ok: false, status: 'HelperMissing' });
      return;
    }
    execFile(exePath, args, { windowsHide: true, timeout: 60000 }, (err, stdout) => {
      const line = String(stdout || '').trim().split(/\r?\n/).pop() || '';
      try {
        resolve(JSON.parse(line));
      } catch (_) {
        resolve({
          packaged: false,
          owned: [],
          ok: false,
          status: 'ParseError',
          error: err ? err.message : line
        });
      }
    });
  });
}

function registerStoreIpc() {
  ipcMain.handle('store:get-entitlements', async () => {
    return await runStoreHelper(['check']);
  });

  ipcMain.handle('store:purchase-addon', async (_event, storeId) => {
    const safeId = String(storeId || '').trim();
    if (!safeId || !/^[A-Za-z0-9_-]+$/.test(safeId)) {
      return { ok: false, status: 'InvalidId' };
    }
    let hwndStr = '0';
    if (mainWindow && !mainWindow.isDestroyed()) {
      try {
        const buf = mainWindow.getNativeWindowHandle();
        hwndStr = buf.length >= 8 ? buf.readBigUInt64LE(0).toString() : buf.readUInt32LE(0).toString();
      } catch (_) {}
    }
    return await runStoreHelper(['buy', safeId, hwndStr]);
  });

  ipcMain.handle('store:open-page', async (_event, storeId) => {
    const safeId = String(storeId || '').trim();
    if (!/^[A-Za-z0-9]+$/.test(safeId)) return false;
    try {
      await shell.openExternal(`ms-windows-store://pdp/?productid=${safeId}`);
      return true;
    } catch (_) {
      return false;
    }
  });
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1366,
    height: 788,
    minWidth: 1120,
    minHeight: 680,
    title: 'Live Gift Field Defense — Thủ Thành Xếp Mê Cung',
    backgroundColor: '#0b0d14',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.removeMenu();
  win.loadFile(path.join(__dirname, '..', 'index.html'));

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  mainWindow = win;
  return win;
}

app.whenReady().then(() => {
  registerStoreIpc();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
