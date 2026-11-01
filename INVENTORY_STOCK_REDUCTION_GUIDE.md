# Panduan Pengurangan Stok Otomatis di Inventory

## Overview

Sistem ini secara otomatis mengurangi stok bahan (materials) di halaman Inventory ketika order berstatus **"Proses Cetak"** atau **"Done"**. Pengurangan stok menggunakan 2 metode berbeda tergantung konfigurasi produk.

## Cara Kerja Sistem

### Metode Pengurangan Stok

Sistem menggunakan **2 metode** untuk menentukan bahan mana yang harus dikurangi:

#### Metode 1: Menggunakan Tabel `product_materials` (Relasi Many-to-Many)
- **Digunakan jika**: Ada data di tabel `product_materials` yang menghubungkan produk dengan bahan
- **Keuntungan**: 
  - Satu produk bisa menggunakan banyak bahan
  - Bisa set `quantity_per_unit` untuk setiap bahan (misalnya 1 produk = 2 meter bahan)
- **Perhitungan**: `stok_dikurangi = order_quantity × quantity_per_unit`

#### Metode 2: Menggunakan Field `bahan_id` di Tabel `products` (Relasi One-to-One)
- **Digunakan jika**: Tidak ada data di `product_materials`, tapi produk punya `bahan_id`
- **Keuntungan**: Lebih sederhana, langsung 1:1
- **Perhitungan**: `stok_dikurangi = order_quantity` (ratio 1:1)

### Flow Pengurangan Stok

```
1. User membuat/update order di halaman Orderan
   ↓
2. User set status order menjadi "Proses Cetak" atau "Done"
   ↓
3. Sistem mencari produk berdasarkan nama item di order
   ↓
4. Sistem cek apakah ada data di product_materials
   ├─ ADA → Gunakan Metode 1 (product_materials)
   │   ├─ Ambil semua bahan yang terkait dengan produk
   │   ├─ Untuk setiap bahan: kurangi stok = qty × quantity_per_unit
   │   └─ Catat di inventory_movements
   │
   └─ TIDAK ADA → Cek bahan_id di products
       ├─ ADA → Gunakan Metode 2 (bahan_id)
       │   ├─ Ambil bahan berdasarkan bahan_id
       │   ├─ Kurangi stok = qty (1:1)
       │   └─ Catat di inventory_movements
       │
       └─ TIDAK ADA → Skip (tidak ada bahan yang dikurangi)
```

## Setup dan Konfigurasi

### Opsi 1: Setup Menggunakan `product_materials` (Recommended untuk produk kompleks)

1. **Buat relasi di tabel `product_materials`**:
```sql
INSERT INTO product_materials (product_id, material_id, quantity_per_unit)
VALUES 
  ('uuid-produk-spanduk', 'uuid-bahan-flexi', 2.0),  -- 1 spanduk = 2 meter flexi
  ('uuid-produk-spanduk', 'uuid-bahan-tinta', 0.5); -- 1 spanduk = 0.5 liter tinta
```

2. **Hasil**: Ketika order 10 unit "Spanduk Outdoor" dengan status "Proses Cetak":
   - Flexi dikurangi: 10 × 2.0 = 20 meter
   - Tinta dikurangi: 10 × 0.5 = 5 liter

### Opsi 2: Setup Menggunakan `bahan_id` (Sederhana untuk produk 1 bahan)

1. **Set `bahan_id` di tabel `products`**:
```sql
UPDATE products 
SET bahan_id = 'uuid-bahan-flexi'
WHERE nama = 'Spanduk Outdoor';
```

2. **Hasil**: Ketika order 10 unit "Spanduk Outdoor" dengan status "Proses Cetak":
   - Flexi dikurangi: 10 unit (1:1 ratio)

## Kondisi Pengurangan Stok

Stok **HANYA** dikurangi jika:

1. ✅ **Status order adalah "Proses Cetak" atau "Done"**
   - Status lain (Request, Desain, dll) TIDAK mengurangi stok

2. ✅ **Bahan memiliki `stok_aktif = true`**
   - Bahan yang tidak aktif akan di-skip

3. ✅ **Ada mapping produk ke bahan** (via `product_materials` atau `bahan_id`)
   - Jika tidak ada mapping, tidak ada pengurangan stok

## Update Stok di Database

### Pengurangan Stok (Reduce)

Ketika order berstatus produksi:

```sql
UPDATE materials 
SET 
  stok_keluar = stok_keluar + [quantity_to_reduce],
  stok_akhir = stok_akhir - [quantity_to_reduce],
  updated_at = NOW()
WHERE id = [material_id];

-- Catat di log
INSERT INTO inventory_movements (
  material_id, 
  tanggal, 
  tipe_mutasi, 
  jumlah, 
  keterangan
) VALUES (
  [material_id],
  NOW(),
  'penggunaan',
  -[quantity_to_reduce],  -- Negatif untuk pengurangan
  'Penggunaan untuk order: [item_name] ([qty] unit)'
);
```

### Pengembalian Stok (Restore)

Ketika order dihapus atau status berubah dari produksi ke non-produksi:

```sql
UPDATE materials 
SET 
  stok_keluar = stok_keluar - [quantity_to_restore],
  stok_akhir = stok_akhir + [quantity_to_restore],
  updated_at = NOW()
WHERE id = [material_id];

-- Catat di log
INSERT INTO inventory_movements (
  material_id, 
  tanggal, 
  tipe_mutasi, 
  jumlah, 
  keterangan
) VALUES (
  [material_id],
  NOW(),
  'pengembalian',
  [quantity_to_restore],  -- Positif untuk pengembalian
  'Pengembalian stok untuk order: [item_name] ([qty] unit)'
);
```

## Auto-Refresh di Halaman Inventory

Halaman Inventory akan **otomatis terupdate** ketika stok berubah:

1. **Realtime Subscription (Supabase)**: Instant update ketika ada perubahan di tabel `materials`
2. **Polling Interval**: Auto-refresh setiap 5 detik (fallback untuk semua environment)

Lihat dokumentasi lengkap di: `INVENTORY_AUTO_REFRESH_IMPLEMENTATION.md`

## File yang Terlibat

### 1. `src/services/orderService.ts`
**Fungsi utama**:
- `reduceMaterialStock()` - Mengurangi stok bahan
- `restoreMaterialStock()` - Mengembalikan stok bahan
- `createNewOrder()` - Memanggil reduce jika status awal adalah produksi
- `updateExistingOrder()` - Memanggil reduce/restore berdasarkan perubahan status

### 2. `src/pages/Inventory.tsx`
- Menampilkan data stok materials
- Auto-refresh via realtime subscription dan polling

### 3. Database Tables
- `materials` - Data bahan dan stok
- `products` - Data produk (dengan field `bahan_id`)
- `product_materials` - Relasi many-to-many produk-bahan
- `inventory_movements` - Log pergerakan stok
- `orders` - Data order
- `order_items` - Item-item dalam order

## Contoh Penggunaan

### Contoh 1: Produk dengan 1 Bahan (Menggunakan bahan_id)

**Setup**:
```sql
-- Produk: Stiker Vinyl
UPDATE products SET bahan_id = 'uuid-vinyl' WHERE nama = 'Stiker Vinyl';
```

**Order**: 50 unit "Stiker Vinyl" dengan status "Proses Cetak"

**Hasil**:
- Vinyl: `stok_keluar` +50, `stok_akhir` -50
- Log: "Penggunaan untuk order: Stiker Vinyl (50 unit)"

### Contoh 2: Produk dengan Banyak Bahan (Menggunakan product_materials)

**Setup**:
```sql
-- Produk: Banner Premium
INSERT INTO product_materials VALUES
  ('uuid-banner-premium', 'uuid-flexi-korea', 1.5),  -- 1 banner = 1.5 meter flexi
  ('uuid-banner-premium', 'uuid-tinta-eco', 0.3),    -- 1 banner = 0.3 liter tinta
  ('uuid-banner-premium', 'uuid-finishing', 1.0);    -- 1 banner = 1 unit finishing
```

**Order**: 20 unit "Banner Premium" dengan status "Proses Cetak"

**Hasil**:
- Flexi Korea: `stok_keluar` +30, `stok_akhir` -30 (20 × 1.5)
- Tinta Eco: `stok_keluar` +6, `stok_akhir` -6 (20 × 0.3)
- Finishing: `stok_keluar` +20, `stok_akhir` -20 (20 × 1.0)
- 3 log di `inventory_movements`

### Contoh 3: Produk Tanpa Mapping Bahan

**Setup**: Produk "Jasa Desain" tidak punya `bahan_id` dan tidak ada di `product_materials`

**Order**: 5 unit "Jasa Desain" dengan status "Proses Cetak"

**Hasil**:
- Tidak ada pengurangan stok
- Console log: "⚠️ No material mapping found for product: Jasa Desain"

## Monitoring dan Debugging

### Cek Console Log

Saat order dibuat/diupdate, cek browser console untuk log:

```
✅ Successfully reduced stock for material Flexi Korea: 30 units (via product_materials)
✅ Successfully reduced stock for material Tinta Eco: 6 units (via product_materials)
⚠️ Warning: Material Flexi Korea stock is at or below minimum (5/10)
```

### Cek Inventory Movements

Query untuk melihat history pergerakan stok:

```sql
SELECT 
  m.nama as bahan,
  im.tanggal,
  im.tipe_mutasi,
  im.jumlah,
  im.keterangan
FROM inventory_movements im
JOIN materials m ON im.material_id = m.id
WHERE im.tipe_mutasi IN ('penggunaan', 'pengembalian')
ORDER BY im.tanggal DESC
LIMIT 50;
```

### Cek Stok Bahan

Query untuk melihat stok terkini:

```sql
SELECT 
  kode,
  nama,
  stok_awal,
  stok_masuk,
  stok_keluar,
  stok_akhir,
  stok_minimum,
  stok_aktif
FROM materials
WHERE stok_aktif = true
ORDER BY nama;
```

## Troubleshooting

### Masalah: Stok tidak berkurang

**Penyebab dan Solusi**:

1. **Status order bukan "Proses Cetak" atau "Done"**
   - ✅ Pastikan status order sudah benar
   - Cek di console: "Status changed to production status"

2. **Produk tidak punya mapping ke bahan**
   - ✅ Set `bahan_id` di tabel `products`, ATAU
   - ✅ Tambah data di tabel `product_materials`
   - Cek console: "No material mapping found"

3. **Bahan tidak aktif (`stok_aktif = false`)**
   - ✅ Update: `UPDATE materials SET stok_aktif = true WHERE id = '...'`
   - Cek console: "Material ... is not active"

4. **Nama produk di order tidak match dengan nama di tabel products**
   - ✅ Pastikan `item_name` di `order_items` sama persis dengan `nama` di `products`
   - Cek console: "Product not found for item: ..."

### Masalah: Stok berkurang 2x lipat

**Penyebab**: Ada data di `product_materials` DAN `bahan_id` terisi

**Solusi**: 
- Pilih salah satu metode saja
- Jika pakai `product_materials`, set `bahan_id = NULL`
- Jika pakai `bahan_id`, hapus data di `product_materials`

### Masalah: Halaman Inventory tidak auto-refresh

**Solusi**: Lihat `INVENTORY_AUTO_REFRESH_IMPLEMENTATION.md`

## Best Practices

1. **Gunakan `product_materials` untuk produk kompleks**
   - Produk yang butuh banyak bahan
   - Butuh kontrol quantity_per_unit yang berbeda

2. **Gunakan `bahan_id` untuk produk sederhana**
   - Produk yang hanya pakai 1 bahan
   - Ratio 1:1 antara produk dan bahan

3. **Selalu set `stok_aktif = true` untuk bahan yang digunakan**
   - Bahan non-aktif tidak akan dikurangi stoknya

4. **Set `stok_minimum` untuk alert stok rendah**
   - Sistem akan warning di console jika stok <= minimum

5. **Monitor `inventory_movements` secara berkala**
   - Untuk audit trail dan troubleshooting

## Testing

### Test Case 1: Pengurangan Stok Normal

1. Buat bahan "Test Flexi" dengan stok_awal = 100, stok_aktif = true
2. Buat produk "Test Spanduk" dengan bahan_id = "Test Flexi"
3. Buat order 10 unit "Test Spanduk" dengan status "Proses Cetak"
4. **Expected**: 
   - Test Flexi: stok_keluar = 10, stok_akhir = 90
   - Ada log di inventory_movements

### Test Case 2: Pengembalian Stok

1. Lanjutan dari Test Case 1
2. Hapus order atau ubah status ke "Request"
3. **Expected**:
   - Test Flexi: stok_keluar = 0, stok_akhir = 100 (kembali ke awal)
   - Ada log pengembalian di inventory_movements

### Test Case 3: Product Materials dengan Multiple Bahan

1. Buat 2 bahan: "Test Flexi" dan "Test Tinta"
2. Buat produk "Test Banner"
3. Insert ke product_materials:
   - Test Banner → Test Flexi (qty_per_unit = 2)
   - Test Banner → Test Tinta (qty_per_unit = 0.5)
4. Order 10 unit "Test Banner" status "Proses Cetak"
5. **Expected**:
   - Test Flexi: stok_keluar = 20
   - Test Tinta: stok_keluar = 5

## Kesimpulan

Sistem pengurangan stok otomatis ini:
- ✅ Bekerja otomatis ketika order berstatus produksi
- ✅ Mendukung 2 metode mapping (product_materials dan bahan_id)
- ✅ Mencatat semua pergerakan stok di inventory_movements
- ✅ Auto-restore stok ketika order dihapus atau status berubah
- ✅ Halaman Inventory auto-refresh untuk menampilkan stok terbaru

**Pastikan produk sudah di-mapping ke bahan** agar sistem bisa bekerja dengan baik!
