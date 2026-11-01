# 📦 Panduan Install Aplikasi Packaged (.exe)

## 🎯 Tujuan
Menjalankan aplikasi Studio POS yang sudah di-package menjadi `.exe` di komputer lain tanpa perlu file `.env`

---

## 📋 Prasyarat

- ✅ File `.exe` aplikasi sudah ada (dari build output)
- ✅ PostgreSQL sudah terinstall di server
- ✅ Database sudah dibuat dan di-restore
- ✅ Firewall sudah dikonfigurasi (port 5432 allow)

---

## 🔄 Alur Install Packaged App

```
┌─────────────────────────────────────────────────────────────┐
│                    PACKAGED APP FLOW                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. Build aplikasi di development komputer                 │
│     └─ npm run electron:build                              │
│     └─ Hasilkan file .exe                                  │
│                                                             │
│  2. Copy file .exe ke komputer lain                        │
│     └─ Via USB, email, atau network share                  │
│                                                             │
│  3. Setup database di server                               │
│     └─ PostgreSQL running                                  │
│     └─ Database sudah dibuat                               │
│     └─ Backup sudah di-restore                             │
│                                                             │
│  4. Jalankan .exe di komputer client                       │
│     └─ Double-click file .exe                              │
│     └─ Aplikasi akan berjalan                              │
│                                                             │
│  5. Aplikasi akan auto-connect ke database                 │
│     └─ Menggunakan konfigurasi yang sudah di-build        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 STEP 1: Build Aplikasi Menjadi `.exe` (Development Komputer)

### 1.1 Pastikan `.env` Sudah Benar

**Di development komputer, buka file `.env`:**
```
c:\Main Folder\Downloads\studio-post\studio-pos\.env
```

**Konfigurasi untuk server:**
```env
# Jika database di server komputer lain
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos_network
DB_USER=postgres
DB_PASSWORD=123

# Atau jika database di localhost
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

**Simpan file.**

---

### 1.2 Build Aplikasi

**Di development komputer, buka Command Prompt:**

```bash
# Navigasi ke folder aplikasi
cd "c:\Main Folder\Downloads\studio-post\studio-pos"

# Build aplikasi
npm run build

# Package menjadi .exe
npm run electron:build
```

**Tunggu sampai selesai** (akan muncul output seperti):
```
Building electron app...
✓ Built successfully
```

---

### 1.3 Cari File `.exe`

**File `.exe` akan ada di folder:**
```
c:\Main Folder\Downloads\studio-post\studio-pos\dist\
```

**Cari file dengan nama:**
```
studio-pos.exe
atau
Studio POS.exe
```

---

### 1.4 Copy File `.exe`

**Copy file `.exe` ke media penyimpanan:**
- USB Flash Drive
- Email
- Network Share
- Cloud Storage (Google Drive, Dropbox, dll)

---

## 🚀 STEP 2: Setup Database di Server

### 2.1 Pastikan PostgreSQL Running

**Di server, buka Command Prompt:**

```bash
# Cek PostgreSQL running
psql -U postgres -c "SELECT 1;"
```

**Jika berhasil, akan muncul:**
```
?column?
----------
        1
(1 row)
```

---

### 2.2 Cek Database Ada

```bash
# Cek database
psql -U postgres -l | grep studio_pos_network
```

**Jika belum ada, buat database:**

```bash
# Buat database
psql -U postgres -c "CREATE DATABASE studio_pos_network;"

# Restore backup (jika ada)
psql -U postgres -d studio_pos_network < full_backup.sql
```

---

### 2.3 Verifikasi Database

```bash
# Cek tabel ada
psql -U postgres -d studio_pos_network -c "\dt"

# Seharusnya menampilkan 25 tabel
```

---

## 🚀 STEP 3: Install di Komputer Client

### 3.1 Copy File `.exe`

**Di komputer client:**
1. Buat folder: `C:\Program Files\StudioPOS\` (atau folder lain)
2. Copy file `.exe` ke folder tersebut

---

### 3.2 Jalankan Aplikasi

**Di komputer client:**
1. Double-click file `.exe`
2. Aplikasi akan mulai berjalan
3. Tunggu sampai aplikasi fully loaded

---

### 3.3 Verifikasi Koneksi

1. **Buka aplikasi**
2. **Tekan F12** untuk buka Developer Tools
3. **Buka tab Console**
4. **Cari pesan:**
   ```
   ✅ Connected to PostgreSQL database
   ```

Jika muncul pesan tersebut, koneksi berhasil! ✅

---

## 🧪 STEP 4: Test Aplikasi

### 4.1 Test Halaman Utama

1. **Buka halaman Produk** - seharusnya ada data
2. **Buka halaman Pelanggan** - seharusnya ada data
3. **Buka halaman Pesanan** - seharusnya ada data
4. **Buka halaman Transaksi** - seharusnya ada data

---

### 4.2 Test Buat Transaksi Baru

1. **Buka halaman Kasir**
2. **Tambahkan produk**
3. **Selesaikan transaksi**
4. **Cek database di server:**

```bash
# Di server, cek data transaksi baru
psql -U postgres -d studio_pos_network -c "SELECT COUNT(*) FROM cashier_transaction;"
```

Jika ada data baru, berarti aplikasi berhasil connect dan insert data! ✅

---

## 📋 Checklist Install Packaged App

### Development Setup ✅
- [ ] `.env` sudah dikonfigurasi dengan benar
- [ ] Aplikasi sudah di-build: `npm run build`
- [ ] Aplikasi sudah di-package: `npm run electron:build`
- [ ] File `.exe` sudah ditemukan di folder `dist/`
- [ ] File `.exe` sudah di-copy ke media penyimpanan

### Server Setup ✅
- [ ] PostgreSQL running
- [ ] Database sudah dibuat
- [ ] Backup sudah di-restore (jika ada)
- [ ] 25 tabel ada
- [ ] Data ada di tabel

### Client Setup ✅
- [ ] File `.exe` sudah di-copy ke komputer client
- [ ] File `.exe` sudah di-jalankan
- [ ] Aplikasi fully loaded
- [ ] Console log: "Connected to PostgreSQL database"

### Testing ✅
- [ ] Halaman Produk: ada data
- [ ] Halaman Pelanggan: ada data
- [ ] Halaman Pesanan: ada data
- [ ] Halaman Transaksi: ada data
- [ ] Buat transaksi baru: berhasil
- [ ] Data tersimpan di server: berhasil

---

## 🔧 Troubleshooting

### ❌ Aplikasi tidak bisa dijalankan

**Penyebab:** File `.exe` corrupt atau tidak compatible

**Solusi:**
1. Download ulang file `.exe` dari development komputer
2. Pastikan file `.exe` tidak corrupt
3. Coba jalankan dengan Run as Administrator

---

### ❌ Aplikasi tidak connect ke database

**Penyebab:** Konfigurasi database salah atau database tidak running

**Solusi:**
1. Cek database running: `psql -U postgres -c "SELECT 1;"`
2. Cek database ada: `psql -U postgres -l | grep studio_pos_network`
3. Cek firewall: port 5432 harus allow
4. Cek console log (F12 → Console) untuk error message

---

### ❌ Data tidak muncul di aplikasi

**Penyebab:** Database kosong atau query error

**Solusi:**
1. Cek database ada data: `psql -U postgres -d studio_pos_network -c "SELECT COUNT(*) FROM orders;"`
2. Restore backup jika database kosong
3. Cek console log untuk error message

---

### ❌ Aplikasi crash saat startup

**Penyebab:** Database tidak accessible atau konfigurasi error

**Solusi:**
1. Cek database connection: `psql -h [IP] -U postgres -d studio_pos_network`
2. Cek firewall: port 5432 harus allow
3. Cek PostgreSQL running
4. Rebuild aplikasi dengan `.env` yang benar

---

## 📊 Konfigurasi `.env` untuk Berbagai Skenario

### Skenario 1: Database di Localhost

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

**Build dengan konfigurasi ini, lalu jalankan `.exe` di komputer yang sama.**

---

### Skenario 2: Database di Server Network

```env
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos_network
DB_USER=postgres
DB_PASSWORD=123
```

**Build dengan konfigurasi ini, lalu jalankan `.exe` di komputer client yang terhubung ke network.**

---

### Skenario 3: Database di Cloud

```env
DB_HOST=db.company.com
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=secure_password_123
```

**Build dengan konfigurasi ini, lalu jalankan `.exe` di mana saja.**

---

## 🔐 Security Notes

### ⚠️ PENTING: Jangan Hardcode Password di `.exe`

Ketika Anda build aplikasi dengan `.env`, konfigurasi database akan di-embed ke dalam `.exe`.

**Untuk production:**
1. Gunakan environment variables
2. Atau buat file konfigurasi terpisah
3. Atau gunakan secrets management

---

### 🔒 Ubah Password Default

Jangan gunakan password default `123`. Ubah dengan password yang kuat:

```env
DB_PASSWORD=StrongPassword123!@#
```

---

## 🚀 Distribusi Multiple Client

Jika ingin menjalankan aplikasi di multiple client dengan database yang sama:

### Step 1: Build Aplikasi Sekali

```bash
# Di development komputer
npm run build
npm run electron:build
```

### Step 2: Copy `.exe` ke Semua Client

```
Client 1: Copy file .exe
Client 2: Copy file .exe
Client 3: Copy file .exe
...
```

### Step 3: Jalankan `.exe` di Setiap Client

```
Client 1: Double-click .exe → Connect ke database server
Client 2: Double-click .exe → Connect ke database server
Client 3: Double-click .exe → Connect ke database server
...
```

**Semua client akan connect ke database server yang sama!**

---

## 📍 File Locations

### Development Komputer
```
c:\Main Folder\Downloads\studio-post\studio-pos\
├── .env (konfigurasi database)
├── dist/ (build output)
│   └── studio-pos.exe (file executable)
└── electron/ (Electron config)
```

### Client Komputer
```
C:\Program Files\StudioPOS\
└── studio-pos.exe (file executable)
```

---

## 🎯 Quick Steps

### Build (Development Komputer)

```bash
# 1. Update .env
# DB_HOST=192.168.1.100
# DB_NAME=studio_pos_network

# 2. Build
npm run build

# 3. Package
npm run electron:build

# 4. Copy file .exe dari dist/ folder
```

### Install (Client Komputer)

```bash
# 1. Copy file .exe ke komputer client
# 2. Double-click file .exe
# 3. Aplikasi akan berjalan
# 4. Cek F12 → Console: "Connected to PostgreSQL database"
```

---

## 📞 Support

Jika ada masalah:

1. **Cek database:** `psql -U postgres -l | grep studio_pos_network`
2. **Cek koneksi:** `psql -h 192.168.1.100 -U postgres -d studio_pos_network`
3. **Cek firewall:** Port 5432 harus allow
4. **Cek console log:** F12 → Console, cari error message

---

Generated: 2025-11-08
Version: Studio POS v1.0 - Packaged Ready
