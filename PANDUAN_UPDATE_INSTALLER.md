# Panduan Update Installer Studio POS

## 📋 Daftar Isi
1. [Persiapan](#persiapan)
2. [Membuat Update Installer](#membuat-update-installer)
3. [Testing Update Installer](#testing-update-installer)
4. [Distribusi Update](#distribusi-update)
5. [Auto-Update System](#auto-update-system)

---

## 🔧 Persiapan

### Install Dependencies Baru
```bash
npm install electron-updater electron-log --save
```

### File-file yang Dibuat
- `electron-builder-update.json` - Konfigurasi khusus untuk update installer
- `electron/updater.js` - Module auto-updater
- `scripts/build-update-installer.bat` - Script build update
- `scripts/quick-update-build.bat` - Quick build dengan auto-increment version
- `scripts/create-update-info.js` - Generate update metadata
- `scripts/installer/update-installer.nsh` - NSIS script untuk update
- `scripts/test-update-server.bat` - Local server untuk testing

---

## 📦 Membuat Update Installer

### Metode 1: Build Manual (Recommended)

#### Langkah 1: Update Version
Edit `package.json` dan ubah version number:
```json
{
  "version": "1.0.1"  // Increment dari 1.0.0
}
```

#### Langkah 2: Build Update Installer
```bash
npm run build:update
```

Script ini akan:
1. ✅ Clean previous builds
2. ✅ Build React application
3. ✅ Create update installer dengan electron-builder
4. ✅ Generate update info files (latest.yml, update-info.json)

#### Output:
```
build-output/updates/
├── Studio POS-Update-1.0.1-x64.exe
├── latest.yml
└── update-info.json
```

### Metode 2: Quick Build (Auto-increment)

Untuk development yang cepat:
```bash
npm run build:update:quick
```

Script ini akan:
1. ✅ Auto-increment patch version (1.0.0 → 1.0.1)
2. ✅ Build update installer
3. ✅ Generate update files

---

## 🧪 Testing Update Installer

### Test 1: Manual Installation Test

1. **Install versi lama** terlebih dahulu
2. **Jalankan update installer**:
   ```
   build-output/updates/Studio POS-Update-1.0.1-x64.exe
   ```
3. **Verifikasi**:
   - ✅ Installer mendeteksi instalasi existing
   - ✅ Aplikasi ditutup otomatis jika sedang berjalan
   - ✅ Data database tetap aman
   - ✅ Update terinstall dengan benar
   - ✅ Versi baru muncul di About

### Test 2: Auto-Update Test (Local Server)

#### Langkah 1: Start Local Update Server
```bash
npm run test:update-server
```

Server akan berjalan di: `http://localhost:8080`

#### Langkah 2: Konfigurasi Development
File `electron/dev-app-update.yml` sudah dikonfigurasi untuk local testing:
```yaml
provider: generic
url: http://localhost:8080/updates
```

#### Langkah 3: Test Auto-Update
1. Build aplikasi dengan versi lama (misal 1.0.0)
2. Install aplikasi
3. Build update installer dengan versi baru (misal 1.0.1)
4. Jalankan local update server
5. Buka aplikasi yang sudah terinstall
6. Aplikasi akan otomatis cek update setelah 10 detik
7. Dialog update akan muncul jika ada versi baru

---

## 🌐 Distribusi Update

### Opsi 1: Manual Distribution

1. **Upload ke Server**:
   Upload semua file dari `build-output/updates/` ke server Anda:
   ```
   https://your-server.com/updates/
   ├── Studio POS-Update-1.0.1-x64.exe
   ├── latest.yml
   └── update-info.json
   ```

2. **Update Konfigurasi**:
   Edit `electron-builder-update.json`:
   ```json
   {
     "publish": {
       "provider": "generic",
       "url": "https://your-server.com/updates"
     }
   }
   ```

3. **Rebuild dengan konfigurasi baru**:
   ```bash
   npm run build:update
   ```

### Opsi 2: GitHub Releases (Recommended)

1. **Update konfigurasi** `electron-builder-update.json`:
   ```json
   {
     "publish": {
       "provider": "github",
       "owner": "your-username",
       "repo": "studio-pos"
     }
   }
   ```

2. **Build dan publish**:
   ```bash
   npm run build:update
   npx electron-builder --config electron-builder-update.json --publish always
   ```

3. **Create GitHub Release**:
   - Tag version (misal: v1.0.1)
   - Upload installer dan latest.yml
   - Publish release

### Opsi 3: Custom Server dengan API

Untuk kontrol penuh, buat API endpoint yang mengembalikan:
```json
{
  "version": "1.0.1",
  "releaseDate": "2026-02-14T12:00:00Z",
  "files": [
    {
      "url": "https://cdn.example.com/Studio-POS-Update-1.0.1-x64.exe",
      "sha512": "...",
      "size": 123456789
    }
  ],
  "releaseNotes": "<h2>What's New</h2>..."
}
```

---

## ⚙️ Auto-Update System

### Cara Kerja

1. **Automatic Check** (setiap 4 jam):
   - Aplikasi otomatis cek update di background
   - Tidak mengganggu user jika tidak ada update

2. **Manual Check**:
   User bisa trigger manual check dari Settings → About → Check for Updates

3. **Download Process**:
   - User diberi pilihan untuk download atau skip
   - Progress bar ditampilkan saat download
   - File update di-cache di local

4. **Installation**:
   - User diberi pilihan kapan install (sekarang atau nanti)
   - Aplikasi restart otomatis setelah install
   - Data tetap aman

### IPC Handlers

Aplikasi menyediakan IPC handlers untuk frontend:

```javascript
// Check for updates
await window.electron.ipcRenderer.invoke('update:check');

// Download update
await window.electron.ipcRenderer.invoke('update:download');

// Install update
await window.electron.ipcRenderer.invoke('update:install');
```

### Event Listeners

Frontend bisa listen ke update events:

```javascript
// Update available
window.electron.ipcRenderer.on('update-available', (event, info) => {
  console.log('New version:', info.version);
});

// Download progress
window.electron.ipcRenderer.on('update-download-progress', (event, progress) => {
  console.log('Downloaded:', progress.percent + '%');
});

// Update downloaded
window.electron.ipcRenderer.on('update-downloaded', (event, info) => {
  console.log('Update ready to install');
});

// Update error
window.electron.ipcRenderer.on('update-error', (event, error) => {
  console.error('Update error:', error);
});
```

---

## 🔐 Security & Best Practices

### 1. Code Signing (Recommended untuk Production)

Update installer harus di-sign untuk menghindari Windows SmartScreen warning:

```json
// electron-builder-update.json
{
  "win": {
    "certificateFile": "path/to/certificate.pfx",
    "certificatePassword": "your-password",
    "signingHashAlgorithms": ["sha256"]
  }
}
```

### 2. SHA512 Verification

Setiap update file memiliki SHA512 hash untuk verifikasi integritas:
- Auto-generated oleh `create-update-info.js`
- Verified otomatis oleh electron-updater

### 3. HTTPS Only (Production)

Untuk production, WAJIB gunakan HTTPS:
```json
{
  "publish": {
    "provider": "generic",
    "url": "https://updates.your-domain.com"  // HTTPS!
  }
}
```

### 4. Backup Data

Update installer otomatis backup database sebelum update:
```
$INSTDIR/backup_YYYY-MM-DD/
└── database/
```

---

## 📝 Troubleshooting

### Update Installer Tidak Mendeteksi Instalasi Existing

**Solusi**: Pastikan AppId sama di semua konfigurasi:
```json
// electron-builder.json dan electron-builder-update.json
{
  "appId": "com.studio-pos.app"  // HARUS SAMA!
}
```

### Auto-Update Tidak Bekerja

**Check**:
1. ✅ NODE_ENV bukan 'development'
2. ✅ Update server accessible
3. ✅ latest.yml ada di server
4. ✅ Version number di latest.yml > version installed

**Debug**:
```javascript
// Lihat log di:
%USERPROFILE%\AppData\Roaming\Studio POS\logs\main.log
```

### Update Download Gagal

**Solusi**:
1. Check koneksi internet
2. Verify URL di electron-builder-update.json
3. Check CORS settings di server
4. Verify file permissions

---

## 🎯 Quick Reference

### Build Commands
```bash
# Build update installer
npm run build:update

# Quick build (auto-increment)
npm run build:update:quick

# Test local update server
npm run test:update-server
```

### File Locations
```
build-output/updates/          # Update installer output
electron/updater.js            # Auto-updater module
electron/dev-app-update.yml    # Development config
electron-builder-update.json   # Update builder config
```

### Version Management
```bash
# Manual version update
# Edit package.json → "version": "1.0.1"

# Auto-increment (quick build)
npm run build:update:quick
```

---

## 📞 Support

Untuk pertanyaan atau masalah:
1. Check logs di `%APPDATA%\Studio POS\logs\`
2. Review dokumentasi electron-updater
3. Contact development team

---

**Dibuat**: 2026-02-14  
**Versi Dokumentasi**: 1.0  
**Update Terakhir**: 2026-02-14
