# 🚀 Panduan Migrasi Database Setelah Build

## 🎯 Tujuan
Migrasi/restore database `full_backup.sql` ketika aplikasi sudah di-build dan siap production

---

## 📋 Prasyarat

- ✅ Aplikasi sudah di-build (`npm run build`)
- ✅ PostgreSQL sudah terinstall dan running
- ✅ File `full_backup.sql` sudah tersedia
- ✅ Username & password PostgreSQL diketahui

---

## 🔄 Alur Migrasi (Production)

```
┌─────────────────────────────────────────────────────────────┐
│                    PRODUCTION FLOW                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. Build aplikasi                                         │
│     └─ npm run build                                       │
│                                                             │
│  2. Persiapan database                                     │
│     └─ Buat database baru                                  │
│     └─ Restore backup                                      │
│                                                             │
│  3. Konfigurasi aplikasi                                   │
│     └─ Update .env dengan DB connection                    │
│                                                             │
│  4. Deploy aplikasi                                        │
│     └─ npm run electron:build (untuk packaging)            │
│     └─ Atau jalankan dist/ folder                          │
│                                                             │
│  5. Verifikasi                                             │
│     └─ Test aplikasi dengan data dari backup               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Langkah-Langkah Migrasi

### STEP 1: Persiapkan Database (5 menit)

#### 1.1 Buka Command Prompt

```bash
# Windows
Win+R → cmd → Enter

# Linux/Mac
Buka Terminal
```

#### 1.2 Buat Database Baru

```bash
# Login ke PostgreSQL
psql -U postgres

# Di dalam psql, buat database baru
CREATE DATABASE studio_pos_prod;

# Keluar
\q
```

#### 1.3 Restore Backup

```bash
# Navigasi ke folder backup
cd "c:\Main Folder\Downloads\studio-post\studio-pos\database"

# Restore backup ke database baru
psql -U postgres -d studio_pos_prod < full_backup.sql
```

**Tunggu sampai selesai** (akan muncul banyak output)

#### 1.4 Verifikasi Database

```bash
# Cek tabel ada
psql -U postgres -d studio_pos_prod -c "\dt"

# Output harus menunjukkan 25 tabel
```

---

### STEP 2: Update Konfigurasi Aplikasi (2 menit)

#### 2.1 Edit File `.env`

Buka file: `c:\Main Folder\Downloads\studio-post\studio-pos\.env`

**Ubah konfigurasi database:**

```env
# SEBELUM (development)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123

# SESUDAH (production)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos_prod
DB_USER=postgres
DB_PASSWORD=123
```

**Simpan file.**

---

### STEP 3: Rebuild Aplikasi (jika ada perubahan .env)

```bash
# Navigasi ke folder aplikasi
cd "c:\Main Folder\Downloads\studio-post\studio-pos"

# Rebuild aplikasi
npm run build
```

---

### STEP 4: Deploy & Jalankan Aplikasi

#### Opsi A: Jalankan dari dist/ folder (Development)

```bash
# Jalankan Electron app
npm run electron:start
```

#### Opsi B: Package sebagai Executable (Production)

```bash
# Build Electron app sebagai .exe
npm run electron:build

# File executable akan ada di: dist/
# Jalankan file .exe tersebut
```

---

### STEP 5: Verifikasi Aplikasi

#### 5.1 Cek Console Log

1. Buka aplikasi
2. Tekan **F12** untuk buka Developer Tools
3. Buka tab **Console**
4. Cari pesan:
   ```
   ✅ Connected to PostgreSQL database
   ```

#### 5.2 Test Data

1. Buka halaman **Transaksi**
2. Seharusnya menampilkan data dari backup
3. Cek tab **Penjualan Kasir** - seharusnya ada data transaksi

#### 5.3 Test Fungsi Utama

- ✅ Buka halaman **Produk** - seharusnya ada data
- ✅ Buka halaman **Pelanggan** - seharusnya ada data
- ✅ Buka halaman **Pesanan** - seharusnya ada data
- ✅ Coba buat transaksi kasir baru
- ✅ Cek database untuk verifikasi data tersimpan

---

## 🔧 Troubleshooting

### ❌ Error: "Database does not exist"

**Penyebab:** Database belum dibuat atau nama salah

**Solusi:**
```bash
# Cek database ada
psql -U postgres -l | grep studio_pos_prod

# Jika tidak ada, buat ulang
psql -U postgres -c "CREATE DATABASE studio_pos_prod;"
psql -U postgres -d studio_pos_prod < full_backup.sql
```

### ❌ Error: "Connection refused"

**Penyebab:** PostgreSQL tidak running

**Solusi:**
```bash
# Windows - restart PostgreSQL
net stop postgresql-x64-15
net start postgresql-x64-15

# Linux
sudo systemctl restart postgresql

# Test koneksi
psql -U postgres -c "SELECT 1;"
```

### ❌ Error: "invalid input syntax for type json"

**Penyebab:** JSONB field tidak compatible

**Solusi:**
```bash
# Ini biasanya normal, lanjutkan restore
# Jika stuck, gunakan:
psql -U postgres -d studio_pos_prod < full_backup.sql 2>&1 | tee restore.log

# Cek log file
type restore.log
```

### ❌ Aplikasi tidak connect ke database

**Penyebab:** .env tidak ter-update atau build belum di-refresh

**Solusi:**
1. Cek file `.env` - pastikan `DB_NAME=studio_pos_prod`
2. Rebuild aplikasi: `npm run build`
3. Restart aplikasi
4. Cek console log (F12)

### ❌ Data tidak muncul di aplikasi

**Penyebab:** Database benar tapi query error

**Solusi:**
```bash
# Cek data di database
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) FROM orders;"
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) FROM products;"

# Cek console log aplikasi (F12 → Console)
# Lihat error message
```

---

## 📊 Checklist Migrasi

### Database Setup
- [ ] PostgreSQL running
- [ ] Database `studio_pos_prod` dibuat
- [ ] Backup di-restore ke database baru
- [ ] Verifikasi: 25 tabel ada
- [ ] Verifikasi: data ada di tabel

### Aplikasi Setup
- [ ] File `.env` di-update dengan `DB_NAME=studio_pos_prod`
- [ ] Aplikasi di-rebuild: `npm run build`
- [ ] Aplikasi di-jalankan: `npm run electron:start`
- [ ] Console log menunjukkan koneksi berhasil
- [ ] Data muncul di aplikasi

### Testing
- [ ] Halaman Produk menampilkan data
- [ ] Halaman Pelanggan menampilkan data
- [ ] Halaman Pesanan menampilkan data
- [ ] Halaman Transaksi menampilkan data
- [ ] Buat transaksi kasir baru
- [ ] Data tersimpan di database

---

## 🎯 Command Reference

### Database Setup

```bash
# 1. Buat database
psql -U postgres -c "CREATE DATABASE studio_pos_prod;"

# 2. Restore backup
psql -U postgres -d studio_pos_prod < full_backup.sql

# 3. Verifikasi
psql -U postgres -d studio_pos_prod -c "\dt"
```

### Aplikasi Setup

```bash
# 1. Update .env
# (Edit file dengan text editor)

# 2. Rebuild aplikasi
npm run build

# 3. Jalankan aplikasi
npm run electron:start
```

### Verifikasi

```bash
# Cek database
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) FROM orders;"

# Cek aplikasi
# Buka F12 → Console, cari "Connected to PostgreSQL"
```

---

## 📋 Contoh Konfigurasi Lengkap

### .env (Production)

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos_prod
DB_USER=postgres
DB_PASSWORD=123

# Aplikasi
NODE_ENV=production
VITE_API_URL=http://localhost:3000
```

### Database

```bash
# Buat database
CREATE DATABASE studio_pos_prod;

# Restore backup
psql -U postgres -d studio_pos_prod < full_backup.sql

# Verifikasi
psql -U postgres -d studio_pos_prod -c "\dt"
```

### Aplikasi

```bash
# Build
npm run build

# Jalankan
npm run electron:start

# Atau package
npm run electron:build
```

---

## 🔐 Security Notes (Production)

### 1. Ubah Password PostgreSQL

```bash
psql -U postgres

ALTER USER postgres WITH PASSWORD 'strong_password_123!@#';

\q
```

### 2. Buat User Terpisah (Optional)

```bash
psql -U postgres

CREATE USER studio_user WITH PASSWORD 'user_password_123';

GRANT ALL PRIVILEGES ON DATABASE studio_pos_prod TO studio_user;

\q
```

### 3. Update .env dengan User Baru

```env
DB_USER=studio_user
DB_PASSWORD=user_password_123
```

### 4. Backup Database Secara Berkala

```bash
# Backup harian
pg_dump -U postgres -d studio_pos_prod > backup_$(date +%Y%m%d).sql

# Backup mingguan
pg_dump -U postgres -d studio_pos_prod > backup_weekly_$(date +%Y%m%d).sql
```

---

## 📊 Monitoring

### Cek Database Size

```bash
psql -U postgres -d studio_pos_prod -c "SELECT pg_size_pretty(pg_database_size('studio_pos_prod'));"
```

### Cek Tabel Size

```bash
psql -U postgres -d studio_pos_prod -c "SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) FROM pg_tables WHERE schemaname='public' ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;"
```

### Cek Koneksi

```bash
psql -U postgres -d studio_pos_prod -c "SELECT datname, count(*) FROM pg_stat_activity GROUP BY datname;"
```

---

## 🚀 Deployment Options

### Option 1: Local Deployment (Recommended untuk awal)

```bash
# 1. Setup database di komputer yang sama
# 2. Build aplikasi
npm run build

# 3. Jalankan
npm run electron:start
```

### Option 2: Network Deployment

```bash
# 1. Setup database di server komputer lain
# 2. Update .env dengan IP server
DB_HOST=192.168.1.100

# 3. Build aplikasi
npm run build

# 4. Jalankan di client
npm run electron:start
```

### Option 3: Package sebagai Executable

```bash
# 1. Build aplikasi
npm run build

# 2. Package sebagai .exe
npm run electron:build

# 3. Distribusikan file .exe ke client
# 4. Client jalankan .exe
```

---

## 📞 Support

Jika ada masalah:

1. **Cek database:** `psql -U postgres -l | grep studio_pos_prod`
2. **Cek koneksi:** `psql -U postgres -d studio_pos_prod -c "SELECT 1;"`
3. **Cek aplikasi:** Buka F12 → Console, cari error message
4. **Cek log:** `C:\Program Files\PostgreSQL\15\data\log\`

---

## 📚 Referensi

- **Database Backup:** `database/full_backup.sql`
- **Database Structure:** `database/DATABASE_STRUCTURE.md`
- **Network Setup:** `NETWORK_CONNECTION_GUIDE.md`
- **Restore Guide:** `RESTORE_BACKUP_GUIDE.md`

---

Generated: 2025-11-08
Version: Studio POS v1.0 - Production Ready
