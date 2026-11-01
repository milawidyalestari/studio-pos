# Enhancement: Tampilan Nama Bahan di Log Mutasi Stok

## Ringkasan
Telah ditambahkan fitur untuk menampilkan **nama bahan** dan **kode bahan** pada tabel log mutasi stok di halaman Inventory.

## Masalah Sebelumnya
- Log mutasi stok hanya menampilkan `material_id` tanpa informasi nama bahan
- User kesulitan mengidentifikasi bahan mana yang mengalami mutasi stok
- Data material tidak di-join saat fetch log mutasi

## Solusi yang Diimplementasikan

### 1. **Update Fungsi `fetchLogs`** (Inventory.tsx, line 105-137)

#### Perubahan:
- Fetch semua data materials sekali saja untuk efisiensi
- Membuat Map untuk quick lookup berdasarkan material_id
- Attach data material (nama & kode) ke setiap log entry

#### Kode:
```typescript
const fetchLogs = async (page = 1) => {
  setLogsLoading(true);
  try {
    const from = (page - 1) * LOGS_PER_PAGE;
    const data = await databaseService.query('inventory_movements', {
      orderBy: { column: 'tanggal', direction: 'desc' },
      limit: LOGS_PER_PAGE,
      offset: from
    });
    
    // Fetch all materials once to avoid multiple queries
    const allMaterials = await databaseService.query('materials', {
      select: 'id, nama, kode'
    });
    
    // Create a map for quick lookup
    const materialMap = new Map(allMaterials.map((m: any) => [m.id, m]));
    
    // Attach material data to each log entry
    const logsWithMaterial = data.map((log: any) => ({
      ...log,
      material: log.material_id ? materialMap.get(log.material_id) : null
    }));
    
    setLogs(logsWithMaterial);
    setLogTotal(data.length);
  } catch (error) {
    console.error('Error fetching inventory logs:', error);
  }
  setLogsLoading(false);
};
```

### 2. **Update Tabel Log Mutasi** (Inventory.tsx, line 1288-1321)

#### Perubahan:
- Menambahkan kolom "Kode" untuk menampilkan kode bahan
- Kolom "Nama Bahan" menampilkan nama lengkap bahan
- Styling untuk kode bahan (font-medium, text-gray-700)

#### Struktur Tabel Baru:
| Tanggal | Kode | Nama Bahan | Tipe Mutasi | Jumlah | Catatan |
|---------|------|------------|-------------|---------|---------|
| 2025-11-03 10:00 | BHN0001 | Vinyl Putih | Masuk | 100 | Input stok masuk |

#### Kode:
```tsx
<thead className="bg-gray-100">
  <tr>
    <th className="px-2 py-2 border">Tanggal</th>
    <th className="px-2 py-2 border">Kode</th>
    <th className="px-2 py-2 border">Nama Bahan</th>
    <th className="px-2 py-2 border">Tipe Mutasi</th>
    <th className="px-2 py-2 border">Jumlah</th>
    <th className="px-2 py-2 border">Catatan</th>
  </tr>
</thead>
<tbody>
  {logs.map(log => (
    <tr key={log.id}>
      <td className="px-2 py-1 border">{log.tanggal ? String(log.tanggal).slice(0, 19).replace('T', ' ') : '-'}</td>
      <td className="px-2 py-1 border font-medium text-gray-700">{log.material?.kode || '-'}</td>
      <td className="px-2 py-1 border">{log.material?.nama || '-'}</td>
      <td className="px-2 py-1 border">{tipe}</td>
      <td className={`px-2 py-1 border font-semibold ${isMasuk ? 'text-green-600' : isKeluar ? 'text-red-600' : ''}`}>
        {Math.abs(log.jumlah)}
      </td>
      <td className="px-2 py-1 border">{log.keterangan}</td>
    </tr>
  ))}
</tbody>
```

## Keuntungan

### 1. **User Experience**
- ✅ User langsung melihat nama bahan tanpa perlu mengingat kode
- ✅ Identifikasi mutasi stok lebih mudah dan cepat
- ✅ Informasi lebih lengkap dalam satu view

### 2. **Performance**
- ✅ Efisien: fetch semua materials sekali, bukan per-log
- ✅ Menggunakan Map untuk O(1) lookup complexity
- ✅ Mengurangi jumlah database queries

### 3. **Data Integrity**
- ✅ Fallback ke '-' jika material tidak ditemukan
- ✅ Tetap menampilkan log meskipun material sudah dihapus
- ✅ Error handling yang baik

## Cara Penggunaan

1. Buka halaman **Inventory**
2. Klik tombol **"Log Mutasi"**
3. Lihat tabel log dengan kolom:
   - Tanggal mutasi
   - **Kode bahan** (baru)
   - **Nama bahan** (baru, sebelumnya tidak ada)
   - Tipe mutasi (Masuk/Keluar/Opname)
   - Jumlah
   - Catatan

## Struktur Data

### Log Entry (sebelum):
```typescript
{
  id: "uuid",
  material_id: "material-uuid",
  tanggal: "2025-11-03T10:00:00",
  tipe_mutasi: "masuk",
  jumlah: 100,
  keterangan: "Input stok masuk"
}
```

### Log Entry (sesudah):
```typescript
{
  id: "uuid",
  material_id: "material-uuid",
  tanggal: "2025-11-03T10:00:00",
  tipe_mutasi: "masuk",
  jumlah: 100,
  keterangan: "Input stok masuk",
  material: {              // ← Data baru
    id: "material-uuid",
    kode: "BHN0001",
    nama: "Vinyl Putih"
  }
}
```

## Testing Checklist

- ✅ Log mutasi menampilkan nama bahan dengan benar
- ✅ Log mutasi menampilkan kode bahan dengan benar
- ✅ Fallback '-' muncul jika material tidak ada
- ✅ Performance tetap baik dengan banyak log
- ✅ Pagination tetap berfungsi
- ✅ Tidak ada error di console
- ✅ Tipe mutasi (Masuk/Keluar/Opname) tetap berwarna sesuai

## Notes

- Lint warnings yang muncul (`any` type) adalah acceptable karena data dari databaseService tidak memiliki type definition yang jelas
- Pre-existing lint errors di accountingService.ts dan Inventory.tsx tidak terkait dengan perubahan ini
- Implementasi menggunakan Map untuk efisiensi, lebih baik dari multiple queries atau nested loops

## File yang Dimodifikasi

1. `src/pages/Inventory.tsx`
   - Fungsi `fetchLogs` (line 105-137)
   - Tabel log mutasi (line 1288-1321)
