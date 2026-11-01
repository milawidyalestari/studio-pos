# Troubleshooting: Transaksi Kasir Tidak Muncul

## Masalah
Data transaksi kasir ada di database tetapi tidak muncul di halaman Keuangan pada card "Transaksi Kasir Hari Ini".

## Langkah Debugging

### 1. Cek Console Browser
Buka halaman Keuangan dan tekan **F12** untuk membuka Developer Tools, lalu lihat tab **Console**.

Anda akan melihat log seperti ini:
```
🔍 [Finance] Total transactions loaded: X
📅 [Finance] Today date string: 2025-01-XX
📋 [Finance] All transactions: [...]
🔎 [Finance] Transaction check: {...}
✅ [Finance] Filtered cashier transactions today: X
📊 [Finance] Final cashier transactions to display: X
```

**Yang harus dicek:**
- ✅ `Total transactions loaded` harus > 0
- ✅ `Today date string` harus sesuai dengan tanggal hari ini
- ✅ `Filtered cashier transactions today` harus > 0 jika ada transaksi

### 2. Jalankan SQL Verifikasi

Copy-paste SQL berikut ke PostgreSQL:

```sql
-- CEK TRANSAKSI KASIR HARI INI
SELECT 
    transaction_code,
    transaction_type,
    description,
    amount,
    transaction_date,
    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') as created_at,
    payment_method,
    status
FROM transaction_master
WHERE 
    transaction_date::date = CURRENT_DATE
    AND deleted_at IS NULL
    AND transaction_type = 'income'
    AND (
        description LIKE '%Penjualan Kasir%' 
        OR description LIKE '%Kasir%'
    )
ORDER BY created_at DESC;
```

**Hasil yang diharapkan:**
- Harus menampilkan transaksi kasir hari ini
- Jika kosong, berarti tidak ada transaksi hari ini atau ada masalah tanggal

### 3. Cek Format Tanggal

```sql
-- CEK PERBEDAAN TANGGAL
SELECT 
    transaction_code,
    transaction_date,
    created_at::date as created_date,
    CASE 
        WHEN transaction_date::date = created_at::date THEN '✓ COCOK'
        ELSE '✗ TIDAK COCOK'
    END as date_match
FROM transaction_master
WHERE 
    deleted_at IS NULL
    AND transaction_type = 'income'
    AND description LIKE '%Kasir%'
ORDER BY created_at DESC
LIMIT 10;
```

**Jika ada yang TIDAK COCOK:**
Jalankan SQL perbaikan:
```sql
UPDATE transaction_master
SET transaction_date = created_at::date
WHERE 
    transaction_type = 'income'
    AND description LIKE '%Kasir%'
    AND transaction_date::date != created_at::date;
```

### 4. Cek Timezone Database

```sql
SELECT 
    CURRENT_DATE as current_date,
    CURRENT_TIMESTAMP as current_timestamp,
    (SELECT setting FROM pg_settings WHERE name = 'timezone') as database_timezone;
```

**Timezone yang disarankan:** `Asia/Jakarta` atau `UTC+7`

Jika timezone salah, set dengan:
```sql
SET timezone = 'Asia/Jakarta';
```

## Kemungkinan Penyebab

### A. Data Tidak Ter-fetch
**Gejala:** Console log menunjukkan `Total transactions loaded: 0`

**Solusi:**
1. Cek koneksi database
2. Refresh halaman (Ctrl + F5)
3. Cek error di console

### B. Filter Tanggal Tidak Cocok
**Gejala:** 
- Console log: `Total transactions loaded: X` (ada data)
- Tapi `Filtered cashier transactions today: 0` (tidak ada yang lolos filter)

**Solusi:**
1. Jalankan SQL verifikasi untuk cek format tanggal
2. Pastikan `transaction_date` sama dengan `CURRENT_DATE`
3. Jalankan SQL perbaikan jika perlu

### C. Format Deskripsi Salah
**Gejala:** Transaksi ada tapi deskripsi tidak mengandung kata "Kasir"

**Cek dengan SQL:**
```sql
SELECT DISTINCT description
FROM transaction_master
WHERE transaction_type = 'income'
  AND transaction_date::date = CURRENT_DATE
ORDER BY description;
```

**Solusi:** Pastikan deskripsi mengandung salah satu dari:
- "Penjualan Kasir:"
- "Penjualan Kasir"
- "Kasir"

### D. Timezone Berbeda
**Gejala:** Transaksi dibuat jam 23:xx tapi masuk ke tanggal besok

**Solusi:**
1. Set timezone database ke `Asia/Jakarta`
2. Restart database
3. Jalankan SQL perbaikan tanggal

## Solusi Cepat

### Jika Transaksi Baru Tidak Muncul

1. **Refresh Halaman**
   ```
   Ctrl + F5 (hard refresh)
   ```

2. **Clear Cache Browser**
   ```
   Ctrl + Shift + Delete
   Pilih "Cached images and files"
   Clear data
   ```

3. **Cek Console untuk Error**
   ```
   F12 → Console tab
   Lihat apakah ada error merah
   ```

### Jika Transaksi Lama Tidak Muncul

Jalankan SQL perbaikan lengkap:

```sql
-- 1. Backup data dulu
CREATE TABLE transaction_master_backup AS 
SELECT * FROM transaction_master;

-- 2. Perbaiki tanggal
UPDATE transaction_master
SET transaction_date = created_at::date
WHERE 
    transaction_type = 'income'
    AND description LIKE '%Kasir%'
    AND transaction_date::date != created_at::date;

-- 3. Verifikasi
SELECT COUNT(*) as total_diperbaiki
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE '%Kasir%'
    AND transaction_date::date = created_at::date;
```

## Testing Checklist

Setelah perbaikan, lakukan test berikut:

- [ ] Buka halaman Keuangan
- [ ] Buka Developer Console (F12)
- [ ] Lihat log `🔍 [Finance] Total transactions loaded`
- [ ] Lihat log `✅ [Finance] Filtered cashier transactions today`
- [ ] Card "Transaksi Kasir Hari Ini" menampilkan data
- [ ] Detail transaksi (waktu, amount, payment method) benar
- [ ] Buat transaksi baru di halaman Kasir
- [ ] Refresh halaman Keuangan
- [ ] Transaksi baru muncul di card

## File SQL Helper

Saya telah membuat file SQL untuk membantu debugging:

1. **`scripts/verify-cashier-data.sql`**
   - Verifikasi lengkap data transaksi kasir
   - Cek format tanggal, timezone, deskripsi
   - Statistik transaksi

2. **`scripts/debug-cashier-transactions.sql`**
   - Debug detail untuk setiap transaksi
   - Cek compatibility filter

3. **`scripts/fix-cashier-transactions-date.sql`**
   - Perbaikan otomatis tanggal yang salah

## Kontak Support

Jika masalah masih berlanjut:

1. Screenshot console log (F12)
2. Screenshot hasil SQL verifikasi
3. Screenshot halaman Keuangan
4. Laporkan ke developer dengan informasi di atas
