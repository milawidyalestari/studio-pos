# ✅ Update Installer - Installation Verification Checklist

## 📋 Verifikasi Instalasi

Gunakan checklist ini untuk memastikan semua komponen update installer sudah terinstall dengan benar.

---

## 1️⃣ Dependencies Check

### NPM Packages
```bash
# Check if electron-updater installed
npm list electron-updater
```
- [ ] ✅ electron-updater installed (v6.3.9 or higher)

```bash
# Check if electron-log installed
npm list electron-log
```
- [ ] ✅ electron-log installed (v5.2.2 or higher)

---

## 2️⃣ Configuration Files Check

### Main Configuration
- [ ] ✅ `electron-builder-update.json` exists
- [ ] ✅ `electron/updater.js` exists
- [ ] ✅ `electron/dev-app-update.yml` exists

### Verify Content
```bash
# Check electron-builder-update.json
type electron-builder-update.json
```
- [ ] ✅ Contains "appId": "com.studio-pos.app"
- [ ] ✅ Contains "publish" configuration
- [ ] ✅ Contains "nsis" configuration with "differentialPackage": true

---

## 3️⃣ Build Scripts Check

### Scripts Directory
- [ ] ✅ `scripts/build-update-installer.bat` exists
- [ ] ✅ `scripts/quick-update-build.bat` exists
- [ ] ✅ `scripts/create-update-info.js` exists
- [ ] ✅ `scripts/installer/update-installer.nsh` exists
- [ ] ✅ `scripts/test-update-server.bat` exists

### Verify Permissions
```bash
# Check if scripts are executable
dir scripts\*.bat
```
- [ ] ✅ All .bat files readable

---

## 4️⃣ Package.json Check

### NPM Scripts
```bash
# View package.json scripts
type package.json | findstr "build:update"
```
- [ ] ✅ "build:update" script exists
- [ ] ✅ "build:update:quick" script exists
- [ ] ✅ "test:update-server" script exists

### Dependencies
```bash
# Check dependencies section
type package.json | findstr "electron-updater"
type package.json | findstr "electron-log"
```
- [ ] ✅ electron-updater in dependencies
- [ ] ✅ electron-log in dependencies

---

## 5️⃣ Main.js Integration Check

### Import Check
```bash
# Check if updater is imported
findstr "updater" main.js
```
- [ ] ✅ `const updateManager = require('./electron/updater')` exists

### Initialization Check
```bash
# Check if updater is initialized
findstr "updateManager" main.js
```
- [ ] ✅ `updateManager.setMainWindow(mainWindow)` exists
- [ ] ✅ `updateManager.startAutoCheck` exists

### IPC Handlers Check
```bash
# Check IPC handlers
findstr "update:check" main.js
findstr "update:download" main.js
findstr "update:install" main.js
```
- [ ] ✅ `ipcMain.handle('update:check')` exists
- [ ] ✅ `ipcMain.handle('update:download')` exists
- [ ] ✅ `ipcMain.handle('update:install')` exists

---

## 6️⃣ Documentation Check

### Documentation Files
- [ ] ✅ `UPDATE_INSTALLER_SUMMARY.md` exists
- [ ] ✅ `UPDATE_INSTALLER_README.md` exists
- [ ] ✅ `PANDUAN_UPDATE_INSTALLER.md` exists
- [ ] ✅ `UPDATE_QUICK_START.md` exists
- [ ] ✅ `UPDATE_WORKFLOW_VISUAL.md` exists
- [ ] ✅ `RELEASE_NOTES_TEMPLATE.md` exists
- [ ] ✅ `UPDATE_DOCS_INDEX.md` exists

---

## 7️⃣ Functional Test

### Test Build
```bash
# Try to build update installer
npm run build:update:quick
```
- [ ] ✅ Build starts without errors
- [ ] ✅ React build completes
- [ ] ✅ Electron-builder runs
- [ ] ✅ Files generated in `build-output/updates/`

### Verify Output
```bash
# Check output directory
dir build-output\updates
```
- [ ] ✅ `.exe` file exists
- [ ] ✅ `latest.yml` exists
- [ ] ✅ `update-info.json` exists

### Test Local Server
```bash
# Try to start test server
npm run test:update-server
```
- [ ] ✅ Server starts on port 8080
- [ ] ✅ Can access http://localhost:8080/updates/

---

## 8️⃣ Integration Test

### Test Auto-Updater Module
```bash
# Check if module can be loaded
node -e "const updater = require('./electron/updater'); console.log('✅ Updater module loaded');"
```
- [ ] ✅ Module loads without errors

### Test Create Update Info Script
```bash
# Test if script runs (after building)
node scripts/create-update-info.js
```
- [ ] ✅ Script runs (may error if no build yet, that's ok)

---

## 9️⃣ Security Check

### File Permissions
- [ ] ✅ Config files not world-writable
- [ ] ✅ Scripts have appropriate permissions

### Configuration Security
- [ ] ✅ No hardcoded passwords in config
- [ ] ✅ HTTPS configured for production (if applicable)

---

## 🔟 Final Verification

### Complete System Test
1. [ ] ✅ Build full installer (v1.0.0)
2. [ ] ✅ Install aplikasi
3. [ ] ✅ Build update installer (v1.0.1)
4. [ ] ✅ Run update installer
5. [ ] ✅ Verify update successful
6. [ ] ✅ Data tetap aman

---

## 📊 Verification Summary

### Quick Check Commands
```bash
# 1. Check dependencies
npm list electron-updater electron-log

# 2. Check files exist
dir electron-builder-update.json
dir electron\updater.js
dir scripts\build-update-installer.bat

# 3. Check npm scripts
npm run build:update -- --help

# 4. Test build (dry run)
npm run build:update:quick
```

---

## ✅ All Checks Passed?

Jika semua checklist di atas ✅, maka:

### 🎉 **Update Installer System Siap Digunakan!**

### Next Steps:
1. **Baca dokumentasi**: [UPDATE_QUICK_START.md](UPDATE_QUICK_START.md)
2. **Build update pertama**: `npm run build:update:quick`
3. **Test installer**: Install di komputer lain
4. **Distribute**: Kirim ke users atau upload ke server

---

## ❌ Ada yang Gagal?

### Troubleshooting

#### Dependencies tidak terinstall
```bash
npm install electron-updater electron-log --save
```

#### File tidak ada
- Re-download atau re-create file yang hilang
- Check git status untuk file yang belum di-commit

#### Build gagal
- Check error message
- Verify Node.js dan npm version
- Clear cache: `npm cache clean --force`
- Reinstall: `rm -rf node_modules && npm install`

#### Script tidak jalan
- Check file permissions
- Verify path di package.json
- Run dengan administrator (jika perlu)

---

## 📞 Need Help?

Jika ada masalah:
1. Review error messages carefully
2. Check logs di `%APPDATA%\Studio POS\logs\`
3. Consult [PANDUAN_UPDATE_INSTALLER.md](PANDUAN_UPDATE_INSTALLER.md) → Troubleshooting section
4. Contact development team

---

## 📝 Verification Log

**Date**: _______________  
**Verified By**: _______________  
**Version**: _______________  

**Results**:
- [ ] All checks passed ✅
- [ ] Some checks failed ❌ (specify below)

**Notes**:
```
_____________________________________________
_____________________________________________
_____________________________________________
```

---

**Checklist Version**: 1.0  
**Last Updated**: 2026-02-14  
**Status**: Ready for Use
