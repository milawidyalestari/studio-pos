# 📦 Panduan Restore Backup Database (full_backup.sql)

## 🎯 Tujuan
Migrasi/restore file `full_backup.sql` ke PostgreSQL di komputer lain

---

## 📋 Prasyarat

- ✅ File `full_backup.sql` sudah ada
- ✅ PostgreSQL sudah terinstall di komputer tujuan
- ✅ PostgreSQL sudah running
- ✅ Username & password PostgreSQL diketahui

---

## 🚀 Metode 1: Restore ke Database Baru (Recommended)

### Step 1: Buat Database Baru

**Di komputer tujuan, buka Command Prompt:**

```bash
# Login ke PostgreSQL
psql -U postgres

# Di dalam psql, buat database baru
CREATE DATABASE studio_pos_new;

# Keluar dari psql
\q
```

### Step 2: Restore Backup

```bash
# Restore file backup ke database baru
psql -U postgres -d studio_pos_new < full_backup.sql
```

**Jika berhasil, akan muncul:**
```
CREATE EXTENSION
CREATE TYPE
CREATE TABLE
...
(banyak output)
...
```

### Step 3: Verifikasi

```bash
# Login ke database baru
psql -U postgres -d studio_pos_new

# Cek tabel
\dt

# Cek jumlah baris di tabel utama
SELECT COUNT(*) FROM orders;
SELECT COUNT(*) FROM products;
SELECT COUNT(*) FROM customers;

# Keluar
\q
```

---

## 🚀 Metode 2: Restore ke Database Existing (Hati-hati!)

### ⚠️ PERINGATAN
Metode ini akan **menghapus semua data** di database existing!

### Step 1: Drop Database Existing

```bash
psql -U postgres

# Drop database lama
DROP DATABASE IF EXISTS studio_pos;

# Buat database baru
CREATE DATABASE studio_pos;

# Keluar
\q
```

### Step 2: Restore Backup

```bash
psql -U postgres -d studio_pos < full_backup.sql
```

---

## 🚀 Metode 3: Restore dari File Remote (Network)

### Jika file backup di komputer lain

**Step 1: Copy file backup ke komputer tujuan**

```bash
# Windows - gunakan Command Prompt
copy \\192.168.1.50\shared\full_backup.sql C:\temp\

# Linux - gunakan scp
scp user@192.168.1.50:/path/to/full_backup.sql /tmp/
```

**Step 2: Restore seperti biasa**

```bash
psql -U postgres -d studio_pos < C:\temp\full_backup.sql
```

---

## 🔧 Metode 4: Restore dengan Progress Bar

### Menggunakan `pg_restore` (untuk format custom)

Jika backup dalam format custom (`.dump`):

```bash
pg_restore -U postgres -d studio_pos -v full_backup.dump
```

Opsi:
- `-v` = verbose (tampilkan progress)
- `-j 4` = parallel restore (4 jobs)
- `--no-owner` = abaikan owner

---

## 📊 Troubleshooting

### ❌ Error: "database "studio_pos" already exists"

**Solusi:**
```bash
# Drop database lama dulu
psql -U postgres -c "DROP DATABASE IF EXISTS studio_pos;"

# Atau gunakan nama database berbeda
psql -U postgres -d studio_pos_new < full_backup.sql
```

### ❌ Error: "permission denied"

**Solusi:**
```bash
# Pastikan file backup readable
# Windows
icacls full_backup.sql /grant Everyone:F

# Linux
chmod 644 full_backup.sql
```

### ❌ Error: "role "postgres" does not exist"

**Solusi:**
```bash
# Edit file backup, ganti owner
# Buka full_backup.sql dengan text editor
# Cari baris: ALTER ROLE postgres
# Ganti dengan username yang ada

# Atau gunakan flag --no-owner
pg_restore --no-owner -U postgres -d studio_pos full_backup.sql
```

### ❌ Error: "connection refused"

**Solusi:**
```bash
# Pastikan PostgreSQL running
# Windows
net start postgresql-x64-15

# Linux
sudo systemctl start postgresql

# Test koneksi
psql -U postgres -c "SELECT 1;"
```

### ❌ Error: "invalid input syntax for type json"

**Solusi:**
```bash
# Ini normal jika ada JSONB fields
# Lanjutkan restore, biasanya akan selesai
# Jika stuck, gunakan:

psql -U postgres -d studio_pos < full_backup.sql 2>&1 | tee restore.log
```

---

## ✅ Verifikasi Restore Berhasil

### Check 1: Database Exists

```bash
psql -U postgres -l | grep studio_pos
```

**Output:**
```
studio_pos | postgres | UTF8 | en_US.UTF-8 | en_US.UTF-8 |
```

### Check 2: Tabel Ada

```bash
psql -U postgres -d studio_pos -c "\dt"
```

**Output:**
```
List of relations
Schema |        Name         | Type  | Owner
-------+---------------------+-------+--------
public | cashier_transaction | table | postgres
public | categories          | table | postgres
public | customers           | table | postgres
...
(25 rows)
```

### Check 3: Data Ada

```bash
psql -U postgres -d studio_pos -c "SELECT COUNT(*) as total_orders FROM orders;"
```

**Output:**
```
total_orders
--------------
        150
```

### Check 4: Struktur Lengkap

```bash
psql -U postgres -d studio_pos -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';"
```

**Output:**
```
count
-------
   25
(1 row)
```

---

## 📋 Checklist Restore

- [ ] PostgreSQL sudah running
- [ ] File `full_backup.sql` sudah ada
- [ ] Database baru sudah dibuat (atau existing akan di-drop)
- [ ] Command restore sudah dijalankan
- [ ] Tidak ada error di output
- [ ] Verifikasi: tabel ada
- [ ] Verifikasi: data ada
- [ ] Verifikasi: jumlah tabel = 25

---

## 🎯 Quick Command Reference

### Restore ke database baru

```bash
# 1. Buat database
psql -U postgres -c "CREATE DATABASE studio_pos_new;"

# 2. Restore backup
psql -U postgres -d studio_pos_new < full_backup.sql

# 3. Verifikasi
psql -U postgres -d studio_pos_new -c "\dt"
```

### Restore ke database existing (drop data lama)

```bash
# 1. Drop database lama
psql -U postgres -c "DROP DATABASE IF EXISTS studio_pos;"

# 2. Buat database baru
psql -U postgres -c "CREATE DATABASE studio_pos;"

# 3. Restore backup
psql -U postgres -d studio_pos < full_backup.sql

# 4. Verifikasi
psql -U postgres -d studio_pos -c "\dt"
```

### Restore dengan verbose output

```bash
psql -U postgres -d studio_pos < full_backup.sql 2>&1 | tee restore.log
```

---

## 🔐 Restore dengan Password

Jika PostgreSQL meminta password setiap kali:

### Opsi 1: Gunakan flag `-W`

```bash
psql -U postgres -W -d studio_pos < full_backup.sql
```

### Opsi 2: Buat `.pgpass` file

**Windows:** `C:\Users\[username]\AppData\Roaming\postgresql\pgpass.conf`

```
localhost:5432:studio_pos:postgres:123
```

**Linux/Mac:** `~/.pgpass`

```
localhost:5432:studio_pos:postgres:123
```

**Permissions:**
```bash
chmod 600 ~/.pgpass
```

Setelah itu, tidak perlu ketik password lagi:

```bash
psql -U postgres -d studio_pos < full_backup.sql
```

---

## 📊 Contoh Lengkap: Restore dari Awal

```bash
# 1. Cek PostgreSQL running
psql -U postgres -c "SELECT 1;"

# 2. Buat database baru
psql -U postgres -c "CREATE DATABASE studio_pos_restore;"

# 3. Restore backup
psql -U postgres -d studio_pos_restore < full_backup.sql

# 4. Verifikasi tabel
psql -U postgres -d studio_pos_restore -c "\dt"

# 5. Verifikasi data
psql -U postgres -d studio_pos_restore -c "SELECT COUNT(*) FROM orders;"

# 6. Verifikasi struktur
psql -U postgres -d studio_pos_restore -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';"

# Output: count = 25 (semua tabel ada)
```

---

## 🚀 Setelah Restore Berhasil

### Update Konfigurasi Aplikasi

Jika menggunakan database baru dengan nama berbeda:

**.env:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos_restore  # Ganti dengan nama database baru
DB_USER=postgres
DB_PASSWORD=123
```

### Restart Aplikasi

```bash
npm run electron:start
```

---

## 💡 Tips & Tricks

### Restore hanya struktur (tanpa data)

```bash
# Gunakan schema-only backup
psql -U postgres -d studio_pos < schema_backup.sql
```

### Restore hanya data tertentu

```bash
# Restore hanya tabel products
psql -U postgres -d studio_pos < full_backup.sql | grep -A 1000 "COPY products"
```

### Backup incremental

```bash
# Backup hanya perubahan sejak backup terakhir
pg_dump -U postgres --incremental -d studio_pos > incremental_backup.sql
```

---

## 📞 Support

Jika ada masalah:

1. Cek log PostgreSQL: `C:\Program Files\PostgreSQL\15\data\log\`
2. Cek file backup: `ls -lh full_backup.sql`
3. Test koneksi: `psql -U postgres -c "SELECT 1;"`
4. Cek disk space: `df -h` (Linux) atau `dir` (Windows)

---

Generated: 2025-11-08
Version: Studio POS v1.0
