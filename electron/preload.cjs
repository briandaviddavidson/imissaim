const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('imissaimDesktop', {
  isDesktop: true,
  setUnreadCount: (count) => ipcRenderer.send('imissaim:unread', count),
  notifyIncomingIm: (title, body) => ipcRenderer.send('imissaim:notify', { title, body }),
});
