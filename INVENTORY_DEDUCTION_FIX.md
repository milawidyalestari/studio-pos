# Fix: Pengurangan Stok Inventory Tidak Bekerja

## Masalah yang Ditemukan

Sistem pengurangan stok inventory pada order **TIDAK BEKERJA** karena ada disconnect antara UI dan service layer.

### Root Cause Analysis

1. **Ada 2 hook berbeda untuk orders:**
   - `src/hooks/useOrders.ts` ✅ **DIGUNAKAN** oleh UI (Orderan.tsx, RequestOrderModal.tsx)
   - `src/hooks/use-orders.ts` ❌ **TIDAK DIGUNAKAN**

2. **Hook yang aktif (`useOrders.ts`) TIDAK memanggil fungsi pengurangan stok:**
   - Saat create/update order, hanya menyimpan ke database
   - Tidak ada integrasi dengan `reduceMaterialStock()` dari `orderService.ts`

3. **Fungsi pengurangan stok sudah ada tapi tidak dipanggil:**
   - File: `src/services/orderService.ts`
   - Fungsi `reduceMaterialStock()` dan `restoreMaterialStock()` sudah lengkap
   - Tapi tidak pernah dipanggil dari flow order yang sebenarnya

4. **Tidak ada database trigger:**
   - Tidak ada trigger otomatis di database untuk mengurangi stok
   - Semua dokumentasi menjelaskan sistem yang tidak terimplementasi

## Solusi yang Diterapkan

### 1. Export Fungsi dari orderService.ts

**File:** `src/services/orderService.ts`

```typescript
// Ubah dari const menjadi export
export const reduceMaterialStock = async (orderItems: any[]) => { ... }
export const restoreMaterialStock = async (orderItems: any[]) => { ... }
```

### 2. Integrasikan ke useOrders.ts Hook

**File:** `src/hooks/useOrders.ts`

#### Import fungsi:
```typescript
import { reduceMaterialStock, restoreMaterialStock } from '@/services/orderService';
```

#### Update `createOrderMutation`:
- Cek apakah status awal adalah production status
- Jika ya, kurangi stok material setelah order dibuat

```typescript
// Check if initial status is production status - reduce stock if yes
if (orderData.status_id) {
  const statusData = await databaseService.query('order_statuses', {
    where: { id: orderData.status_id },
    limit: 1
  });
  const statusName = statusData[0]?.name?.toLowerCase() || '';
  const productionStatuses = ['proses cetak', 'processing', 'done', 'completed', 'selesai'];
  const isProductionStatus = productionStatuses.includes(statusName);
  
  if (isProductionStatus && orderItems.length > 0) {
    console.log('✅ New order created with production status, reducing material stock');
    await reduceMaterialStock(orderItems);
  }
}
```

#### Update `updateOrderMutation`:
- Cek perubahan status dari/ke production status
- Kurangi stok jika status berubah KE production
- Kembalikan stok jika status berubah DARI production

```typescript
// Handle material stock changes based on status change
if (!wasProductionStatus && isProductionStatus) {
  // Status changed TO production - reduce stock
  const itemsToProcess = items && items.length > 0 ? items : originalOrderItems;
  if (itemsToProcess && itemsToProcess.length > 0) {
    console.log('✅ Status changed to production, reducing material stock');
    await reduceMaterialStock(itemsToProcess);
  }
} else if (wasProductionStatus && !isProductionStatus) {
  // Status changed FROM production to non-production - restore stock
  if (originalOrderItems && originalOrderItems.length > 0) {
    console.log('✅ Status changed from production, restoring material stock');
    await restoreMaterialStock(originalOrderItems);
  }
}
```

### 3. Fix deleteOrderService.ts

**File:** `src/services/deleteOrderService.ts`

Perbaiki pencarian produk dari `kode` menjadi `nama` agar konsisten dengan `orderService.ts`:

```typescript
// Cari produk berdasarkan item_name (nama produk)
const products = await databaseService.query('products', {
  where: { nama: item.item_name }  // ✅ Gunakan nama, bukan kode
});
```

## Cara Kerja Sistem Setelah Fix

### 1. Create Order dengan Status Production
```
User membuat order baru dengan status "Proses Cetak"
  ↓
createOrderMutation dipanggil
  ↓
Order disimpan ke database
  ↓
Order items disimpan ke database
  ↓
Cek status: "Proses Cetak" = production status ✅
  ↓
reduceMaterialStock() dipanggil
  ↓
Stok bahan dikurangi berdasarkan product_materials atau bahan_id
  ↓
inventory_movements dicatat
```

### 2. Update Order Status ke Production
```
User mengubah status order dari "Design" ke "Proses Cetak"
  ↓
updateOrderMutation dipanggil
  ↓
Cek status lama: "Design" = bukan production ❌
Cek status baru: "Proses Cetak" = production ✅
  ↓
reduceMaterialStock() dipanggil
  ↓
Stok bahan dikurangi
```

### 3. Update Order Status dari Production
```
User mengubah status order dari "Proses Cetak" ke "Design"
  ↓
updateOrderMutation dipanggil
  ↓
Cek status lama: "Proses Cetak" = production ✅
Cek status baru: "Design" = bukan production ❌
  ↓
restoreMaterialStock() dipanggil
  ↓
Stok bahan dikembalikan
```

### 4. Delete Order dengan Status Production
```
User menghapus order dengan status "Proses Cetak"
  ↓
deleteOrderFromDatabase() dipanggil
  ↓
Cek status: "Proses Cetak" = production ✅
  ↓
restoreMaterialStock() dipanggil
  ↓
Stok bahan dikembalikan
  ↓
Order dihapus
```

## Status Production yang Didukung

Sistem mengenali status berikut sebagai production status:
- `proses cetak`
- `processing`
- `done`
- `completed`
- `selesai`

## Metode Pengurangan Stok

### Metode 1: product_materials (Many-to-Many)
Jika produk memiliki relasi di tabel `product_materials`:
```sql
-- Contoh: 1 Spanduk = 2 meter Flexi + 0.5 liter Tinta
INSERT INTO product_materials (product_id, material_id, quantity_per_unit)
VALUES 
  ('uuid-spanduk', 'uuid-flexi', 2.0),
  ('uuid-spanduk', 'uuid-tinta', 0.5);
```

Perhitungan: `stok_dikurangi = order_quantity × quantity_per_unit`

### Metode 2: bahan_id (One-to-One)
Jika produk memiliki `bahan_id` langsung:
```sql
UPDATE products SET bahan_id = 'uuid-flexi' WHERE nama = 'Spanduk';
```

Perhitungan: `stok_dikurangi = order_quantity` (ratio 1:1)

## Update Database

### Tabel materials
```sql
UPDATE materials 
SET 
  stok_keluar = stok_keluar + [quantity],
  stok_akhir = stok_akhir - [quantity],
  updated_at = NOW()
WHERE id = [material_id];
```

### Tabel inventory_movements
```sql
INSERT INTO inventory_movements (
  material_id, 
  tanggal, 
  tipe_mutasi, 
  jumlah, 
  keterangan
) VALUES (
  [material_id],
  NOW(),
  'keluar',  -- atau 'pengembalian' untuk restore
  [quantity],
  'Stok Keluar - Order: [item_name] ([qty] unit)'
);
```

## Testing

### Test Case 1: Create Order dengan Production Status
1. Buat order baru dengan status "Proses Cetak"
2. Tambahkan item yang memiliki mapping ke bahan
3. **Expected:** Stok bahan berkurang sesuai quantity

### Test Case 2: Update Status ke Production
1. Buat order dengan status "Design"
2. Ubah status menjadi "Proses Cetak"
3. **Expected:** Stok bahan berkurang

### Test Case 3: Update Status dari Production
1. Buat order dengan status "Proses Cetak"
2. Ubah status menjadi "Design"
3. **Expected:** Stok bahan dikembalikan

### Test Case 4: Delete Order Production
1. Buat order dengan status "Proses Cetak"
2. Hapus order
3. **Expected:** Stok bahan dikembalikan

### Test Case 5: Produk Tanpa Mapping
1. Buat order dengan produk yang tidak ada mapping bahan
2. **Expected:** Tidak ada error, hanya log warning

## Monitoring

### Console Logs
Sistem akan menampilkan log di browser console:
```
✅ New order created with production status, reducing material stock
✅ Status changed to production, reducing material stock
✅ Status changed from production, restoring material stock
✅ Successfully reduced stock for material Flexi Korea: 20 units (via product_materials)
⚠️ Warning: Material Flexi Korea stock is at or below minimum (5/10)
⚠️ No material mapping found for product: Jasa Desain
```

### Query untuk Monitoring
```sql
-- Lihat pergerakan stok terbaru
SELECT 
  m.nama as bahan,
  im.tanggal,
  im.tipe_mutasi,
  im.jumlah,
  im.keterangan
FROM inventory_movements im
JOIN materials m ON im.material_id = m.id
ORDER BY im.tanggal DESC
LIMIT 50;

-- Lihat stok bahan terkini
SELECT 
  nama,
  stok_awal,
  stok_masuk,
  stok_keluar,
  stok_akhir,
  stok_minimum
FROM materials
WHERE stok_aktif = true
ORDER BY nama;
```

## Files Modified

1. ✅ `src/services/orderService.ts` - Export reduceMaterialStock & restoreMaterialStock
2. ✅ `src/hooks/useOrders.ts` - Integrate stock reduction logic
3. ✅ `src/services/deleteOrderService.ts` - Fix product lookup

## Changelog

**Date:** 2025-11-03

**Changes:**
- ✅ Fixed inventory deduction not working on order create/update
- ✅ Integrated reduceMaterialStock into useOrders hook
- ✅ Added stock restoration when status changes from production
- ✅ Fixed deleteOrderService to use correct product lookup
- ✅ Added comprehensive logging for debugging

**Impact:**
- Inventory stock will now automatically reduce when orders reach production status
- Stock will be restored when orders are deleted or status changes from production
- System is now consistent with documentation (INVENTORY_AUTO_DEDUCTION_GUIDE.md)
