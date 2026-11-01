# Fix: Harga Mengurangi 2 Digit di Belakang Angka pada Nota Kasir

## Masalah
Pada halaman print overlay nota kasir, harga produk ditampilkan dengan mengurangi 2 digit di belakang angka. Misalnya:
- Master data: Rp 200
- Print nota kasir: Rp 2,00

Hal ini menyebabkan:
- Harga per unit tidak sesuai
- Total penjumlahan harga × quantity tidak akurat
- Tampilan struk tidak benar

## Penyebab
Masalah ini disebabkan oleh:
1. Data harga disimpan dengan nilai decimal (misalnya 200.00) di database PostgreSQL dalam kolom JSONB
2. Saat data dibaca dan ditampilkan, ada kemungkinan pembagian atau konversi yang tidak tepat
3. Kurangnya pembulatan nilai saat menyimpan dan menampilkan data

## Solusi yang Diterapkan

### 1. Fix untuk Transaksi Baru (Frontend)

**File: `src/pages/Cashier.tsx`**
- Menambahkan `Math.round()` pada semua nilai harga sebelum disimpan ke database
- Memastikan quantity, price, subtotal, total, ppn, dan discount selalu berupa integer

```typescript
products: cart.map(item => ({
  id: item.kode,
  name: item.nama,
  quantity: Math.round(item.qty),
  price: Math.round(item.hargaJual),
  subtotal: Math.round(item.manualTotal ?? (item.hargaJual * item.qty))
})),
sub_total: Math.round(total),
uang_diterima: Math.round(isTunai ? parseCurrencyInput(cashReceived) : total),
uang_kembalian: Math.round(isTunai ? parseCurrencyInput(cashReceived) - total : 0),
ppn: Math.round(ppn),
discount: Math.round(discount),
```

### 2. Fix untuk Tampilan Print (Frontend)

**File: `src/components/PrintOverlay.tsx`**
- Menambahkan `Math.round()` pada perhitungan unit price saat generate HTML
- Memastikan semua nilai yang ditampilkan adalah integer

```typescript
const unitPrice = Math.round(Number(item.quantity) > 0 ? Number(item.subTotal) / Number(item.quantity) : 0);
```

**File: `src/components/print/PrintPreviews.tsx`**
- Menambahkan `Math.round()` pada preview komponen CashierNotaPreview
- Memastikan preview sesuai dengan hasil print

### 3. Fix untuk Data Lama (Database)

**File: `fix_cashier_price_decimal.sql`**
- Script SQL untuk memperbaiki data transaksi yang sudah ada di database
- Membuat fungsi untuk memproses JSONB array dan membulatkan semua nilai
- Mengupdate semua record yang memiliki nilai decimal

## Cara Menerapkan Fix

### 1. Deploy Kode Baru
Kode sudah diperbaiki dan siap digunakan. Restart aplikasi untuk menerapkan perubahan.

### 2. Perbaiki Data Lama (Opsional)
Jika ada data transaksi lama yang perlu diperbaiki, jalankan script SQL:

```bash
# Masuk ke PostgreSQL
psql -U postgres -d studio_pos

# Atau gunakan GUI tool seperti pgAdmin atau DBeaver
# Kemudian jalankan script: fix_cashier_price_decimal.sql
```

**PENTING:** Backup database terlebih dahulu sebelum menjalankan migration!

```bash
pg_dump -U postgres studio_pos > backup_before_decimal_fix_$(date +%Y%m%d_%H%M%S).sql
```

### 3. Verifikasi

Setelah deployment:
1. Buat transaksi baru di kasir
2. Cetak nota
3. Periksa apakah harga sudah ditampilkan dengan benar (Rp 200 bukan Rp 2,00)
4. Periksa apakah total harga × quantity sudah akurat

## Testing Checklist

- [ ] Transaksi baru: Harga tersimpan sebagai integer
- [ ] Print preview: Harga ditampilkan tanpa decimal
- [ ] Print HTML: Harga ditampilkan dengan format yang benar
- [ ] Subtotal: Penjumlahan harga × quantity akurat
- [ ] Total transaksi: Semua kalkulasi benar
- [ ] Data lama: Setelah migration, data lama juga sudah diperbaiki

## Rollback (Jika Diperlukan)

Jika terjadi masalah:
1. Restore database dari backup
2. Revert kode ke versi sebelumnya

```bash
# Restore database
psql -U postgres studio_pos < backup_before_decimal_fix_YYYYMMDD_HHMMSS.sql
```

## Files Changed

1. `src/pages/Cashier.tsx` - Fix penyimpanan data
2. `src/components/PrintOverlay.tsx` - Fix tampilan HTML print
3. `src/components/print/PrintPreviews.tsx` - Fix preview component
4. `fix_cashier_price_decimal.sql` - Migration script untuk data lama

## Referensi

- Issue: Harga mengurangi 2 digit di belakang angka
- Database: PostgreSQL JSONB column handling
- Currency: Indonesian Rupiah (IDR) - tidak menggunakan decimal
