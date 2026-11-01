# 🖥️ Panduan Setup Server dari Awal (Fresh PostgreSQL)

## 🎯 Tujuan
Setup server PostgreSQL dari awal dengan fresh install dan restore database dari backup

---

## 📋 Prasyarat

- ✅ PostgreSQL sudah terinstall (fresh, belum ada database)
- ✅ File `full_backup.sql` sudah tersedia
- ✅ Firewall sudah dikonfigurasi (port 5432 allow)
- ✅ Komputer server sudah siap

---

## 🔄 Alur Setup Server

```
┌─────────────────────────────────────────────────────────────┐
│                    SERVER SETUP FLOW                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. Verifikasi PostgreSQL terinstall                       │
│     └─ Test koneksi                                        │
│                                                             │
│  2. Konfigurasi PostgreSQL untuk network                   │
│     └─ Edit postgresql.conf                               │
│     └─ Edit pg_hba.conf                                   │
│     └─ Restart PostgreSQL                                 │
│                                                             │
│  3. Konfigurasi Firewall                                   │
│     └─ Allow port 5432                                    │
│                                                             │
│  4. Restore database dari backup                           │
│     └─ Buat database baru                                 │
│     └─ Restore full_backup.sql                            │
│                                                             │
│  5. Verifikasi database                                    │
│     └─ Cek tabel ada                                      │
│     └─ Cek data ada                                       │
│                                                             │
│  6. Dapatkan IP address server                             │
│     └─ Untuk client connect                               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 STEP 1: Verifikasi PostgreSQL Terinstall

### 1.1 Buka Command Prompt

**Di server, tekan:**
```
Win+R → cmd → Enter
```

---

### 1.2 Test Koneksi PostgreSQL

**Di Command Prompt, ketik:**

```bash
psql -U postgres -c "SELECT 1;"
```

**Jika berhasil, akan muncul:**
```
?column?
----------
        1
(1 row)
```

**Jika error "command not found":**
- PostgreSQL belum di-install
- Atau PATH belum di-set
- Install PostgreSQL terlebih dahulu

---

### 1.3 Cek Versi PostgreSQL

```bash
psql --version
```

**Output:**
```
psql (PostgreSQL) 15.0
```

---

## 🚀 STEP 2: Konfigurasi PostgreSQL untuk Network

### 2.1 Edit File `postgresql.conf`

**Lokasi file:**
```
C:\Program Files\PostgreSQL\15\data\postgresql.conf
```

**Buka file dengan text editor (Notepad atau VSCode)**

**Cari baris (gunakan Ctrl+F):**
```ini
#listen_addresses = 'localhost'
```

**Ubah menjadi:**
```ini
listen_addresses = '*'
```

**Simpan file (Ctrl+S).**

---

### 2.2 Edit File `pg_hba.conf`

**Lokasi file:**
```
C:\Program Files\PostgreSQL\15\data\pg_hba.conf
```

**Buka file dengan text editor**

**Scroll ke bawah, cari baris:**
```ini
# IPv4 local connections:
host    all             all             127.0.0.1/32            md5
```

**Tambahkan baris baru di bawahnya:**
```ini
# IPv4 remote connections
host    all             all             0.0.0.0/0               md5
```

**Atau lebih aman, gunakan subnet spesifik:**
```ini
# IPv4 remote connections (hanya dari subnet 192.168.1.0/24)
host    all             all             192.168.1.0/24          md5
```

**Simpan file (Ctrl+S).**

---

### 2.3 Restart PostgreSQL

**Di Command Prompt as Administrator:**

```bash
net stop postgresql-x64-15
net start postgresql-x64-15
```

**Output:**
```
The PostgreSQL Database Server 15 service is stopping.
The PostgreSQL Database Server 15 service has stopped.
The PostgreSQL Database Server 15 service is starting.
The PostgreSQL Database Server 15 service has started successfully.
```

---

## 🚀 STEP 3: Konfigurasi Firewall

### 3.1 Buka Windows Defender Firewall

1. Tekan `Win+R`
2. Ketik `wf.msc`
3. Tekan Enter

---

### 3.2 Buat Inbound Rule untuk PostgreSQL

1. Klik **Inbound Rules** (di sebelah kiri)
2. Klik **New Rule** (di sebelah kanan)
3. Pilih **Port** → **Next**
4. Pilih **TCP** → Ketik Port: **5432** → **Next**
5. Pilih **Allow the connection** → **Next**
6. Centang semua (Domain, Private, Public) → **Next**
7. Beri nama: **PostgreSQL** → **Finish**

---

### 3.3 Verifikasi Rule Sudah Dibuat

1. Di Inbound Rules, cari "PostgreSQL"
2. Seharusnya ada dengan status "Enabled"

---

## 🚀 STEP 4: Restore Database dari Backup

### 4.1 Persiapkan File Backup

**Pastikan file `full_backup.sql` sudah ada di:**
```
c:\Main Folder\Downloads\studio-post\studio-pos\database\full_backup.sql
```

---

### 4.2 Buat Database Baru

**Di Command Prompt:**

```bash
# Login ke PostgreSQL
psql -U postgres

# Di dalam psql, buat database baru
CREATE DATABASE studio_pos_prod;

# Keluar
\q
```

---

### 4.3 Restore Backup

**Di Command Prompt:**

```bash
# Navigasi ke folder backup
cd "c:\Main Folder\Downloads\studio-post\studio-pos\database"

# Restore backup
psql -U postgres -d studio_pos_prod < full_backup.sql
```

**Tunggu sampai selesai** (akan muncul banyak output):
```
CREATE EXTENSION
CREATE TYPE
CREATE TABLE
...
(banyak output)
...
```

**Jika ada warning tentang JSON, itu normal. Lanjutkan.**

---

### 4.4 Verifikasi Restore Berhasil

**Di Command Prompt:**

```bash
# Cek tabel ada
psql -U postgres -d studio_pos_prod -c "\dt"
```

**Output seharusnya:**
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

**Jika ada 25 tabel, restore berhasil! ✅**

---

### 4.5 Verifikasi Data Ada

```bash
# Cek jumlah data di beberapa tabel
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) as total_orders FROM orders;"
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) as total_products FROM products;"
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) as total_customers FROM customers;"
```

**Output seharusnya menampilkan jumlah data.**

---

## 🚀 STEP 5: Dapatkan IP Address Server

### 5.1 Buka Command Prompt

```bash
ipconfig
```

---

### 5.2 Cari IPv4 Address

**Output:**
```
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : 
   IPv4 Address. . . . . . . . . . . : 192.168.1.100
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.1.1
```

💾 **Catat IP address ini** (contoh: `192.168.1.100`)

---

## ✅ Verifikasi Server Setup Lengkap

### Checklist

- [ ] PostgreSQL running
- [ ] postgresql.conf sudah diubah (`listen_addresses = '*'`)
- [ ] pg_hba.conf sudah diubah (tambah remote connection)
- [ ] PostgreSQL sudah di-restart
- [ ] Firewall sudah dikonfigurasi (port 5432 allow)
- [ ] Database `studio_pos_prod` sudah dibuat
- [ ] Backup sudah di-restore
- [ ] 25 tabel ada
- [ ] Data ada di tabel
- [ ] IP address server sudah diketahui (192.168.1.100)

---

## 🧪 Test Server Setup

### Test 1: Cek PostgreSQL Running

```bash
psql -U postgres -c "SELECT 1;"
```

**Output:**
```
?column?
----------
        1
```

---

### Test 2: Cek Database Ada

```bash
psql -U postgres -l | grep studio_pos_prod
```

**Output:**
```
studio_pos_prod | postgres | UTF8 | en_US.UTF-8 | en_US.UTF-8 |
```

---

### Test 3: Cek Tabel Ada

```bash
psql -U postgres -d studio_pos_prod -c "\dt"
```

**Output:**
```
List of relations
Schema |        Name         | Type  | Owner
-------+---------------------+-------+--------
public | cashier_transaction | table | postgres
...
(25 rows)
```

---

### Test 4: Cek Data Ada

```bash
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) FROM orders;"
```

**Output:**
```
count
-------
  150
```

---

### Test 5: Cek Network Listening

```bash
netstat -an | findstr 5432
```

**Output:**
```
TCP    0.0.0.0:5432           0.0.0.0:0              LISTENING
```

**Jika ada output, PostgreSQL listening pada port 5432! ✅**

---

## 📋 Quick Command Reference

### Setup PostgreSQL

```bash
# 1. Test koneksi
psql -U postgres -c "SELECT 1;"

# 2. Buat database
psql -U postgres -c "CREATE DATABASE studio_pos_prod;"

# 3. Restore backup
psql -U postgres -d studio_pos_prod < full_backup.sql

# 4. Verifikasi
psql -U postgres -d studio_pos_prod -c "\dt"
```

### Verifikasi Server

```bash
# Cek PostgreSQL running
psql -U postgres -c "SELECT 1;"

# Cek database ada
psql -U postgres -l | grep studio_pos_prod

# Cek tabel ada
psql -U postgres -d studio_pos_prod -c "\dt"

# Cek data ada
psql -U postgres -d studio_pos_prod -c "SELECT COUNT(*) FROM orders;"

# Cek network listening
netstat -an | findstr 5432

# Dapatkan IP address
ipconfig
```

---

## 🔧 Troubleshooting

### ❌ Error: "psql: command not found"

**Penyebab:** PostgreSQL PATH belum di-set

**Solusi:**
1. Buka Environment Variables
2. Tambahkan: `C:\Program Files\PostgreSQL\15\bin` ke PATH
3. Restart Command Prompt

---

### ❌ Error: "FATAL: role "postgres" does not exist"

**Penyebab:** PostgreSQL belum di-initialize

**Solusi:**
1. Reinstall PostgreSQL
2. Pastikan memilih username "postgres" saat install

---

### ❌ Error: "Connection refused"

**Penyebab:** PostgreSQL tidak running

**Solusi:**
```bash
# Restart PostgreSQL
net stop postgresql-x64-15
net start postgresql-x64-15

# Verifikasi
psql -U postgres -c "SELECT 1;"
```

---

### ❌ Error: "Database does not exist"

**Penyebab:** Database belum dibuat

**Solusi:**
```bash
# Buat database
psql -U postgres -c "CREATE DATABASE studio_pos_prod;"

# Restore backup
psql -U postgres -d studio_pos_prod < full_backup.sql
```

---

### ❌ Error: "invalid input syntax for type json"

**Penyebab:** Normal saat restore, lanjutkan

**Solusi:**
- Ini adalah warning, bukan error
- Lanjutkan restore
- Restore akan selesai dengan benar

---

### ❌ Firewall tidak bisa diakses

**Penyebab:** User tidak punya admin access

**Solusi:**
1. Buka Command Prompt as Administrator
2. Jalankan: `wf.msc`
3. Atau gunakan PowerShell as Administrator

---

## 📊 Contoh Lengkap Setup Server

### Scenario: Fresh PostgreSQL Install

**Step 1: Verifikasi PostgreSQL**
```bash
psql -U postgres -c "SELECT 1;"
```

**Step 2: Edit postgresql.conf**
```
C:\Program Files\PostgreSQL\15\data\postgresql.conf
listen_addresses = '*'
```

**Step 3: Edit pg_hba.conf**
```
C:\Program Files\PostgreSQL\15\data\pg_hba.conf
host    all    all    0.0.0.0/0    md5
```

**Step 4: Restart PostgreSQL**
```bash
net stop postgresql-x64-15
net start postgresql-x64-15
```

**Step 5: Konfigurasi Firewall**
- Windows Defender Firewall → Inbound Rules → New Rule
- Port 5432 → Allow

**Step 6: Buat Database**
```bash
psql -U postgres -c "CREATE DATABASE studio_pos_prod;"
```

**Step 7: Restore Backup**
```bash
cd "c:\Main Folder\Downloads\studio-post\studio-pos\database"
psql -U postgres -d studio_pos_prod < full_backup.sql
```

**Step 8: Verifikasi**
```bash
psql -U postgres -d studio_pos_prod -c "\dt"
```

**Step 9: Dapatkan IP**
```bash
ipconfig
```

---

## 🎯 Setelah Setup Server Selesai

### Server Siap Digunakan Untuk:

1. ✅ Client aplikasi connect dari komputer lain
2. ✅ Multiple client connect ke database yang sama
3. ✅ Backup database secara berkala
4. ✅ Monitor database performance

### Informasi yang Diperlukan Client:

```
DB_HOST=192.168.1.100  (IP server Anda)
DB_PORT=5432
DB_NAME=studio_pos_prod
DB_USER=postgres
DB_PASSWORD=123
```

---

## 📞 Support

Jika ada masalah:

1. **Cek PostgreSQL:** `psql -U postgres -c "SELECT 1;"`
2. **Cek database:** `psql -U postgres -l | grep studio_pos_prod`
3. **Cek tabel:** `psql -U postgres -d studio_pos_prod -c "\dt"`
4. **Cek network:** `netstat -an | findstr 5432`
5. **Cek firewall:** Windows Defender Firewall → Inbound Rules

---

Generated: 2025-11-08
Version: Studio POS v1.0 - Server Setup
