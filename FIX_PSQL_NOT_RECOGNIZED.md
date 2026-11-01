# 🔧 Fix: "psql is not recognized"

## 🎯 Tujuan
Mengatasi error "psql is not recognized" dengan menambahkan PostgreSQL ke PATH

---

## 📋 Penyebab Error

Error ini terjadi karena:
- PostgreSQL sudah terinstall
- Tapi folder `bin` PostgreSQL belum ditambahkan ke Environment PATH
- Sehingga Command Prompt tidak bisa menemukan command `psql`

---

## 🚀 Solusi: Tambahkan PostgreSQL ke PATH

### Metode 1: Menggunakan GUI (Recommended)

#### Step 1: Buka Environment Variables

1. Tekan `Win+R`
2. Ketik: `sysdm.cpl`
3. Tekan Enter

---

#### Step 2: Buka Advanced Tab

1. Klik tab **Advanced**
2. Klik tombol **Environment Variables** (di bawah)

---

#### Step 3: Edit PATH Variable

1. Di bagian **System variables**, cari variable bernama **Path**
2. Klik **Path** untuk select
3. Klik tombol **Edit**

---

#### Step 4: Tambahkan PostgreSQL Path

1. Klik tombol **New**
2. Ketik path PostgreSQL:
   ```
   C:\Program Files\PostgreSQL\15\bin
   ```
3. Klik **OK**

---

#### Step 5: Simpan Perubahan

1. Klik **OK** di dialog Environment Variables
2. Klik **OK** di dialog System Properties

---

### Metode 2: Menggunakan Command Prompt (Advanced)

#### Step 1: Buka Command Prompt as Administrator

1. Tekan `Win+R`
2. Ketik: `cmd`
3. Tekan `Ctrl+Shift+Enter` (untuk run as Administrator)

---

#### Step 2: Tambahkan ke PATH

```bash
setx PATH "%PATH%;C:\Program Files\PostgreSQL\15\bin"
```

**Output:**
```
SUCCESS: Specified value was saved.
```

---

## ✅ Verifikasi Fix Berhasil

### Step 1: Tutup Command Prompt Lama

Tutup Command Prompt yang sedang terbuka.

---

### Step 2: Buka Command Prompt Baru

1. Tekan `Win+R`
2. Ketik: `cmd`
3. Tekan Enter

---

### Step 3: Test psql Command

```bash
psql --version
```

**Output seharusnya:**
```
psql (PostgreSQL) 15.0
```

---

### Step 4: Test Koneksi PostgreSQL

```bash
psql -U postgres -c "SELECT 1;"
```

**Output seharusnya:**
```
?column?
----------
        1
(1 row)
```

**Jika berhasil, fix sudah berhasil! ✅**

---

## 🔍 Troubleshooting

### ❌ Masih "psql is not recognized"

**Solusi:**

1. **Cek PATH sudah ditambahkan:**
   ```bash
   echo %PATH%
   ```
   Cari: `C:\Program Files\PostgreSQL\15\bin`

2. **Jika belum ada, tambahkan manual:**
   - Buka Environment Variables (Win+R → sysdm.cpl)
   - Edit PATH variable
   - Tambahkan: `C:\Program Files\PostgreSQL\15\bin`

3. **Restart Command Prompt:**
   - Tutup Command Prompt
   - Buka Command Prompt baru
   - Test lagi: `psql --version`

---

### ❌ PostgreSQL Terinstall di Folder Berbeda

Jika PostgreSQL terinstall di folder berbeda, gunakan path yang sesuai:

**Contoh:**
```
C:\Program Files\PostgreSQL\14\bin    (untuk PostgreSQL 14)
C:\Program Files\PostgreSQL\13\bin    (untuk PostgreSQL 13)
D:\PostgreSQL\15\bin                  (jika di drive D)
```

**Cek folder PostgreSQL:**
1. Buka File Explorer
2. Navigasi ke: `C:\Program Files\`
3. Cari folder `PostgreSQL`
4. Lihat versi dan path yang benar

---

### ❌ PATH Sudah Ditambahkan Tapi Masih Error

**Solusi:**

1. **Restart komputer:**
   - Tutup semua aplikasi
   - Restart komputer
   - Buka Command Prompt baru
   - Test: `psql --version`

2. **Atau gunakan full path:**
   ```bash
   "C:\Program Files\PostgreSQL\15\bin\psql" -U postgres -c "SELECT 1;"
   ```

---

## 📋 Checklist Fix

- [ ] Environment Variables sudah dibuka (Win+R → sysdm.cpl)
- [ ] PATH variable sudah diedit
- [ ] PostgreSQL path sudah ditambahkan: `C:\Program Files\PostgreSQL\15\bin`
- [ ] Perubahan sudah disimpan (OK)
- [ ] Command Prompt lama sudah ditutup
- [ ] Command Prompt baru sudah dibuka
- [ ] Test: `psql --version` berhasil
- [ ] Test: `psql -U postgres -c "SELECT 1;"` berhasil

---

## 🎯 Setelah Fix Berhasil

Sekarang Anda bisa menggunakan command `psql` di Command Prompt manapun:

```bash
# Test koneksi
psql -U postgres -c "SELECT 1;"

# Buat database
psql -U postgres -c "CREATE DATABASE studio_pos_prod;"

# Restore backup
psql -U postgres -d studio_pos_prod < full_backup.sql

# Cek tabel
psql -U postgres -d studio_pos_prod -c "\dt"
```

---

## 📚 Referensi

- **Quick Start Server Setup:** `SERVER_SETUP_QUICK.txt`
- **Detailed Server Setup:** `SERVER_SETUP_FROM_SCRATCH.md`

---

Generated: 2025-11-08
Version: Studio POS v1.0
