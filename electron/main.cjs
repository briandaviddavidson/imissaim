const { app, BrowserWindow, Menu, ipcMain, shell, Notification } = require('electron');
const path = require('node:path');

const DEFAULT_URL = process.env.IMISSAIM_URL || 'https://imissaim.com';

let mainWindow = null;

function createWindow(targetUrl = DEFAULT_URL) {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 740,
    minWidth: 680,
    minHeight: 500,
    backgroundColor: '#008080',
    title: 'I Miss AIM — imissaim.com',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(targetUrl);

  // Open links clicked in IMs/Profiles in the user's real browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('focus', () => {
    if (process.platform === 'win32') {
      mainWindow.flashFrame(false);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function buildAppMenu() {
  const template = [
    ...(process.platform === 'darwin'
      ? [
          {
            label: 'I Miss AIM',
            submenu: [
              { role: 'about', label: 'About I Miss AIM' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Connect to imissaim.com',
          click: () => mainWindow?.loadURL('https://imissaim.com'),
        },
        {
          label: 'Connect to Local Dev (localhost:5173)',
          click: () => mainWindow?.loadURL('http://localhost:5173'),
        },
        { type: 'separator' },
        process.platform === 'darwin' ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.on('imissaim:unread', (_event, count) => {
  const n = Number(count) || 0;
  if (process.platform === 'darwin' && app.dock) {
    app.dock.setBadge(n > 0 ? String(n) : '');
    if (n > 0 && mainWindow && !mainWindow.isFocused()) {
      app.dock.bounce('informational');
    }
  }
  if (process.platform === 'win32' && mainWindow && !mainWindow.isFocused()) {
    mainWindow.flashFrame(n > 0);
  }
});

ipcMain.on('imissaim:notify', (_event, { title, body }) => {
  if (!mainWindow || mainWindow.isFocused()) return;
  if (Notification.isSupported()) {
    const notif = new Notification({
      title: String(title || 'I Miss AIM'),
      body: String(body || ''),
      silent: true, // AIM web audio already plays the classic IM chime
    });
    notif.on('click', () => {
      mainWindow?.show();
      mainWindow?.focus();
    });
    notif.show();
  }
});

app.whenReady().then(() => {
  buildAppMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
