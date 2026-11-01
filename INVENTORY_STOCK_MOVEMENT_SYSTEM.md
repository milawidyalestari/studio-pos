# Sistem Pergerakan Stok Inventory (Stok Masuk & Keluar)

## Overview

Sistem otomatis untuk mencatat **stok masuk** dan **stok keluar** di inventory berdasarkan:
1. **Transaksi Cashier** - Stok keluar saat penjualan
2. **Order Status** - Stok keluar saat status = "Proses Cetak" / "Processing" / "Done"
3. **Order Update** - Stok masuk saat status berubah dari production ke non-production
4. **Order Delete** - Stok masuk saat order dihapus

---

## 1. Stok Keluar (Automatic)

### **Trigger 1: Transaksi Cashier**

**Lokasi:** `src/pages/Cashier.tsx` - `handleCompleteTransaction()`

**Kapan:** Setelah transaksi cashier berhasil disimpan

**Kode:**
```typescript
// Reduce material stock for sold items
try {
  // Convert cart items to order items format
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
  console.log('✅ Inventory stock reduced successfully');
} catch (stockError) {
  console.error('Error reducing inventory stock:', stockError);
  // Don't block transaction if stock reduction fails
}
```

**Hasil:**
- Tabel `materials`: `stok_keluar` bertambah, `stok_akhir` berkurang
- Tabel `inventory_movements`: Record baru dengan `tipe_mutasi='keluar'`

---

### **Trigger 2: Order Status = Production**

**Lokasi:** `src/services/orderService.ts` - `createNewOrder()` & `updateExistingOrder()`

**Kapan:** 
- Order baru dibuat dengan status production
- Order existing diupdate ke status production

**Status Production:**
- "Proses Cetak"
- "Processing"
- "Done"
- "Completed"
- "Selesai"

**Kode:**
```typescript
// In createNewOrder()
const productionStatuses = ['proses cetak', 'processing', 'done', 'completed', 'selesai'];
const isProductionStatus = initialStatusName ? 
  productionStatuses.includes(initialStatusName.toLowerCase()) : false;

if (isProductionStatus && items && items.length > 0) {
  console.log('✅ New order created with production status, reducing material stock');
  await reduceMaterialStock(items);
}
```

**Hasil:**
- Tabel `materials`: `stok_keluar` bertambah, `stok_akhir` berkurang
- Tabel `inventory_movements`: Record baru dengan `tipe_mutasi='keluar'`

---

## 2. Stok Masuk (Automatic)

### **Trigger 1: Order Status Berubah dari Production**

**Lokasi:** `src/services/orderService.ts` - `updateExistingOrder()`

**Kapan:** Order status berubah dari production ke non-production

**Contoh:**
- "Proses Cetak" → "Design"
- "Processing" → "Pending"
- "Done" → "Cancelled"

**Kode:**
```typescript
// In updateExistingOrder()
const wasProductionStatus = oldStatusName ? 
  productionStatuses.includes(oldStatusName.toLowerCase()) : false;
const isProductionStatus = newStatusName ? 
  productionStatuses.includes(newStatusName.toLowerCase()) : false;

// Restore material stock if moving away from production status
if (wasProductionStatus && !isProductionStatus && existingItems && existingItems.length > 0) {
  console.log('Moving away from production status, restoring material stock');
  await restoreMaterialStock(existingItems);
}
```

**Hasil:**
- Tabel `materials`: `stok_keluar` berkurang, `stok_akhir` bertambah
- Tabel `inventory_movements`: Record baru dengan `tipe_mutasi='masuk'`

---

### **Trigger 2: Order Dihapus**

**Lokasi:** `src/services/orderService.ts` - `deleteOrder()`

**Kapan:** Order dengan status production dihapus

**Kode:**
```typescript
// Get order status before deletion
const orderToDelete = await databaseService.query('orders', {
  where: { id: orderId },
  limit: 1
});

const statusName = orderToDelete?.status_name;
const wasProductionStatus = statusName === 'Proses Cetak' || statusName === 'Done';

// Get order items before deletion
const orderItems = await databaseService.query('order_items', {
  where: { order_id: orderId }
});

// Restore material stock if order was in production status
if (wasProductionStatus && orderItems && orderItems.length > 0) {
  console.log('Restoring material stock for deleted order');
  await restoreMaterialStock(orderItems);
}
```

**Hasil:**
- Tabel `materials`: `stok_keluar` berkurang, `stok_akhir` bertambah
- Tabel `inventory_movements`: Record baru dengan `tipe_mutasi='masuk'`

---

## 3. Fungsi Inti

### **reduceMaterialStock()**

**Lokasi:** `src/services/orderService.ts`

**Export:** `export const reduceMaterialStock = async (orderItems: any[])`

**Proses:**
1. Loop setiap item di order
2. Cari produk berdasarkan `item_name`
3. Cari material yang digunakan:
   - **Metode 1:** Via `product_materials` (many-to-many)
   - **Metode 2:** Via `bahan_id` (direct)
4. Hitung quantity: `order_qty × quantity_per_unit`
5. Update `materials`: `stok_keluar += qty`, `stok_akhir -= qty`
6. Insert `inventory_movements`: `tipe_mutasi='keluar'`, `jumlah=qty` (positif)

**Console Log:**
```
Starting material stock reduction for order items: [...]
Using product_materials for product: Banner
✅ Successfully reduced stock for material Vinyl: 10 units (via product_materials)
⚠️ Warning: Material Vinyl stock is at or below minimum (5/10)
```

---

### **restoreMaterialStock()**

**Lokasi:** `src/services/orderService.ts`

**Export:** `export const restoreMaterialStock = async (orderItems: any[])`

**Proses:**
1. Loop setiap item di order
2. Cari produk berdasarkan `item_name`
3. Cari material yang digunakan:
   - **Metode 1:** Via `product_materials` (many-to-many)
   - **Metode 2:** Via `bahan_id` (direct)
4. Hitung quantity: `order_qty × quantity_per_unit`
5. Update `materials`: `stok_keluar -= qty`, `stok_akhir += qty`
6. Insert `inventory_movements`: `tipe_mutasi='masuk'`, `jumlah=qty` (positif)

**Console Log:**
```
Starting material stock restoration for order items: [...]
Using product_materials for restoring product: Banner
✅ Successfully restored stock for material Vinyl: 10 units (via product_materials)
```

---

## 4. Format Data di Database

### **Tabel: materials**

| Kolom | Sebelum | Stok Keluar | Stok Masuk |
|-------|---------|-------------|------------|
| `stok_awal` | 100 | 100 | 100 |
| `stok_masuk` | 0 | 0 | 0 |
| `stok_keluar` | 0 | **+10** → 10 | **-10** → 0 |
| `stok_akhir` | 100 | **-10** → 90 | **+10** → 100 |

### **Tabel: inventory_movements**

**Stok Keluar:**
```json
{
  "material_id": "uuid-material",
  "tanggal": "2025-11-03T11:41:00Z",
  "tipe_mutasi": "keluar",
  "jumlah": 10,
  "keterangan": "Stok Keluar - Order: Banner (5 unit × 2 bahan/unit = 10 total)",
  "user_id": null
}
```

**Stok Masuk:**
```json
{
  "material_id": "uuid-material",
  "tanggal": "2025-11-03T11:42:00Z",
  "tipe_mutasi": "masuk",
  "jumlah": 10,
  "keterangan": "Stok Masuk - Pengembalian Order: Banner (5 unit × 2 bahan/unit = 10 total)",
  "user_id": null
}
```

---

## 5. Query untuk Melihat Pergerakan Stok

### **Lihat Semua Pergerakan Stok (Hari Ini)**

```sql
SELECT 
  im.tanggal,
  m.nama as material_name,
  im.tipe_mutasi,
  im.jumlah,
  im.keterangan,
  CASE 
    WHEN im.tipe_mutasi = 'masuk' THEN '+' || im.jumlah
    WHEN im.tipe_mutasi = 'keluar' THEN '-' || im.jumlah
    ELSE im.jumlah::text
  END as movement
FROM inventory_movements im
JOIN materials m ON im.material_id = m.id
WHERE DATE(im.tanggal) = CURRENT_DATE
ORDER BY im.tanggal DESC;
```

### **Lihat Stok Material dengan History**

```sql
SELECT 
  m.nama,
  m.stok_awal,
  m.stok_masuk,
  m.stok_keluar,
  m.stok_akhir,
  COUNT(im.id) as total_movements,
  SUM(CASE WHEN im.tipe_mutasi = 'masuk' THEN im.jumlah ELSE 0 END) as total_masuk,
  SUM(CASE WHEN im.tipe_mutasi = 'keluar' THEN im.jumlah ELSE 0 END) as total_keluar
FROM materials m
LEFT JOIN inventory_movements im ON m.id = im.material_id
WHERE m.stok_aktif = true
GROUP BY m.id, m.nama, m.stok_awal, m.stok_masuk, m.stok_keluar, m.stok_akhir
ORDER BY m.nama;
```

### **Lihat Detail Pergerakan per Material**

```sql
-- Ganti 'Vinyl' dengan nama material Anda
SELECT 
  im.tanggal,
  im.tipe_mutasi,
  im.jumlah,
  im.keterangan,
  m.stok_akhir as current_stock
FROM inventory_movements im
JOIN materials m ON im.material_id = m.id
WHERE m.nama = 'Vinyl'
ORDER BY im.tanggal DESC
LIMIT 20;
```

---

## 6. Testing Scenarios

### **Scenario 1: Cashier Transaction**

**Steps:**
1. Buka halaman Cashier
2. Tambahkan produk "Banner" (qty: 5) ke cart
3. Pilih metode pembayaran "Tunai"
4. Klik "Bayar"

**Expected Result:**
- ✅ Transaksi berhasil disimpan
- ✅ Console log: "🛒 Reducing inventory stock for cashier transaction"
- ✅ Console log: "✅ Successfully reduced stock for material Vinyl: 10 units"
- ✅ Database `materials`: `stok_keluar` bertambah 10
- ✅ Database `inventory_movements`: Record baru dengan `tipe_mutasi='keluar'`

---

### **Scenario 2: Order Status Change (Production)**

**Steps:**
1. Buka halaman Orders
2. Edit order existing dengan status "Design"
3. Ubah status ke "Proses Cetak"
4. Save order

**Expected Result:**
- ✅ Console log: "🔍 Checking status change for material stock adjustment"
- ✅ Console log: "✅ Status changed to production status, reducing material stock"
- ✅ Database `materials`: `stok_keluar` bertambah
- ✅ Database `inventory_movements`: Record baru dengan `tipe_mutasi='keluar'`

---

### **Scenario 3: Order Status Change (Pengembalian)**

**Steps:**
1. Buka halaman Orders
2. Edit order dengan status "Proses Cetak"
3. Ubah status ke "Design" atau "Pending"
4. Save order

**Expected Result:**
- ✅ Console log: "Moving away from production status, restoring material stock"
- ✅ Console log: "✅ Successfully restored stock for material Vinyl: 10 units"
- ✅ Database `materials`: `stok_keluar` berkurang, `stok_akhir` bertambah
- ✅ Database `inventory_movements`: Record baru dengan `tipe_mutasi='masuk'`

---

### **Scenario 4: Order Deletion**

**Steps:**
1. Buka halaman Orders
2. Hapus order dengan status "Proses Cetak"
3. Confirm deletion

**Expected Result:**
- ✅ Console log: "Restoring material stock for deleted order"
- ✅ Database `materials`: `stok_keluar` berkurang, `stok_akhir` bertambah
- ✅ Database `inventory_movements`: Record baru dengan `tipe_mutasi='masuk'`

---

## 7. Troubleshooting

### **Problem: Stok tidak berkurang di Cashier**

**Check:**
1. Console log muncul? "🛒 Reducing inventory stock..."
2. Produk punya relasi ke material? (via `product_materials` atau `bahan_id`)
3. Material `stok_aktif = true`?

**Solution:**
```sql
-- Cek mapping produk-material
SELECT 
  p.nama as product_name,
  p.bahan_id,
  m.nama as material_direct,
  pm.material_id,
  pm.quantity_per_unit,
  m2.nama as material_from_pm
FROM products p
LEFT JOIN materials m ON p.bahan_id = m.id
LEFT JOIN product_materials pm ON p.id = pm.product_id
LEFT JOIN materials m2 ON pm.material_id = m2.id
WHERE p.nama = 'Banner';  -- Ganti dengan nama produk
```

---

### **Problem: Stok tidak kembali saat status berubah**

**Check:**
1. Console log muncul? "Moving away from production status..."
2. Status lama adalah production status?
3. Status baru bukan production status?

**Debug:**
```typescript
console.log('wasProductionStatus:', wasProductionStatus);
console.log('isProductionStatus:', isProductionStatus);
```

---

### **Problem: Duplicate stok keluar**

**Cause:** Fungsi `reduceMaterialStock` dipanggil 2x

**Solution:** Pastikan logic di `updateExistingOrder`:
```typescript
// Only reduce if NOT was production AND NOW is production
if (!wasProductionStatus && isProductionStatus) {
  await reduceMaterialStock(items);
}
```

---

## 8. Summary

### **Stok Keluar (Automatic)**
✅ Cashier transaction → `reduceMaterialStock()`  
✅ Order created with production status → `reduceMaterialStock()`  
✅ Order updated to production status → `reduceMaterialStock()`  

### **Stok Masuk (Automatic)**
✅ Order status changed from production → `restoreMaterialStock()`  
✅ Order deleted (was production) → `restoreMaterialStock()`  

### **Database Changes**
✅ `materials.stok_keluar` - Otomatis update  
✅ `materials.stok_akhir` - Otomatis update  
✅ `inventory_movements` - Otomatis insert record  

### **Tipe Mutasi**
- `keluar` - Stok berkurang (penjualan, produksi)
- `masuk` - Stok bertambah (pengembalian, pembelian)

---

## 9. Future Enhancements

1. **Manual Stock Adjustment** - UI untuk adjust stok manual
2. **Stock Transfer** - Transfer stok antar gudang
3. **Stock Opname** - Pencatatan stok fisik vs sistem
4. **Low Stock Alert** - Notifikasi otomatis jika stok <= minimum
5. **Batch/Lot Tracking** - Track stok per batch/lot
6. **Expiry Date Tracking** - Track material dengan tanggal kadaluarsa
7. **Stock Reservation** - Reserve stok untuk order tertentu
8. **Multi-Warehouse** - Support multiple warehouse locations

---

**Last Updated:** 2025-11-03  
**Version:** 1.0.0
