# ⚡ Quick Start - Koneksi Network (5 Menit)

## 🎯 Tujuan
Menghubungkan aplikasi Studio POS di komputer A dengan PostgreSQL di komputer B

---

## 📋 Yang Anda Butuhkan

- ✅ IP Address server PostgreSQL (contoh: `192.168.1.100`)
- ✅ Username & Password PostgreSQL
- ✅ Database name (default: `studio_pos`)
- ✅ Kedua komputer terhubung ke network yang sama

---

## 🚀 Langkah-Langkah (5 Menit)

### Step 1: Cek IP Server PostgreSQL (1 menit)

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

### Step 2: Konfigurasi PostgreSQL Server (2 menit)

**Di komputer server, edit file:**
- **Windows:** `C:\Program Files\PostgreSQL\15\data\postgresql.conf`
- **Linux:** `/etc/postgresql/15/main/postgresql.conf`

**Cari baris:**
```ini
#listen_addresses = 'localhost'
```

**Ubah menjadi:**
```ini
listen_addresses = '*'
```

**Simpan file, lalu restart PostgreSQL:**

```bash
# Windows (Command Prompt as Admin)
net stop postgresql-x64-15
net start postgresql-x64-15

# Linux
sudo systemctl restart postgresql
```

---

### Step 3: Update Konfigurasi di Client (1 menit)

**Di komputer client, buka file:**
```
c:\Main Folder\Downloads\studio-post\studio-pos\.env
```

**Ubah:**
```env
# SEBELUM
DB_HOST=localhost

# SESUDAH (ganti dengan IP server)
DB_HOST=192.168.1.100
```

**Simpan file.**

---

### Step 4: Test Koneksi (1 menit)

**Di komputer client, buka Command Prompt:**

```bash
psql -h 192.168.1.100 -U postgres -d studio_pos
```

**Jika berhasil, akan muncul:**
```
Password for user postgres: [ketik password]
psql (15.0)
Type "help" for help.

studio_pos=#
```

**Ketik `\q` untuk keluar.**

---

### Step 5: Restart Aplikasi

**Di komputer client:**
1. Tutup aplikasi Studio POS
2. Buka kembali aplikasi
3. Cek console log (F12 → Console)
4. Seharusnya muncul: `✅ Connected to PostgreSQL database`

---

## ✅ Selesai!

Aplikasi sudah terhubung dengan server PostgreSQL di komputer lain! 🎉

---

## 🔧 Jika Tidak Berhasil

### ❌ Error: "Connection refused"

**Solusi:**
```bash
# Di server, cek apakah PostgreSQL running
netstat -an | findstr 5432

# Jika tidak ada, restart PostgreSQL
net stop postgresql-x64-15
net start postgresql-x64-15
```

### ❌ Error: "Host is unreachable"

**Solusi:**
```bash
# Di client, ping server
ping 192.168.1.100

# Jika tidak bisa ping, cek network connectivity
# Pastikan kedua komputer di network yang sama
```

### ❌ Error: "Authentication failed"

**Solusi:**
```bash
# Pastikan password benar
# Default: postgres / 123
# Jika lupa password, reset di server:

psql -U postgres
ALTER USER postgres WITH PASSWORD 'new_password';
```

### ❌ Error: "Database does not exist"

**Solusi:**
```bash
# Di server, buat database
createdb -U postgres studio_pos

# Atau restore dari backup
psql -U postgres -d studio_pos < full_backup.sql
```

---

## 📞 Bantuan Lebih Lanjut

Lihat file: **NETWORK_CONNECTION_GUIDE.md** untuk dokumentasi lengkap

---

## 🎓 Penjelasan Singkat

| Komponen | Fungsi |
|----------|--------|
| **DB_HOST** | IP address server PostgreSQL |
| **DB_PORT** | Port PostgreSQL (default: 5432) |
| **DB_USER** | Username PostgreSQL (default: postgres) |
| **DB_PASSWORD** | Password PostgreSQL |
| **DB_NAME** | Nama database (default: studio_pos) |

---

## 📊 Contoh Konfigurasi

### Scenario: Server di 192.168.1.100

**.env di client:**
```env
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

**Test command:**
```bash
psql -h 192.168.1.100 -U postgres -d studio_pos
```

---

**Waktu Setup: ~5 menit** ⏱️

**Kesulitan: Mudah** 🟢

---

Generated: 2025-11-08
