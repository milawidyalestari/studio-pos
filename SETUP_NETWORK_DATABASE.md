# 🌐 Panduan Setup Database Network - Dari Komputer Lain

## 🎯 Tujuan
Menambahkan database baru dan connect aplikasi dari komputer lain (client) ke server PostgreSQL

---

## 📋 Prasyarat

- ✅ **Server Komputer:** PostgreSQL sudah terinstall
- ✅ **Client Komputer:** Aplikasi Studio POS sudah terinstall
- ✅ **Network:** Kedua komputer terhubung ke network yang sama (LAN/WiFi)
- ✅ **IP Address:** Sudah tahu IP address server

---

## 🔄 Alur Setup

```
┌─────────────────────────────────────────────────────────────┐
│                    NETWORK SETUP FLOW                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  SERVER KOMPUTER (192.168.1.100)                           │
│  ├─ PostgreSQL running                                     │
│  ├─ Konfigurasi listen_addresses = '*'                    │
│  ├─ Buat database baru                                    │
│  └─ Restore backup (optional)                             │
│                                                             │
│  CLIENT KOMPUTER (192.168.1.50)                            │
│  ├─ Update .env dengan IP server                          │
│  ├─ Rebuild aplikasi                                      │
│  └─ Jalankan aplikasi                                     │
│                                                             │
│  RESULT: Aplikasi connect ke database di server            │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 STEP 1: Setup Server PostgreSQL (10 menit)

### 1.1 Dapatkan IP Address Server

**Di komputer server, buka Command Prompt:**

```bash
ipconfig
```

**Cari baris:**
```
IPv4 Address . . . . . . . . . . : 192.168.1.100
```

💾 **Catat IP address ini** (contoh: `192.168.1.100`)

---

### 1.2 Edit File `postgresql.conf`

**Lokasi file:**
```
C:\Program Files\PostgreSQL\15\data\postgresql.conf
```

**Buka file dengan text editor (Notepad/VSCode)**

**Cari baris:**
```ini
#listen_addresses = 'localhost'
```

**Ubah menjadi:**
```ini
listen_addresses = '*'
```

**Simpan file.**

---

### 1.3 Edit File `pg_hba.conf`

**Lokasi file:**
```
C:\Program Files\PostgreSQL\15\data\pg_hba.conf
```

**Buka file dengan text editor**

**Tambahkan baris di akhir file:**

```ini
# IPv4 remote connections
host    all             all             0.0.0.0/0               md5
```

Atau lebih aman, gunakan subnet spesifik:
```ini
# Hanya dari subnet 192.168.1.0/24
host    all             all             192.168.1.0/24          md5
```

**Simpan file.**

---

### 1.4 Restart PostgreSQL

**Di komputer server, buka Command Prompt as Administrator:**

```bash
net stop postgresql-x64-15
net start postgresql-x64-15
```

**Atau gunakan Services:**
1. Tekan `Win+R`
2. Ketik `services.msc`
3. Cari `postgresql-x64-15`
4. Klik kanan → **Restart**

---

### 1.5 Konfigurasi Firewall

**Di komputer server, buka Windows Defender Firewall:**

1. Buka **Windows Defender Firewall** → **Advanced Settings**
2. Klik **Inbound Rules** → **New Rule**
3. Pilih **Port** → **Next**
4. Pilih **TCP** → Port: **5432** → **Next**
5. Pilih **Allow the connection** → **Next**
6. Centang semua (Domain, Private, Public) → **Next**
7. Beri nama: **"PostgreSQL"** → **Finish**

---

### 1.6 Buat Database Baru di Server

**Di komputer server, buka Command Prompt:**

```bash
# Login ke PostgreSQL
psql -U postgres

# Di dalam psql, buat database baru
CREATE DATABASE studio_pos_network;

# Keluar
\q
```

---

### 1.7 Restore Backup (Optional)

Jika ingin restore data dari backup:

```bash
# Navigasi ke folder backup
cd "c:\Main Folder\Downloads\studio-post\studio-pos\database"

# Restore backup
psql -U postgres -d studio_pos_network < full_backup.sql
```

---

### 1.8 Verifikasi Database di Server

```bash
# Cek database ada
psql -U postgres -l | grep studio_pos_network

# Cek tabel ada
psql -U postgres -d studio_pos_network -c "\dt"
```

---

## 🚀 STEP 2: Setup Client Aplikasi (5 menit)

### 2.1 Update File `.env` di Client

**Di komputer client, buka file:**
```
c:\Main Folder\Downloads\studio-post\studio-pos\.env
```

**Ubah konfigurasi database:**

```env
# SEBELUM (localhost)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123

# SESUDAH (server remote)
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos_network
DB_USER=postgres
DB_PASSWORD=123
```

**Simpan file.**

---

### 2.2 Rebuild Aplikasi di Client

**Di komputer client, buka Command Prompt:**

```bash
# Navigasi ke folder aplikasi
cd "c:\Main Folder\Downloads\studio-post\studio-pos"

# Rebuild aplikasi
npm run build
```

**Tunggu sampai selesai.**

---

### 2.3 Jalankan Aplikasi di Client

```bash
# Jalankan aplikasi
npm run electron:start
```

---

### 2.4 Verifikasi Koneksi di Client

1. **Buka aplikasi**
2. **Tekan F12** untuk buka Developer Tools
3. **Buka tab Console**
4. **Cari pesan:**
   ```
   ✅ Connected to PostgreSQL database
   ```

Jika muncul pesan tersebut, koneksi berhasil! ✅

---

## 🧪 STEP 3: Test Koneksi (5 menit)

### 3.1 Test dari Command Prompt Client

**Di komputer client, buka Command Prompt:**

```bash
# Test koneksi ke server
psql -h 192.168.1.100 -U postgres -d studio_pos_network
```

**Jika berhasil, akan muncul:**
```
Password for user postgres: [ketik password]
psql (15.0)
Type "help" for help.

studio_pos_network=#
```

**Ketik `\q` untuk keluar.**

---

### 3.2 Test Aplikasi

1. **Buka halaman Produk** - seharusnya ada data (jika restore backup)
2. **Buka halaman Pelanggan** - seharusnya ada data
3. **Buka halaman Pesanan** - seharusnya ada data
4. **Buka halaman Transaksi** - seharusnya ada data

---

### 3.3 Test Buat Transaksi Baru

1. **Buka halaman Kasir**
2. **Tambahkan produk**
3. **Selesaikan transaksi**
4. **Cek database di server:**

```bash
# Di server, cek data transaksi baru
psql -U postgres -d studio_pos_network -c "SELECT * FROM cashier_transaction ORDER BY created_at DESC LIMIT 1;"
```

Jika data ada, berarti koneksi dan insert berhasil! ✅

---

## 📋 Checklist Setup Network

### Server Setup ✅
- [ ] IP address server sudah diketahui (contoh: 192.168.1.100)
- [ ] File `postgresql.conf` sudah diubah (`listen_addresses = '*'`)
- [ ] File `pg_hba.conf` sudah diubah (tambah remote connection)
- [ ] PostgreSQL sudah di-restart
- [ ] Firewall sudah di-konfigurasi (port 5432 allow)
- [ ] Database `studio_pos_network` sudah dibuat
- [ ] Backup sudah di-restore (optional)
- [ ] Verifikasi: database ada, tabel ada

### Client Setup ✅
- [ ] File `.env` sudah diupdate dengan IP server
- [ ] Aplikasi sudah di-rebuild: `npm run build`
- [ ] Aplikasi sudah di-jalankan: `npm run electron:start`
- [ ] Console log menunjukkan koneksi berhasil
- [ ] Halaman Produk menampilkan data
- [ ] Halaman Transaksi menampilkan data

### Testing ✅
- [ ] Test koneksi dengan `psql` berhasil
- [ ] Aplikasi menampilkan data
- [ ] Buat transaksi baru berhasil
- [ ] Data tersimpan di database server

---

## 🔧 Troubleshooting

### ❌ Error: "Connection refused"

**Penyebab:** PostgreSQL tidak listening pada port 5432

**Solusi:**
```bash
# Di server, cek apakah PostgreSQL running
netstat -an | findstr 5432

# Jika tidak ada, restart PostgreSQL
net stop postgresql-x64-15
net start postgresql-x64-15
```

---

### ❌ Error: "Host is unreachable"

**Penyebab:** Firewall memblokir koneksi atau network tidak terhubung

**Solusi:**
```bash
# Di client, ping server
ping 192.168.1.100

# Jika tidak bisa ping, cek network connectivity
# Pastikan kedua komputer di network yang sama
```

---

### ❌ Error: "Authentication failed"

**Penyebab:** Username/password salah

**Solusi:**
```bash
# Di server, cek username & password
psql -U postgres

# Jika lupa password, reset
ALTER USER postgres WITH PASSWORD 'new_password';

\q
```

---

### ❌ Error: "Database does not exist"

**Penyebab:** Database belum dibuat di server

**Solusi:**
```bash
# Di server, buat database
psql -U postgres -c "CREATE DATABASE studio_pos_network;"

# Atau restore dari backup
psql -U postgres -d studio_pos_network < full_backup.sql
```

---

### ❌ Aplikasi tidak connect ke database

**Penyebab:** .env tidak ter-update atau build belum di-refresh

**Solusi:**
1. Cek file `.env` di client - pastikan `DB_HOST=192.168.1.100`
2. Rebuild aplikasi: `npm run build`
3. Restart aplikasi: `npm run electron:start`
4. Cek console log (F12 → Console)

---

### ❌ Data tidak muncul di aplikasi

**Penyebab:** Database benar tapi query error atau data kosong

**Solusi:**
```bash
# Di server, cek data
psql -U postgres -d studio_pos_network -c "SELECT COUNT(*) FROM orders;"
psql -U postgres -d studio_pos_network -c "SELECT COUNT(*) FROM products;"

# Di client, cek console log (F12 → Console)
# Lihat error message
```

---

## 🎯 Quick Command Reference

### Server Commands

```bash
# 1. Dapatkan IP
ipconfig

# 2. Restart PostgreSQL
net stop postgresql-x64-15
net start postgresql-x64-15

# 3. Buat database
psql -U postgres -c "CREATE DATABASE studio_pos_network;"

# 4. Restore backup
psql -U postgres -d studio_pos_network < full_backup.sql

# 5. Verifikasi
psql -U postgres -d studio_pos_network -c "\dt"
```

### Client Commands

```bash
# 1. Edit .env
# DB_HOST=192.168.1.100
# DB_NAME=studio_pos_network

# 2. Rebuild aplikasi
npm run build

# 3. Jalankan aplikasi
npm run electron:start

# 4. Test koneksi
psql -h 192.168.1.100 -U postgres -d studio_pos_network
```

---

## 📊 Contoh Konfigurasi Lengkap

### Server (192.168.1.100)

**postgresql.conf:**
```ini
listen_addresses = '*'
port = 5432
```

**pg_hba.conf:**
```ini
host    all             all             192.168.1.0/24          md5
```

**Database:**
```bash
CREATE DATABASE studio_pos_network;
```

### Client (192.168.1.50)

**.env:**
```env
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos_network
DB_USER=postgres
DB_PASSWORD=123
```

**Build & Run:**
```bash
npm run build
npm run electron:start
```

---

## 🔐 Security Notes

### 1. Ubah Password PostgreSQL

```bash
psql -U postgres

ALTER USER postgres WITH PASSWORD 'strong_password_123!@#';

\q
```

### 2. Buat User Terpisah (Recommended)

```bash
psql -U postgres

CREATE USER studio_user WITH PASSWORD 'user_password_123';

GRANT ALL PRIVILEGES ON DATABASE studio_pos_network TO studio_user;

\q
```

### 3. Update .env dengan User Baru

```env
DB_USER=studio_user
DB_PASSWORD=user_password_123
```

### 4. Restrict Access ke Subnet Tertentu

**Di server, edit pg_hba.conf:**
```ini
# Hanya dari subnet 192.168.1.0/24
host    all             all             192.168.1.0/24          md5
```

---

## 📞 Support

Jika ada masalah:

1. **Cek server:** `psql -U postgres -l | grep studio_pos_network`
2. **Cek koneksi:** `psql -U postgres -d studio_pos_network -c "SELECT 1;"`
3. **Cek client:** Buka F12 → Console, cari error message
4. **Cek firewall:** Port 5432 harus allow
5. **Cek network:** Ping server dari client

---

## 📚 Referensi

- **Network Guide:** `NETWORK_CONNECTION_GUIDE.md`
- **Restore Guide:** `RESTORE_BACKUP_GUIDE.md`
- **Migration Guide:** `MIGRATION_AFTER_BUILD.md`
- **Database Structure:** `database/DATABASE_STRUCTURE.md`

---

Generated: 2025-11-08
Version: Studio POS v1.0 - Network Ready
