const { contextBridge, ipcRenderer } = require('electron');
const { detectWindowChrome } = require('./windowChrome');

contextBridge.exposeInMainWorld('api', {
  // Window chrome: 'compositor' (Hyprland: window IS the panel) or 'app'
  // (renderer draws the shadow margin). See src/main/windowChrome.js.
  windowChrome: detectWindowChrome(process.platform, process.env),
  platform: process.platform,
  // AI Query
  queryModels: (data) => ipcRenderer.invoke('query-models', data),

  // Conversations
  getConversations: () => ipcRenderer.invoke('get-conversations'),
  getConversation: (id) => ipcRenderer.invoke('get-conversation', id),
  createConversation: (title) => ipcRenderer.invoke('create-conversation', title),
  deleteConversation: (id) => ipcRenderer.invoke('delete-conversation', id),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

  // Export
  exportConversation: (id, format) => ipcRenderer.invoke('export-conversation', { conversationId: id, format }),

  // Provider Models
  fetchProviderModels: (provider) => ipcRenderer.invoke('fetch-provider-models', provider),

  // Window controls (frameless)
  windowMinimize: () => ipcRenderer.invoke('window-minimize'),
  windowMaximize: () => ipcRenderer.invoke('window-maximize'),
  windowClose: () => ipcRenderer.invoke('window-close'),
  windowGetBounds: () => ipcRenderer.invoke('window-get-bounds'),
  windowSetBounds: (bounds) => ipcRenderer.invoke('window-set-bounds', bounds),
  windowResize: (edge, dx, dy) => ipcRenderer.invoke('window-resize', { edge, dx, dy }),

  // Shell
  openExternal: (url) => ipcRenderer.invoke('open-external', url),

  // Streaming support - listen for partial responses
  onStreamChunk: (callback) => {
    ipcRenderer.on('stream-chunk', (event, data) => callback(data));
  },
  removeStreamListeners: () => {
    ipcRenderer.removeAllListeners('stream-chunk');
  }
});
