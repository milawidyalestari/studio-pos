# Integrasi Inventory Movement pada Kasir

## Overview

Sistem kasir sekarang terintegrasi dengan inventory movement untuk otomatis mengurangi stok bahan ketika transaksi penjualan selesai.

## Implementasi

### File yang Dimodifikasi

**File:** `src/pages/Cashier.tsx`

### Perubahan yang Dilakukan

#### 1. Import Fungsi reduceMaterialStock

```typescript
import { reduceMaterialStock } from "@/services/orderService";
```

#### 2. Integrasi di handleCompleteTransaction

Setelah transaksi berhasil disimpan ke `transaction_master`, sistem akan:

1. **Convert cart items ke format order items**
2. **Panggil reduceMaterialStock()**
3. **Log hasil pengurangan stok**
4. **Tidak block transaksi jika pengurangan stok gagal**

```typescript
// Reduce material stock for sold items
try {
  // Convert cart items to order items format for reduceMaterialStock
  const orderItems = cart.map(item => ({
    item_name: item.nama,  // Product name
    quantity: item.qty,
    bahan: null,
    panjang: null,
    lebar: null,
    finishing: null,
    sub_total: item.manualTotal ?? (item.hargaJual * item.qty)
  }));
  
  console.log('🛒 Reducing inventory stock for cashier transaction:', orderItems);
  await reduceMaterialStock(orderItems);
  console.log('✅ Inventory stock reduced successfully for cashier transaction');
} catch (stockError) {
  console.error('Error reducing inventory stock:', stockError);
  // Don't block transaction if stock reduction fails
  // Just log the error
}
```

## Cara Kerja

### Flow Transaksi Kasir dengan Inventory Movement

```
User menambahkan produk ke cart
  ↓
User memilih metode pembayaran
  ↓
User klik "Bayar"
  ↓
Validasi cart & payment
  ↓
Buka cash drawer
  ↓
Simpan transaksi ke transaction_master ✅
  ↓
Convert cart items ke order items format
  ↓
Panggil reduceMaterialStock()
  ↓
Untuk setiap item di cart:
  ├─ Cari produk berdasarkan nama (item.nama)
  ├─ Cek product_materials atau bahan_id
  ├─ Kurangi stok bahan sesuai quantity
  ├─ Update materials: stok_keluar +X, stok_akhir -X
  └─ Catat di inventory_movements
  ↓
Tampilkan summary transaksi
  ↓
Reset cart
```

## Mapping Data

### Cart Item → Order Item

| Cart Item | Order Item | Keterangan |
|-----------|------------|------------|
| `nama` | `item_name` | Nama produk untuk lookup |
| `qty` | `quantity` | Jumlah yang dibeli |
| `manualTotal ?? (hargaJual * qty)` | `sub_total` | Total harga item |
| - | `bahan` = null | Tidak digunakan di kasir |
| - | `panjang` = null | Tidak digunakan di kasir |
| - | `lebar` = null | Tidak digunakan di kasir |
| - | `finishing` = null | Tidak digunakan di kasir |

## Contoh Skenario

### Skenario 1: Penjualan Produk dengan Mapping Bahan

**Setup:**
```sql
-- Produk: Mug Custom
-- Bahan: Mug Polos (1:1 ratio)
UPDATE products SET bahan_id = 'uuid-mug-polos' WHERE nama = 'Mug Custom';
```

**Transaksi:**
- User membeli 5x Mug Custom @ Rp 50.000
- Total: Rp 250.000
- Payment: Tunai

**Hasil:**
```
✅ Transaksi tersimpan di transaction_master
✅ Stok Mug Polos berkurang 5 unit
✅ inventory_movements: 
   - tipe_mutasi: 'keluar'
   - jumlah: 5
   - keterangan: "Stok Keluar - Order: Mug Custom (5 unit)"
```

### Skenario 2: Penjualan Produk dengan Multiple Bahan

**Setup:**
```sql
-- Produk: Spanduk 2x1 meter
-- Bahan: Flexi (2 meter per unit) + Tinta (0.5 liter per unit)
INSERT INTO product_materials VALUES
  ('uuid-spanduk', 'uuid-flexi', 2.0),
  ('uuid-spanduk', 'uuid-tinta', 0.5);
```

**Transaksi:**
- User membeli 10x Spanduk 2x1 meter @ Rp 100.000
- Total: Rp 1.000.000
- Payment: Transfer

**Hasil:**
```
✅ Transaksi tersimpan di transaction_master
✅ Stok Flexi berkurang 20 meter (10 × 2.0)
✅ Stok Tinta berkurang 5 liter (10 × 0.5)
✅ 2 record di inventory_movements
```

### Skenario 3: Penjualan Produk Tanpa Mapping Bahan

**Setup:**
```sql
-- Produk: Jasa Desain
-- Tidak ada bahan_id dan tidak ada di product_materials
```

**Transaksi:**
- User membeli 1x Jasa Desain @ Rp 150.000
- Total: Rp 150.000
- Payment: QRIS

**Hasil:**
```
✅ Transaksi tersimpan di transaction_master
⚠️ Console log: "No material mapping found for product: Jasa Desain"
✅ Transaksi tetap berhasil (tidak di-block)
```

## Error Handling

### 1. Stock Reduction Gagal

Jika pengurangan stok gagal (misalnya produk tidak ditemukan, bahan tidak aktif, dll):

```typescript
catch (stockError) {
  console.error('Error reducing inventory stock:', stockError);
  // Don't block transaction if stock reduction fails
  // Just log the error
}
```

**Behavior:**
- ✅ Transaksi tetap berhasil
- ✅ Data tersimpan di transaction_master
- ✅ User tetap dapat summary transaksi
- ⚠️ Stok tidak berkurang (perlu manual adjustment)
- 📝 Error di-log di console untuk debugging

### 2. Transaction Save Gagal

Jika penyimpanan transaksi gagal:

```typescript
catch (error) {
  console.error('Error saving transaction:', error);
  alert('Transaksi berhasil tetapi gagal menyimpan ke database. Silakan hubungi administrator.');
  // Continue to show summary even if save fails
}
```

**Behavior:**
- ⚠️ Alert ditampilkan ke user
- ✅ Summary transaksi tetap ditampilkan
- ❌ Data tidak tersimpan di database
- ❌ Stok tidak berkurang

## Monitoring

### Console Logs

Saat transaksi kasir berhasil, akan muncul log:

```
Transaction saved successfully: { id: '...', ... }
🛒 Reducing inventory stock for cashier transaction: [...]
✅ Inventory stock reduced successfully for cashier transaction
```

Jika ada produk tanpa mapping:

```
⚠️ No material mapping found for product: Jasa Desain
```

Jika pengurangan stok gagal:

```
Error reducing inventory stock: Error: ...
```

### Query Monitoring

#### Lihat transaksi kasir hari ini dengan inventory movement

```sql
-- Transaksi kasir hari ini
SELECT 
  tm.transaction_code,
  tm.description,
  tm.amount,
  tm.payment_method,
  tm.created_at
FROM transaction_master tm
WHERE tm.transaction_type = 'income'
  AND tm.transaction_date = CURRENT_DATE
ORDER BY tm.created_at DESC;

-- Inventory movements dari transaksi kasir
SELECT 
  m.nama as bahan,
  im.tanggal,
  im.tipe_mutasi,
  im.jumlah,
  im.keterangan
FROM inventory_movements im
JOIN materials m ON im.material_id = m.id
WHERE im.tipe_mutasi = 'keluar'
  AND DATE(im.tanggal) = CURRENT_DATE
ORDER BY im.tanggal DESC;
```

## Testing

### Test Case 1: Penjualan Normal

1. Tambahkan produk yang memiliki mapping bahan ke cart
2. Pilih metode pembayaran
3. Klik "Bayar"
4. **Expected:**
   - Transaksi berhasil
   - Stok bahan berkurang
   - Ada record di inventory_movements

### Test Case 2: Penjualan Multiple Items

1. Tambahkan 3 produk berbeda ke cart
2. Setiap produk punya mapping bahan berbeda
3. Klik "Bayar"
4. **Expected:**
   - Transaksi berhasil
   - Stok semua bahan berkurang sesuai quantity
   - Ada 3+ record di inventory_movements

### Test Case 3: Penjualan Produk Tanpa Mapping

1. Tambahkan produk tanpa mapping bahan (misal: Jasa Desain)
2. Klik "Bayar"
3. **Expected:**
   - Transaksi berhasil
   - Warning di console
   - Tidak ada error yang block transaksi

### Test Case 4: Mixed Cart

1. Tambahkan 2 produk dengan mapping + 1 produk tanpa mapping
2. Klik "Bayar"
3. **Expected:**
   - Transaksi berhasil
   - Stok 2 produk dengan mapping berkurang
   - 1 produk tanpa mapping di-skip dengan warning

## Perbedaan dengan Order System

| Aspek | Kasir | Order |
|-------|-------|-------|
| **Trigger** | Saat transaksi selesai | Saat status berubah ke production |
| **Data Source** | Cart items | Order items |
| **Restore Stock** | Tidak ada | Ada (saat delete/status change) |
| **Error Handling** | Non-blocking | Non-blocking |
| **Transaction Record** | transaction_master | orders + order_items |

## Best Practices

1. **Pastikan Mapping Produk ke Bahan**
   - Gunakan `product_materials` untuk produk dengan multiple bahan
   - Gunakan `bahan_id` untuk produk dengan 1 bahan
   - Produk tanpa mapping tidak akan mengurangi stok

2. **Set Bahan Aktif**
   ```sql
   UPDATE materials SET stok_aktif = true WHERE id = '...';
   ```

3. **Monitor Stok Minimum**
   - Set `stok_minimum` untuk alert
   - Sistem akan warning di console jika stok <= minimum

4. **Regular Stock Audit**
   - Cek inventory_movements secara berkala
   - Bandingkan dengan transaction_master
   - Lakukan stock opname rutin

## Troubleshooting

### Masalah: Stok tidak berkurang

**Penyebab:**
1. Produk tidak memiliki mapping ke bahan
2. Bahan tidak aktif (`stok_aktif = false`)
3. Nama produk di cart tidak match dengan nama di tabel products

**Solusi:**
1. Cek mapping: `SELECT * FROM product_materials WHERE product_id = '...'`
2. Cek status bahan: `SELECT stok_aktif FROM materials WHERE id = '...'`
3. Cek nama produk: Pastikan `item.nama` sama persis dengan `products.nama`

### Masalah: Error di console tapi transaksi berhasil

**Behavior Normal:**
- Transaksi tidak di-block oleh error stock reduction
- User tetap dapat melanjutkan transaksi
- Admin perlu manual adjustment untuk stok

**Action:**
- Cek console log untuk detail error
- Perbaiki mapping produk/bahan
- Lakukan manual stock adjustment jika perlu

## Changelog

**Date:** 2025-11-03

**Changes:**
- ✅ Integrated reduceMaterialStock into Cashier page
- ✅ Auto-reduce inventory stock on transaction completion
- ✅ Non-blocking error handling for stock reduction
- ✅ Comprehensive logging for debugging
- ✅ Support for both product_materials and bahan_id mapping

**Impact:**
- Inventory stock now automatically reduces when cashier transactions complete
- Consistent inventory tracking between Order system and Cashier system
- Better inventory accuracy and real-time stock updates
