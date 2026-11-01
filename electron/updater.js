/**
 * Auto-updater module for Studio POS
 * Handles checking and installing updates
 */

const { app, dialog, BrowserWindow } = require('electron');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');
const path = require('path');

// Configure logging
log.transports.file.level = 'info';
autoUpdater.logger = log;

class UpdateManager {
    constructor() {
        this.updateCheckInterval = null;
        this.mainWindow = null;

        // Configure auto-updater
        autoUpdater.autoDownload = false;
        autoUpdater.autoInstallOnAppQuit = true;

        // Set update feed URL (change this to your update server)
        // For local testing, you can use a local folder
        if (process.env.NODE_ENV === 'development') {
            autoUpdater.updateConfigPath = path.join(__dirname, 'dev-app-update.yml');
        }

        this.setupEventHandlers();
    }

    setMainWindow(window) {
        this.mainWindow = window;
    }

    setupEventHandlers() {
        // Update available
        autoUpdater.on('update-available', (info) => {
            log.info('Update available:', info);

            if (this.mainWindow) {
                this.mainWindow.webContents.send('update-available', info);
            }

            dialog.showMessageBox({
                type: 'info',
                title: 'Update Tersedia',
                message: `Versi baru Studio POS (v${info.version}) tersedia!`,
                detail: 'Apakah Anda ingin mengunduh update sekarang?',
                buttons: ['Download', 'Nanti'],
                defaultId: 0,
                cancelId: 1
            }).then(result => {
                if (result.response === 0) {
                    this.downloadUpdate();
                }
            });
        });

        // Update not available
        autoUpdater.on('update-not-available', (info) => {
            log.info('Update not available:', info);

            if (this.mainWindow) {
                this.mainWindow.webContents.send('update-not-available', info);
            }
        });

        // Download progress
        autoUpdater.on('download-progress', (progressObj) => {
            let message = `Download speed: ${progressObj.bytesPerSecond}`;
            message += ` - Downloaded ${progressObj.percent}%`;
            message += ` (${progressObj.transferred}/${progressObj.total})`;

            log.info(message);

            if (this.mainWindow) {
                this.mainWindow.webContents.send('update-download-progress', progressObj);
            }
        });

        // Update downloaded
        autoUpdater.on('update-downloaded', (info) => {
            log.info('Update downloaded:', info);

            if (this.mainWindow) {
                this.mainWindow.webContents.send('update-downloaded', info);
            }

            dialog.showMessageBox({
                type: 'info',
                title: 'Update Siap',
                message: 'Update telah diunduh dan siap diinstall.',
                detail: 'Aplikasi akan restart untuk menginstall update. Pastikan semua data sudah tersimpan.',
                buttons: ['Restart Sekarang', 'Restart Nanti'],
                defaultId: 0,
                cancelId: 1
            }).then(result => {
                if (result.response === 0) {
                    autoUpdater.quitAndInstall(false, true);
                }
            });
        });

        // Error handling
        autoUpdater.on('error', (error) => {
            log.error('Update error:', error);

            if (this.mainWindow) {
                this.mainWindow.webContents.send('update-error', error);
            }

            dialog.showErrorBox(
                'Update Error',
                `Terjadi kesalahan saat mengupdate: ${error.message}`
            );
        });
    }

    /**
     * Check for updates manually
     */
    checkForUpdates() {
        if (process.env.NODE_ENV === 'development') {
            log.info('Skipping update check in development mode');
            return;
        }

        log.info('Checking for updates...');
        autoUpdater.checkForUpdates();
    }

    /**
     * Check for updates silently (no dialog if no update)
     */
    checkForUpdatesQuietly() {
        if (process.env.NODE_ENV === 'development') {
            return;
        }

        autoUpdater.checkForUpdates().catch(err => {
            log.error('Silent update check failed:', err);
        });
    }

    /**
     * Download update
     */
    downloadUpdate() {
        log.info('Downloading update...');
        autoUpdater.downloadUpdate();
    }

    /**
     * Start automatic update checking (every 4 hours)
     */
    startAutoCheck(intervalHours = 4) {
        if (this.updateCheckInterval) {
            clearInterval(this.updateCheckInterval);
        }

        // Check immediately
        setTimeout(() => {
            this.checkForUpdatesQuietly();
        }, 10000); // Wait 10 seconds after app start

        // Then check periodically
        const intervalMs = intervalHours * 60 * 60 * 1000;
        this.updateCheckInterval = setInterval(() => {
            this.checkForUpdatesQuietly();
        }, intervalMs);

        log.info(`Auto-update check started (every ${intervalHours} hours)`);
    }

    /**
     * Stop automatic update checking
     */
    stopAutoCheck() {
        if (this.updateCheckInterval) {
            clearInterval(this.updateCheckInterval);
            this.updateCheckInterval = null;
            log.info('Auto-update check stopped');
        }
    }
}

// Export singleton instance
const updateManager = new UpdateManager();

module.exports = updateManager;
