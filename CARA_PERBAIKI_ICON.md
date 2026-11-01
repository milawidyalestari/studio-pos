# Cara Memperbaiki Icon Taskbar Studio POS

## Masalah
Icon aplikasi Studio POS berubah menjadi icon Electron default ketika di-pin ke taskbar Windows, terutama setelah menutup dan membuka kembali aplikasi atau setelah restart komputer.

---

## Solusi yang Sudah Diterapkan

Saya telah melakukan perubahan pada file berikut:

### 1. **electron/main.js**
- ✅ Menambahkan `app.setAppUserModelId('com.studio-pos.app')` untuk Windows
- ✅ Menambahkan icon pada splash window
- ✅ Icon sudah diset pada main window

### 2. **electron-builder.json**
- ✅ Menambahkan `installerIcon` dan `uninstallerIcon`
- ✅ Menambahkan `createDesktopShortcut` dan `createStartMenuShortcut`
- ✅ Menambahkan `shortcutName: "Studio POS"`
- ✅ Menambahkan konfigurasi portable build

---

## Langkah-Langkah yang Harus Dilakukan

### **Langkah 1: Rebuild Aplikasi**

Jalankan perintah berikut untuk rebuild aplikasi dengan konfigurasi baru:

```bash
npm run electron:dist
```

Tunggu hingga proses build selesai. File installer akan berada di folder `build-output/`.

---

### **Langkah 2: Uninstall Aplikasi Lama**

1. Buka **Settings** → **Apps** → **Apps & features**
2. Cari **Studio POS**
3. Klik **Uninstall**
4. Ikuti wizard uninstall

---

### **Langkah 3: Hapus Icon dari Taskbar**

1. Klik kanan icon Studio POS di taskbar
2. Pilih **Unpin from taskbar**

---

### **Langkah 4: Clear Icon Cache Windows**

**Cara Otomatis (Recommended):**

1. Buka folder `scripts/`
2. **Klik kanan** file `clear-icon-cache.bat`
3. Pilih **"Run as administrator"**
4. Tunggu hingga selesai

**Cara Manual:**

Buka PowerShell sebagai Administrator dan jalankan:

```powershell
# Stop Explorer
taskkill /f /im explorer.exe

# Clear icon cache
cd $env:LOCALAPPDATA
del IconCache.db /a
del Microsoft\Windows\Explorer\iconcache_*.db /a
del Microsoft\Windows\Explorer\thumbcache_*.db /a

# Clear IE cache
ie4uinit.exe -show
ie4uinit.exe -ClearIconCache

# Restart Explorer
start explorer.exe
```

---

### **Langkah 5: Install Aplikasi Baru**

1. Buka folder `build-output/`
2. Jalankan installer **Studio POS-1.0.0-x64.exe**
3. Ikuti wizard instalasi
4. Centang **"Run Studio POS"** di akhir instalasi

---

### **Langkah 6: Pin ke Taskbar**

1. Aplikasi akan terbuka otomatis
2. Klik kanan icon Studio POS di taskbar
3. Pilih **"Pin to taskbar"**

---

### **Langkah 7: Test Icon Persistence**

1. **Tutup** aplikasi Studio POS
2. **Tunggu** 5 detik
3. **Periksa** icon di taskbar - harus tetap icon Studio POS, bukan Electron
4. **Klik** icon di taskbar untuk membuka aplikasi
5. **Tutup** lagi dan buka lagi - icon harus tetap sama
6. **Restart** komputer
7. **Periksa** lagi - icon harus tetap sama

---

## Mengapa Ini Terjadi?

Windows menggunakan **App User Model ID (AUMID)** untuk mengidentifikasi aplikasi. Tanpa AUMID yang tepat:

- Windows menganggap setiap instance sebagai aplikasi berbeda
- Icon kembali ke default Electron
- Taskbar menampilkan multiple entries untuk app yang sama

**Solusi:** Set AUMID yang konsisten di semua tempat:
- `app.setAppUserModelId()` di main.js
- `appId` di electron-builder.json
- Icon di semua windows

---

## Troubleshooting

### Icon Masih Berubah ke Electron

**Solusi:**
1. Pastikan sudah uninstall aplikasi lama
2. Clear icon cache lagi (jalankan script clear-icon-cache.bat)
3. Restart komputer
4. Install ulang aplikasi baru

---

### Multiple Icon di Taskbar

**Solusi:**
1. Tutup semua instance Studio POS
2. Unpin semua icon Studio POS dari taskbar
3. Clear icon cache
4. Buka aplikasi dan pin lagi

---

### Icon Hilang Setelah Restart

**Solusi:**
1. Periksa file icon ada di: `C:\Program Files\Studio POS\resources\app\electron\assets\icon.ico`
2. Jika tidak ada, reinstall aplikasi
3. Clear icon cache
4. Pin ulang ke taskbar

---

## File yang Diubah

1. ✅ `electron/main.js` - Baris 46-48 (setAppUserModelId)
2. ✅ `electron/main.js` - Baris 1308 (splash window icon)
3. ✅ `electron/main.js` - Baris 1346 (main window icon)
4. ✅ `electron-builder.json` - Konfigurasi NSIS dan shortcuts

---

## Script Helper

Saya telah membuat script untuk membantu:

- **`scripts/clear-icon-cache.bat`** - Clear icon cache Windows (jalankan sebagai Admin)
- **`scripts/clear-icon-cache.ps1`** - PowerShell script untuk clear cache

---

## Catatan Penting

⚠️ **HARUS REBUILD** - Perubahan tidak akan berlaku sampai Anda rebuild aplikasi dengan `npm run electron:dist`

⚠️ **HARUS REINSTALL** - Install ulang aplikasi setelah rebuild

⚠️ **CLEAR CACHE** - Selalu clear icon cache sebelum install ulang

⚠️ **RESTART EXPLORER** - Restart Windows Explorer setelah clear cache

---

## Verifikasi

Setelah semua langkah, pastikan:

- ✅ Icon benar saat aplikasi berjalan
- ✅ Icon benar saat di-pin ke taskbar
- ✅ Icon tetap setelah tutup aplikasi
- ✅ Icon tetap setelah restart komputer
- ✅ Hanya satu entry di taskbar saat app buka
- ✅ Klik icon taskbar membuka app dengan benar

---

## Bantuan Tambahan

Jika masih ada masalah, lihat dokumentasi lengkap di:
- **TASKBAR_ICON_FIX.md** - Dokumentasi teknis lengkap

---

**Terakhir Diperbarui:** 3 November 2025  
**Status:** ✅ Siap untuk rebuild dan testing
