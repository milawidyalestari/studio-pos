# Sistem Pengurangan Stok Otomatis dari Order ke Inventory

## Overview
Sistem ini secara otomatis mengurangi stok bahan (materials) dari inventory ketika order mencapai status produksi tertentu.

## Cara Kerja

### 1. **Trigger Pengurangan Stok**
Stok bahan akan dikurangi secara otomatis dalam 2 kondisi:

#### A. Order Baru dengan Status Produksi
- Ketika order **baru dibuat** dengan status `"Proses Cetak"` atau `"Done"`
- Stok langsung dikurangi saat order disimpan

#### B. Update Status Order ke Produksi
- Ketika status order **diubah** dari status non-produksi ke `"Proses Cetak"` atau `"Done"`
- Sistem memastikan tidak ada double deduction (pengurangan ganda)

### 2. **Proses Pengurangan Stok**

```
Order Items → Product → Product Materials → Materials → Update Stock
```

#### Langkah Detail:
1. **Ambil Order Items** dari order yang dibuat/diupdate
2. **Cari Product** berdasarkan `item_name` di tabel `products`
3. **Cari Product Materials** di tabel `product_materials` untuk mendapatkan:
   - `material_id`: ID bahan yang digunakan
   - `quantity_per_unit`: Jumlah bahan per unit produk
4. **Ambil Material Details** dari tabel `materials`
5. **Hitung Pengurangan**:
   ```
   quantityToReduce = orderQty × quantity_per_unit
   ```
   Contoh: Order 10 banner, setiap banner butuh 2m² vinyl
   ```
   quantityToReduce = 10 × 2 = 20m²
   ```
6. **Update Stock**:
   ```
   stok_keluar (baru) = stok_keluar (lama) + quantityToReduce
   stok_akhir (baru) = stok_akhir (lama) - quantityToReduce
   ```
7. **Catat Inventory Movement** di tabel `inventory_movements`

### 3. **Validasi & Keamanan**

#### Validasi yang Dilakukan:
- ✅ Cek apakah produk ditemukan
- ✅ Cek apakah produk memiliki material terkait
- ✅ Cek apakah material `stok_aktif = true`
- ✅ Cek apakah quantity > 0
- ✅ Cek apakah status berubah (untuk menghindari double deduction)

#### Pencegahan Double Deduction:
```typescript
if (!wasProductionStatus && isProductionStatus) {
  // Hanya kurangi stok jika:
  // - Status SEBELUMNYA bukan produksi
  // - Status SEKARANG adalah produksi
  await reduceMaterialStock(items);
}
```

### 4. **Inventory Movement Tracking**

Setiap pengurangan stok dicatat di tabel `inventory_movements`:
```sql
{
  material_id: "xxx",
  tanggal: "2025-11-03T07:38:00Z",
  tipe_mutasi: "penggunaan",
  jumlah: -20,  // Negatif karena pengurangan
  keterangan: "Penggunaan untuk order: Banner (10 unit × 2 bahan = 20 total)"
}
```

### 5. **Warning Stok Minimum**

Sistem akan memberikan warning di console jika stok mencapai atau di bawah minimum:
```
Warning: Material Vinyl stock is at or below minimum (5/10)
```

## Struktur Database

### Tabel yang Terlibat:

#### 1. `orders`
- `id`: Primary key
- `order_number`: Nomor order
- `status_id`: Foreign key ke `order_statuses`

#### 2. `order_items`
- `id`: Primary key
- `order_id`: Foreign key ke `orders`
- `item_name`: Nama produk
- `quantity`: Jumlah order

#### 3. `products`
- `id`: Primary key
- `kode`: Kode produk
- `nama`: Nama produk

#### 4. `product_materials` (Junction Table)
- `product_id`: Foreign key ke `products`
- `material_id`: Foreign key ke `materials`
- `quantity_per_unit`: Jumlah bahan per unit produk

#### 5. `materials`
- `id`: Primary key
- `kode`: Kode bahan
- `nama`: Nama bahan
- `stok_akhir`: Stok tersedia
- `stok_keluar`: Total stok keluar
- `stok_aktif`: Boolean, apakah tracking stok aktif
- `stok_minimum`: Threshold minimum

#### 6. `inventory_movements`
- `material_id`: Foreign key ke `materials`
- `tanggal`: Tanggal mutasi
- `tipe_mutasi`: "penggunaan", "pembelian", dll
- `jumlah`: Jumlah (negatif untuk pengurangan)
- `keterangan`: Deskripsi

#### 7. `order_statuses`
- `id`: Primary key
- `name`: Nama status (e.g., "Proses Cetak", "Done")

## Contoh Flow

### Scenario: Order 5 Banner

1. **Input Order**:
   - Item: Banner
   - Quantity: 5
   - Status: "Proses Cetak"

2. **System Process**:
   ```
   1. Cari produk "Banner" → product_id = "P001"
   2. Cari materials untuk P001:
      - Vinyl: 2m² per banner
      - Tinta: 0.5L per banner
   3. Hitung pengurangan:
      - Vinyl: 5 × 2 = 10m²
      - Tinta: 5 × 0.5 = 2.5L
   4. Update stock:
      - Vinyl: stok_akhir -= 10
      - Tinta: stok_akhir -= 2.5
   5. Catat movement untuk kedua material
   ```

3. **Result**:
   - ✅ Stok Vinyl berkurang 10m²
   - ✅ Stok Tinta berkurang 2.5L
   - ✅ Movement tercatat di inventory_movements
   - ✅ Console log menampilkan hasil

## File Terkait

### 1. `src/services/orderService.ts`
**Fungsi Utama**:
- `reduceMaterialStock(orderItems)`: Mengurangi stok bahan
- `createNewOrder(orderData)`: Membuat order baru + kurangi stok
- `updateExistingOrder(orderId, orderData)`: Update order + kurangi stok jika status berubah

**Lines**:
- Line 16-108: Implementasi `reduceMaterialStock`
- Line 542-545: Trigger saat update status
- Line 674-677: Trigger saat create order baru

### 2. `src/components/RequestOrderModal.tsx`
- Komponen untuk membuat/edit order
- Memanggil `orderService.saveOrderToDatabase()`

### 3. `src/hooks/useOrders.ts`
- Hook untuk operasi CRUD order
- Wrapper untuk `orderService`

## Konfigurasi

### Setup Product Materials
Untuk setiap produk, Anda perlu mengatur material yang digunakan:

```sql
INSERT INTO product_materials (product_id, material_id, quantity_per_unit)
VALUES 
  ('P001', 'M001', 2),    -- Banner butuh 2m² Vinyl
  ('P001', 'M002', 0.5);  -- Banner butuh 0.5L Tinta
```

### Aktifkan Tracking Stok
Pastikan material memiliki `stok_aktif = true`:

```sql
UPDATE materials 
SET stok_aktif = true 
WHERE kode IN ('M001', 'M002');
```

## Monitoring & Debugging

### Console Logs
Sistem memberikan log detail untuk monitoring:

```
✅ Starting material stock reduction for order items: [...]
✅ Successfully reduced stock for material Vinyl: 10 units
⚠️  Warning: Material Vinyl stock is at or below minimum (5/10)
✅ Material stock reduction completed successfully
```

### Error Handling
- Jika produk tidak ditemukan: Skip item, lanjut ke item berikutnya
- Jika material tidak aktif: Skip material
- Jika terjadi error: Log error, throw exception

## Limitasi & Catatan

1. **Tidak Ada Rollback Otomatis**
   - Jika order dibatalkan, stok tidak otomatis kembali
   - Perlu manual adjustment atau fitur tambahan

2. **Dependency pada Product Materials**
   - Produk harus memiliki relasi di `product_materials`
   - Jika tidak ada, stok tidak akan dikurangi

3. **Status-Based Trigger**
   - Hanya trigger pada status "Proses Cetak" atau "Done"
   - Status lain tidak akan mengurangi stok

4. **Matching by Name**
   - Sistem mencari produk berdasarkan `nama` (case-sensitive)
   - Pastikan nama di order_items sama persis dengan di products

## Rekomendasi

### 1. Tambahkan Fitur Restore Stock
Untuk order yang dibatalkan atau dikembalikan:
```typescript
const restoreMaterialStock = async (orderItems: any[]) => {
  // Implementasi kebalikan dari reduceMaterialStock
  // Tambahkan kembali stok yang sudah dikurangi
}
```

### 2. Notifikasi Stok Rendah
Kirim notifikasi ke admin jika stok di bawah minimum:
```typescript
if (newStokAkhir <= material.stok_minimum) {
  await NotificationService.createLowStockNotification(material.id);
}
```

### 3. Audit Trail
Simpan reference ke order di inventory_movements:
```typescript
await supabase.from('inventory_movements').insert({
  material_id: material.id,
  order_id: orderId,  // Tambahkan field ini
  // ... fields lainnya
});
```

### 4. Batch Processing
Untuk performa lebih baik, gunakan batch update:
```typescript
// Update multiple materials in one transaction
const updates = materials.map(m => ({
  id: m.id,
  stok_akhir: m.stok_akhir - quantityToReduce
}));
await supabase.from('materials').upsert(updates);
```

## Testing

### Test Case 1: Order Baru dengan Status Produksi
```
Input: Order baru, status = "Proses Cetak"
Expected: Stok berkurang sesuai quantity
```

### Test Case 2: Update Status ke Produksi
```
Input: Order existing, status berubah dari "Pending" ke "Proses Cetak"
Expected: Stok berkurang sesuai quantity
```

### Test Case 3: Update Status dalam Produksi
```
Input: Order existing, status berubah dari "Proses Cetak" ke "Done"
Expected: Stok TIDAK berkurang (sudah dikurangi sebelumnya)
```

### Test Case 4: Material Tidak Aktif
```
Input: Material dengan stok_aktif = false
Expected: Stok TIDAK berkurang, skip material
```

---

**Last Updated**: November 3, 2025
**Version**: 1.0
