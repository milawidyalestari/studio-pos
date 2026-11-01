# 📝 Panduan Membuat File `.env`

## 🎯 Tujuan
Membuat file `.env` untuk konfigurasi database aplikasi Studio POS

---

## 📋 Apa itu File `.env`?

File `.env` adalah file konfigurasi yang berisi:
- **Database Host** - IP/hostname server PostgreSQL
- **Database Port** - Port PostgreSQL (default: 5432)
- **Database Name** - Nama database
- **Database User** - Username PostgreSQL
- **Database Password** - Password PostgreSQL

---

## 🚀 Cara Membuat File `.env`

### Metode 1: Copy dari `.env.example` (Recommended)

#### Step 1: Buka File `.env.example`

**Lokasi file:**
```
c:\Main Folder\Downloads\studio-post\studio-pos\.env.example
```

**Buka dengan text editor (Notepad, VSCode, dll)**

#### Step 2: Copy Isi File

Isi file `.env.example`:
```env
# Database Configuration
# PostgreSQL connection settings for Studio POS

# Database Host (default: localhost)
DB_HOST=localhost

# Database Port (default: 5432)
DB_PORT=5432

# Database Name
DB_NAME=studiopos

# Database User
DB_USER=postgres

# Database Password (CHANGE THIS!)
DB_PASSWORD=123
```

#### Step 3: Buat File `.env` Baru

1. **Buka text editor** (Notepad, VSCode, dll)
2. **Paste isi dari `.env.example`**
3. **Save as `.env`** di folder:
   ```
   c:\Main Folder\Downloads\studio-post\studio-pos\.env
   ```

---

### Metode 2: Buat Manual

#### Step 1: Buka Text Editor

Buka Notepad atau VSCode

#### Step 2: Ketik Konfigurasi

Untuk **localhost (komputer sama):**
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

Untuk **network (komputer berbeda):**
```env
# Database Configuration
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos_network
DB_USER=postgres
DB_PASSWORD=123
```

#### Step 3: Save File

1. **Klik File → Save As**
2. **Nama file:** `.env` (dengan titik di depan)
3. **Lokasi:** `c:\Main Folder\Downloads\studio-post\studio-pos\`
4. **File type:** All Files (*.*)
5. **Klik Save**

---

## 📝 Template `.env` Lengkap

### Untuk Development (Localhost)

```env
# Database Configuration
# PostgreSQL connection settings for Studio POS

# Database Host (default: localhost)
DB_HOST=localhost

# Database Port (default: 5432)
DB_PORT=5432

# Database Name
DB_NAME=studio_pos

# Database User
DB_USER=postgres

# Database Password
DB_PASSWORD=123
```

### Untuk Production (Network)

```env
# Database Configuration
# PostgreSQL connection settings for Studio POS

# Database Host (IP server)
DB_HOST=192.168.1.100

# Database Port (default: 5432)
DB_PORT=5432

# Database Name
DB_NAME=studio_pos_network

# Database User
DB_USER=postgres

# Database Password
DB_PASSWORD=123
```

### Untuk Production (Dengan User Terpisah)

```env
# Database Configuration
# PostgreSQL connection settings for Studio POS

# Database Host (IP server)
DB_HOST=192.168.1.100

# Database Port (default: 5432)
DB_PORT=5432

# Database Name
DB_NAME=studio_pos_network

# Database User (user terpisah)
DB_USER=studio_user

# Database Password (password user)
DB_PASSWORD=user_password_123
```

---

## 🔧 Konfigurasi Berdasarkan Skenario

### Skenario 1: Localhost (Komputer Sama)

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

**Kapan digunakan:**
- PostgreSQL di komputer yang sama
- Development/testing
- Single machine setup

---

### Skenario 2: Network (Komputer Berbeda)

```env
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos_network
DB_USER=postgres
DB_PASSWORD=123
```

**Kapan digunakan:**
- PostgreSQL di server komputer lain
- Network setup
- Multiple client setup

**Ganti `192.168.1.100` dengan IP server Anda**

---

### Skenario 3: Domain Name

```env
DB_HOST=db.company.com
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

**Kapan digunakan:**
- Server menggunakan domain name
- Cloud database
- Production environment

---

## ✅ Checklist Membuat `.env`

- [ ] File `.env` sudah dibuat
- [ ] Lokasi file: `c:\Main Folder\Downloads\studio-post\studio-pos\.env`
- [ ] `DB_HOST` sudah diisi (localhost atau IP server)
- [ ] `DB_PORT` sudah diisi (default: 5432)
- [ ] `DB_NAME` sudah diisi (nama database)
- [ ] `DB_USER` sudah diisi (username PostgreSQL)
- [ ] `DB_PASSWORD` sudah diisi (password PostgreSQL)
- [ ] File sudah disimpan

---

## 🧪 Verifikasi File `.env`

### Cek File Ada

**Di Command Prompt:**
```bash
cd "c:\Main Folder\Downloads\studio-post\studio-pos"
dir .env
```

**Jika berhasil, akan muncul:**
```
.env
```

---

### Cek Isi File

**Di Command Prompt:**
```bash
type .env
```

**Output seharusnya:**
```
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=studio_pos
DB_USER=postgres
DB_PASSWORD=123
```

---

## 🔐 Security Notes

### ⚠️ PENTING: Jangan Commit `.env` ke Git

File `.env` sudah di-ignore oleh `.gitignore`, jadi tidak akan ter-commit.

### 🔒 Ubah Password Default

Jangan gunakan password default `123`. Ubah dengan password yang kuat:

```env
DB_PASSWORD=StrongPassword123!@#
```

---

## 🚀 Setelah Membuat `.env`

### Step 1: Rebuild Aplikasi

```bash
cd "c:\Main Folder\Downloads\studio-post\studio-pos"
npm run build
```

### Step 2: Jalankan Aplikasi

```bash
npm run electron:start
```

### Step 3: Verifikasi Koneksi

1. **Buka aplikasi**
2. **Tekan F12** → Console
3. **Cari pesan:** `✅ Connected to PostgreSQL database`

---

## ❌ Troubleshooting

### Error: "Cannot find module .env"

**Penyebab:** File `.env` tidak ada atau lokasi salah

**Solusi:**
1. Buat file `.env` di folder aplikasi
2. Pastikan nama file: `.env` (dengan titik)
3. Pastikan lokasi: `c:\Main Folder\Downloads\studio-post\studio-pos\.env`

---

### Error: "Connection refused"

**Penyebab:** Database tidak running atau konfigurasi salah

**Solusi:**
1. Cek `DB_HOST` - pastikan benar
2. Cek `DB_PORT` - default 5432
3. Cek PostgreSQL running: `psql -U postgres -c "SELECT 1;"`

---

### Error: "Database does not exist"

**Penyebab:** Nama database salah atau database belum dibuat

**Solusi:**
1. Cek `DB_NAME` - pastikan benar
2. Buat database: `CREATE DATABASE studio_pos;`

---

### Error: "Authentication failed"

**Penyebab:** Username atau password salah

**Solusi:**
1. Cek `DB_USER` - pastikan benar
2. Cek `DB_PASSWORD` - pastikan benar
3. Reset password: `ALTER USER postgres WITH PASSWORD 'new_password';`

---

## 📚 Referensi File

- **File Template:** `.env.example`
- **File Konfigurasi:** `.env` (yang Anda buat)
- **File Lokal:** `.env.local` (untuk override lokal)

---

## 🎯 Contoh Lengkap

### Scenario: Setup Network Database

**Server:** 192.168.1.100
**Database:** studio_pos_network
**User:** postgres
**Password:** 123

**File `.env`:**
```env
# Database Configuration
DB_HOST=192.168.1.100
DB_PORT=5432
DB_NAME=studio_pos_network
DB_USER=postgres
DB_PASSWORD=123
```

**Verifikasi:**
```bash
# Test koneksi
psql -h 192.168.1.100 -U postgres -d studio_pos_network

# Rebuild aplikasi
npm run build

# Jalankan aplikasi
npm run electron:start

# Cek console (F12)
# Seharusnya: "✅ Connected to PostgreSQL database"
```

---

## 📞 Support

Jika ada masalah:

1. **Cek file ada:** `dir .env`
2. **Cek isi file:** `type .env`
3. **Cek database:** `psql -U postgres -l`
4. **Cek koneksi:** `psql -U postgres -c "SELECT 1;"`

---

Generated: 2025-11-08
Version: Studio POS v1.0
