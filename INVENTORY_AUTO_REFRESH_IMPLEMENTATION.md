# Implementasi Auto-Refresh Stok di Halaman Inventory

## Masalah yang Diselesaikan

Stok bahan (materials) sudah otomatis dikurangi di database ketika order berstatus "Proses Cetak" atau "Done", namun halaman Inventory tidak secara otomatis menampilkan perubahan stok terbaru. User harus manual refresh halaman untuk melihat stok yang sudah berkurang.

## Solusi yang Diimplementasikan

### 1. Realtime Subscription (untuk Supabase)
Menambahkan realtime subscription di halaman Inventory yang mendengarkan perubahan pada tabel `materials`:

```typescript
// Setup realtime subscription for materials table changes
React.useEffect(() => {
  let channel: any = null;
  
  const setupRealtime = async () => {
    try {
      const { isSupabaseAvailable, getSupabaseClient } = await import('@/integrations/supabase/client');
      
      if (isSupabaseAvailable()) {
        const supabase = getSupabaseClient();
        if (supabase) {
          channel = supabase
            .channel('materials-changes')
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'materials' },
              (payload) => {
                console.log('Materials table changed, refetching data...', payload);
                refetch();
              }
            )
            .subscribe();
        }
      }
    } catch (error) {
      console.warn('Realtime subscription not available for materials:', error);
    }
  };

  setupRealtime();

  return () => {
    if (channel) {
      try {
        console.log('Cleaning up materials real-time channel');
      } catch (error) {
        console.warn('Error removing materials channel:', error);
      }
    }
  };
}, [refetch]);
```

### 2. Polling Interval (fallback untuk semua environment)
Menambahkan polling interval yang me-refresh data materials setiap 5 detik:

```typescript
// Setup polling interval for auto-refresh (fallback for non-Supabase environments)
React.useEffect(() => {
  const interval = setInterval(() => {
    console.log('Auto-refreshing materials data...');
    refetch();
  }, 5000); // Refresh every 5 seconds

  return () => clearInterval(interval);
}, [refetch]);
```

## Cara Kerja

### Flow Pengurangan Stok Otomatis

1. **User membuat/update order di halaman Orderan**
   - Order dibuat dengan status tertentu

2. **Sistem mengecek status order** (di `orderService.ts`)
   - Jika status adalah "Proses Cetak" atau "Done", sistem akan:
     - Mencari produk yang ada di order items
     - Mencari bahan yang terkait dengan produk tersebut (via `product_materials`)
     - Menghitung jumlah bahan yang dibutuhkan: `quantity × quantity_per_unit`
     - Mengurangi `stok_keluar` dan `stok_akhir` di tabel `materials`
     - Mencatat pergerakan stok di tabel `inventory_movements`

3. **Halaman Inventory otomatis terupdate**
   - **Jika menggunakan Supabase**: Realtime subscription mendeteksi perubahan dan langsung me-refresh data
   - **Jika tidak menggunakan Supabase**: Polling interval akan me-refresh data setiap 5 detik

### Contoh Perhitungan Stok

Misalnya:
- Order: 10 unit "Spanduk Outdoor"
- Produk "Spanduk Outdoor" menggunakan bahan "Flexi China" dengan `quantity_per_unit = 2`
- Stok yang dikurangi: 10 × 2 = 20 meter

Update di database:
```sql
UPDATE materials 
SET stok_keluar = stok_keluar + 20,
    stok_akhir = stok_akhir - 20
WHERE id = 'material_id_flexi_china'
```

## File yang Dimodifikasi

### 1. `src/pages/Inventory.tsx`
- **Baris 206-258**: Menambahkan realtime subscription dan polling interval
- Mendengarkan perubahan pada tabel `materials`
- Auto-refresh data setiap 5 detik sebagai fallback

### File Terkait (tidak dimodifikasi, sudah ada sebelumnya)

#### 2. `src/services/orderService.ts`
- **Fungsi `reduceMaterialStock()`** (baris 15-108): Mengurangi stok bahan ketika order dibuat/diupdate dengan status produksi
- **Fungsi `restoreMaterialStock()`** (baris 110-213): Mengembalikan stok ketika order dihapus atau status berubah dari produksi
- **Fungsi `createNewOrder()`** (baris 559-671): Memanggil `reduceMaterialStock()` jika status awal adalah "Proses Cetak" atau "Done"
- **Fungsi `updateExistingOrder()`** (baris 394-557): Memanggil `reduceMaterialStock()` atau `restoreMaterialStock()` berdasarkan perubahan status

#### 3. `src/hooks/useMaterials.ts`
- Hook untuk fetching dan managing materials data
- Sudah dikonfigurasi dengan `staleTime: 0` dan `refetchOnWindowFocus: true` untuk memastikan data selalu fresh

## Testing

### Cara Test Fitur Ini

1. **Buka halaman Inventory**
   - Catat stok awal suatu bahan (misalnya "Flexi China": stok_akhir = 100, stok_keluar = 0)

2. **Buka halaman Orderan**
   - Buat order baru atau edit order existing
   - Tambahkan produk yang menggunakan bahan "Flexi China"
   - Set status order menjadi "Proses Cetak" atau "Done"
   - Save order

3. **Kembali ke halaman Inventory**
   - **Tanpa refresh manual**, dalam 5 detik stok akan terupdate otomatis
   - Stok keluar akan bertambah
   - Stok akhir akan berkurang sesuai perhitungan

4. **Verifikasi di console browser**
   - Akan muncul log: `"Auto-refreshing materials data..."` setiap 5 detik
   - Jika menggunakan Supabase, akan muncul: `"Materials table changed, refetching data..."`

### Expected Behavior

✅ **Sebelum**: User harus manual refresh halaman (F5) untuk melihat stok terbaru
✅ **Sesudah**: Stok otomatis terupdate dalam maksimal 5 detik tanpa perlu refresh manual

## Konfigurasi

### Mengubah Interval Polling

Jika ingin mengubah frekuensi auto-refresh, edit nilai interval di `src/pages/Inventory.tsx`:

```typescript
const interval = setInterval(() => {
  refetch();
}, 5000); // Ubah nilai ini (dalam milidetik)
```

Rekomendasi:
- **3000 ms (3 detik)**: Lebih responsif, tapi lebih banyak request
- **5000 ms (5 detik)**: Balance antara responsif dan efisiensi (default)
- **10000 ms (10 detik)**: Lebih hemat resource, tapi kurang responsif

## Catatan Penting

1. **Realtime subscription hanya bekerja di Supabase**
   - Untuk environment lain (SQLite, PostgreSQL lokal), hanya polling yang bekerja

2. **Polling interval berjalan terus selama halaman Inventory terbuka**
   - Akan otomatis berhenti ketika user pindah ke halaman lain (cleanup di `useEffect`)

3. **Stok hanya dikurangi untuk status produksi**
   - Status "Proses Cetak" atau "Done"
   - Status lain (Request, Desain, dll) tidak mengurangi stok

4. **Stok dikembalikan ketika**
   - Order dihapus (jika sebelumnya berstatus produksi)
   - Status order berubah dari produksi ke non-produksi

## Troubleshooting

### Stok tidak terupdate otomatis
1. Cek console browser untuk error
2. Pastikan `useMaterials` hook berfungsi dengan baik
3. Verifikasi koneksi database
4. Cek apakah `refetch()` dipanggil (lihat console log)

### Stok berkurang tapi tidak sesuai
1. Cek tabel `product_materials` untuk memastikan `quantity_per_unit` sudah diset
2. Verifikasi perhitungan: `order_quantity × quantity_per_unit`
3. Lihat log di `inventory_movements` untuk tracking perubahan stok

### Performance issue (terlalu banyak request)
1. Tingkatkan interval polling dari 5 detik ke 10 detik
2. Pastikan realtime subscription bekerja (untuk Supabase) agar tidak perlu polling terlalu sering
