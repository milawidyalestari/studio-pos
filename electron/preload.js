const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  database: {
    getInfo: () => ipcRenderer.invoke('database:getInfo'),
    query: (table, options) => ipcRenderer.invoke('database:query', { table, options }),
    create: (table, data) => ipcRenderer.invoke('database:create', { table, data }),
    update: (table, id, data) => ipcRenderer.invoke('database:update', { table, id, data }),
    delete: (table, id) => ipcRenderer.invoke('database:delete', { table, id }),
    deleteWhere: (table, where) => ipcRenderer.invoke('database:deleteWhere', { table, where }),
    transaction: (operations) => ipcRenderer.invoke('database:transaction', { operations }),
    updateConfig: (config) => ipcRenderer.invoke('database:updateConfig', config),
    getConfig: () => ipcRenderer.invoke('database:getConfig')
  },

  // Orders optimized
  orders: {
    getAll: () => ipcRenderer.invoke('orders:getAll')
  },


  // File dialogs
  dialog: {
    showOpenDialog: (options) => ipcRenderer.invoke('dialog:showOpenDialog', options),
    showSaveDialog: (options) => ipcRenderer.invoke('dialog:showSaveDialog', options)
  },

  // Authentication
  auth: {
    login: (credentials) => ipcRenderer.invoke('auth:login', credentials),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getCurrentUser: () => ipcRenderer.invoke('auth:getCurrentUser'),
    checkDatabaseSetup: () => ipcRenderer.invoke('auth:checkDatabaseSetup'),
    test: () => ipcRenderer.invoke('auth:test')
  },

  // App info
  app: {
    getVersion: () => process.versions.electron,
    getPlatform: () => process.platform,
    isDev: () => process.env.NODE_ENV === 'development'
  },

  // Cash drawer operations
  cashdrawer: {
    open: (options) => ipcRenderer.invoke('cashdrawer:open', options),
    openViaPrinter: (options) => ipcRenderer.invoke('cashdrawer:openViaPrinter', options),
    test: (options) => ipcRenderer.invoke('cashdrawer:test', options),
    listPorts: () => ipcRenderer.invoke('cashdrawer:listPorts')
  },

  // Window controls
  window: {
    setTransparent: (transparent) => ipcRenderer.invoke('window:setTransparent', transparent),
    setFrame: (frame) => ipcRenderer.invoke('window:setFrame', frame),
    setTitleBarStyle: (style) => ipcRenderer.invoke('window:setTitleBarStyle', style),
    setVibrancy: (vibrancy) => ipcRenderer.invoke('window:setVibrancy', vibrancy),
    getWindowInfo: () => ipcRenderer.invoke('window:getWindowInfo'),
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    setAlwaysOnTop: (alwaysOnTop) => ipcRenderer.invoke('window:setAlwaysOnTop', alwaysOnTop)
  },

  // Secure database configuration
  db: {
    query: (table, options) => ipcRenderer.invoke('database:query', { table, options }),
    saveConfig: (config) => ipcRenderer.invoke('db:save-config', config),
    loadConfig: () => ipcRenderer.invoke('db:load-config'),
    testConnection: (config) => ipcRenderer.invoke('db:test-connection', config)
  },

  // Printing
  print: {
    getPrinters: () => ipcRenderer.invoke('print:getPrinters'),
    print: (options) => ipcRenderer.invoke('print:print', options)
  },

  // Shift Management
  shift: {
    getActive: (userId) => ipcRenderer.invoke('shift:getActive', { user_id: userId }),
    open: (userId, startingCash) => ipcRenderer.invoke('shift:open', { user_id: userId, starting_cash: startingCash }),
    close: (shiftId, actualCash, expectedCash, notes) => ipcRenderer.invoke('shift:close', {
      shift_id: shiftId,
      actual_ending_cash: actualCash,
      expected_ending_cash: expectedCash,
      notes: notes
    }),
    getHistory: () => ipcRenderer.invoke('shift:getHistory'),
    getDetail: (shiftId) => ipcRenderer.invoke('shift:getDetail', { shift_id: shiftId })
  }
});
