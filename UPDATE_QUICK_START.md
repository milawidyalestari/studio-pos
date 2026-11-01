# Studio POS - Update Installer Quick Start

## 🚀 Cara Membuat Update Installer

### 1. Update Version Number
Edit `package.json`:
```json
{
  "version": "1.0.1"  // Ubah dari 1.0.0 ke 1.0.1
}
```

### 2. Build Update Installer
```bash
npm run build:update
```

ATAU untuk auto-increment version:
```bash
npm run build:update:quick
```

### 3. Output
File installer akan ada di:
```
build-output/updates/
├── Studio POS-Update-1.0.1-x64.exe  ← Installer update
├── latest.yml                        ← Info update
└── update-info.json                  ← Metadata
```

---

## 📤 Cara Distribusi Update

### Opsi 1: Manual (Kirim File)
1. Kirim file `Studio POS-Update-1.0.1-x64.exe` ke user
2. User jalankan installer
3. Done!

### Opsi 2: Upload ke Server
1. Upload semua file di `build-output/updates/` ke server
2. Update URL di `electron-builder-update.json`:
   ```json
   {
     "publish": {
       "url": "https://your-server.com/updates"
     }
   }
   ```
3. Aplikasi akan auto-check update

---

## 🧪 Testing Update

### Test Manual:
1. Install versi lama (misal 1.0.0)
2. Jalankan update installer (1.0.1)
3. Verifikasi update berhasil

### Test Auto-Update:
```bash
# Terminal 1: Start update server
npm run test:update-server

# Terminal 2: Build dan install app
npm run build:installer
# Install aplikasi, lalu buka
# Tunggu 10 detik, dialog update akan muncul
```

---

## ⚠️ Penting!

1. **Backup Data**: Update installer otomatis backup database
2. **Version Number**: Harus lebih tinggi dari versi sebelumnya
3. **AppId**: Jangan ubah AppId di config (harus tetap `com.studio-pos.app`)

---

## 📋 Checklist Build Update

- [ ] Update version di `package.json`
- [ ] Test aplikasi berjalan normal
- [ ] Run `npm run build:update`
- [ ] Test installer di komputer lain
- [ ] Upload ke server (jika pakai auto-update)
- [ ] Inform users tentang update

---

Untuk panduan lengkap, lihat: **PANDUAN_UPDATE_INSTALLER.md**
