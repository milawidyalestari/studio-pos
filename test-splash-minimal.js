const { app, BrowserWindow } = require('electron');
const path = require('path');

let splashWindow;

// Default versi terang (yang dipakai aplikasi); jalankan dengan --dark untuk versi gelap
const isDark = process.argv.includes('--dark');

function createSplashScreen() {
  console.log('🚀 Creating Minimal Splash Screen...');

  // Sama dengan createSplashScreen di electron/main.js
  splashWindow = new BrowserWindow({
    width: 480,
    height: 270,
    frame: false,
    alwaysOnTop: true,
    transparent: false,
    resizable: false,
    center: true,
    backgroundColor: isDark ? '#1b1d23' : '#ffffff',
    hasShadow: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
    },
    show: false,
  });

  const splashPath = path.join(__dirname, 'electron', isDark ? 'splash-minimal.html' : 'splash-minimal-light.html');
  splashWindow.loadFile(splashPath, { query: { v: require('./package.json').version } });

  splashWindow.once('ready-to-show', () => {
    console.log('✅ Splash screen ready! Tekan Esc untuk menutup.');
    splashWindow.show();
  });

  // Tetap terbuka sampai ditutup, supaya tampilannya bisa diamati
  splashWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'Escape') {
      app.quit();
    }
  });

  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

app.whenReady().then(() => {
  console.log('🚀 Testing Minimal Splash Screen...');
  createSplashScreen();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
