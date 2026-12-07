'use strict';

// This Electron window loads the real Momentum web app from files embedded in
// the EXE. Nothing is loaded from GitHub Pages. Internet is optional and used
// only when the user explicitly configures GitHub synchronization.
const { app, BrowserWindow, net, protocol } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { resolveAppRequest } = require('./resolve-app-request.cjs');

const APP_URL = 'momentum://app/index.html';
const WEB_ROOT = path.join(__dirname, 'web');

// WebCrypto, IndexedDB and localStorage require a trustworthy persistent
// origin. A custom privileged *local* protocol provides that without a server.
// This must run BEFORE app.whenReady(). Never turn off webSecurity.
protocol.registerSchemesAsPrivileged([{
  scheme: 'momentum',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true }
}]);

// A stable profile location across Installer and Portable releases, separate
// from browser site data, and outside the app directory / portable temp folder.
app.setPath('userData', path.join(app.getPath('appData'), 'Momentum-Desktop'));
app.setAppUserModelId('app.momentum.personal');

function registerLocalProtocol() {
  protocol.handle('momentum', async (request) => {
    const filename = resolveAppRequest(request.url, request.method, WEB_ROOT);
    if (!filename) return new Response('Not found', { status: 404 });
    try {
      // Electron supports net.fetch(file://...) from its main process. It
      // returns a Response with the correct MIME type for CSS, JS and fonts.
      return await net.fetch(pathToFileURL(filename).toString());
    } catch {
      return new Response('Bundled file not found', { status: 404 });
    }
  });
}

function createWindow() {
  const window = new BrowserWindow({
    title: 'Momentum',
    width: 1200,
    height: 800,
    minWidth: 740,
    minHeight: 540,
    backgroundColor: '#0c1020',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      devTools: false
    }
  });

  // Do not let web content open another browser window or navigate this app to
  // unrelated sites. The app itself makes only the allowed GitHub API calls.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== APP_URL && url !== 'momentum://app/') event.preventDefault();
  });
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  window.once('ready-to-show', () => window.show());
  void window.loadURL(APP_URL);
}

const instanceLock = app.requestSingleInstanceLock();
if (!instanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (window) { if (window.isMinimized()) window.restore(); window.focus(); }
  });
  app.whenReady().then(() => {
    registerLocalProtocol();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
