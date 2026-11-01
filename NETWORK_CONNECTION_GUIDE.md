# 🌐 Panduan Koneksi Network - Studio POS

## Cara Menghubungkan Aplikasi dengan Server PostgreSQL di Komputer Lain

---

## 📋 Prasyarat

1. **Server PostgreSQL** sudah terinstall di komputer server
2. **Firewall** sudah dikonfigurasi untuk port PostgreSQL (default: 5432)
3. **Network** kedua komputer sudah terhubung (LAN/WiFi)
4. **IP Address** server PostgreSQL sudah diketahui

---

## 🔧 Langkah 1: Konfigurasi Server PostgreSQL

### A. Edit File `postgresql.conf`

**Lokasi file:**
- **Windows:** `C:\Program Files\PostgreSQL\[version]\data\postgresql.conf`
- **Linux:** `/etc/postgresql/[version]/main/postgresql.conf`
- **Mac:** `/Library/PostgreSQL/[version]/data/postgresql.conf`

**Cari baris:**
```ini
# listen_addresses = 'localhost'
```

**Ubah menjadi:**
```ini
listen_addresses = '*'
```

Ini memungkinkan PostgreSQL menerima koneksi dari semua IP address.

---

### B. Edit File `pg_hba.conf`

**Lokasi file:**
- **Windows:** `C:\Program Files\PostgreSQL\[version]\data\pg_hba.conf`
- **Linux:** `/etc/postgresql/[version]/main/pg_hba.conf`
- **Mac:** `/Library/PostgreSQL/[version]/data/pg_hba.conf`

**Tambahkan baris di akhir file:**

```ini
# IPv4 local connections:
host    all             all             127.0.0.1/32            md5
# IPv4 remote connections (dari network lain):
host    all             all             0.0.0.0/0               md5
# IPv6 local connections:
host    all             all             ::1/128                 md5
```

Atau lebih aman, gunakan subnet spesifik:
```ini
# Hanya dari subnet 192.168.1.0/24
host    all             all             192.168.1.0/24          md5
```

---

### C. Restart PostgreSQL

**Windows (Command Prompt as Administrator):**
```bash
net stop postgresql-x64-15
net start postgresql-x64-15
```

**Linux:**
```bash
sudo systemctl restart postgresql
```

**Mac:**
```bash
brew services restart postgresql
```

---

## 🔐 Langkah 2: Konfigurasi Firewall

### Windows Firewall

1. Buka **Windows Defender Firewall** → **Advanced Settings**
2. Klik **Inbound Rules** → **New Rule**
3. Pilih **Port** → **Next**
4. Pilih **TCP** → Port: **5432** → **Next**
5. Pilih **Allow the connection** → **Next**
6. Centang semua (Domain, Private, Public) → **Next**
7. Beri nama: "PostgreSQL" → **Finish**

### Linux (UFW)

```bash
sudo ufw allow 5432/tcp
sudo ufw reload
```

### Mac

```bash
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add /Library/PostgreSQL/[version]/bin/postgres
```

---

## 🔍 Langkah 3: Dapatkan IP Address Server

### Windows

```bash
ipconfig
```

Cari **IPv4 Address** (biasanya format: `192.168.x.x` atau `10.x.x.x`)

### Linux/Mac

```bash
ifconfig
# atau
hostname -I
```

**Contoh Output:**
```
inet 192.168.1.100
```

---

## 📝 Langkah 4: Update Konfigurasi di Aplikasi

### A. Edit File `.env`

Buka file: `c:\Main Folder\Downloads\studio-post\studio-pos\.env`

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
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

### B. Edit di Aplikasi (Jika Ada UI Setup)

1. Buka aplikasi Studio POS
2. Masuk ke **Settings** → **Database Configuration**
3. Ubah **Host** dari `localhost` ke IP server (contoh: `192.168.1.100`)
4. Klik **Test Connection**
5. Jika berhasil, klik **Save**

---

## 🧪 Langkah 5: Test Koneksi

### Dari Komputer Client

#### A. Menggunakan psql (Command Line)

```bash
psql -h 192.168.1.100 -U postgres -d studio_pos
```

**Jika berhasil, akan muncul:**
```
Password for user postgres: [masukkan password]
psql (15.0)
Type "help" for help.

studio_pos=#
```

#### B. Menggunakan aplikasi

1. Restart aplikasi Studio POS
2. Cek console log untuk pesan koneksi
3. Jika berhasil, akan muncul: `✅ Connected to PostgreSQL database`

---

## 🔒 Keamanan Koneksi Network

### ⚠️ PENTING: Gunakan SSL/TLS untuk Produksi

Untuk koneksi yang lebih aman, gunakan SSL:

#### 1. Generate SSL Certificate di Server

```bash
# Di server PostgreSQL
openssl req -new -x509 -days 365 -nodes -out server.crt -keyout server.key
```

#### 2. Update `postgresql.conf`

```ini
ssl = on
ssl_cert_file = 'server.crt'
ssl_key_file = 'server.key'
```

#### 3. Update Connection String di Client

```env
DB_SSL=require
DB_HOST=192.168.1.100
DB_PORT=5432
```

---

## 📊 Arsitektur Network

```
┌─────────────────────────────────────────────────────────────┐
│                        NETWORK (LAN)                        │
│                                                             │
│  ┌──────────────────────┐      ┌──────────────────────┐   │
│  │   CLIENT COMPUTER    │      │   SERVER COMPUTER    │   │
│  │  (Studio POS App)    │      │  (PostgreSQL)        │   │
│  │                      │      │                      │   │
│  │  IP: 192.168.1.50   │◄────►│  IP: 192.168.1.100  │   │
│  │  Port: Random       │      │  Port: 5432         │   │
│  │                      │      │                      │   │
│  └──────────────────────┘      └──────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🐛 Troubleshooting

### Error: "Connection refused"

**Penyebab:** PostgreSQL tidak listening pada port 5432

**Solusi:**
```bash
# Check apakah PostgreSQL running
netstat -an | findstr 5432  # Windows
netstat -an | grep 5432     # Linux/Mac

# Restart PostgreSQL
net stop postgresql-x64-15 && net start postgresql-x64-15
```

### Error: "Host is unreachable"

**Penyebab:** Firewall memblokir koneksi

**Solusi:**
1. Cek firewall Windows/Linux
2. Pastikan port 5432 sudah di-allow
3. Ping server dari client: `ping 192.168.1.100`

### Error: "Authentication failed"

**Penyebab:** Username/password salah atau user tidak punya akses remote

**Solusi:**
```bash
# Di server, login sebagai postgres
psql -U postgres

# Ubah password postgres
ALTER USER postgres WITH PASSWORD 'new_password';

# Buat user baru dengan akses remote
CREATE USER studio_user WITH PASSWORD 'studio_password';
GRANT ALL PRIVILEGES ON DATABASE studio_pos TO studio_user;
```

### Error: "Database does not exist"

**Penyebab:** Database `studio_pos` belum ada di server

**Solusi:**
```bash
# Di server, buat database
createdb -U postgres studio_pos

# Restore dari backup
psql -U postgres -d studio_pos < full_backup.sql
```

---

## 📋 Checklist Konfigurasi

- [ ] PostgreSQL di server sudah terinstall
- [ ] File `postgresql.conf` sudah diubah (`listen_addresses = '*'`)
- [ ] File `pg_hba.conf` sudah diubah (tambah remote connection)
- [ ] PostgreSQL sudah di-restart
- [ ] Firewall sudah di-konfigurasi (port 5432 allow)
- [ ] IP address server sudah diketahui
- [ ] File `.env` di client sudah diupdate dengan IP server
- [ ] Test koneksi dengan `psql` berhasil
- [ ] Aplikasi Studio POS sudah di-restart
- [ ] Console log menunjukkan koneksi berhasil

---

## 🚀 Contoh Konfigurasi Lengkap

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

### Client (192.168.1.50)

**.env:**
```env
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

---

## 📞 Support

Jika mengalami masalah:

1. Cek log PostgreSQL: `C:\Program Files\PostgreSQL\[version]\data\log\`
2. Cek log aplikasi: Console browser (F12)
3. Test koneksi manual: `psql -h [IP] -U postgres -d studio_pos`

---

Generated: 2025-11-08
Version: Studio POS v1.0
