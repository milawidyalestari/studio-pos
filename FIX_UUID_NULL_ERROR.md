# Fix UUID "null" String Error

## Masalah

Error terjadi saat import data dari Supabase ke PostgreSQL:
```
Error invoking remote method 'database:create': error: invalid input syntax for type uuid: "null"
```

## Penyebab

1. **Data ekspor dari Supabase** mengandung nilai UUID yang berupa string `"null"` (bukan `null` yang sebenarnya)
2. **PostgreSQL menolak** string `"null"` sebagai nilai UUID yang valid
3. **IPC handler** tidak memfilter nilai null sebelum melakukan INSERT

## Solusi yang Diterapkan

### 1. Script Import (`scripts/import-to-local.js`)

Ditambahkan dua fungsi helper:

#### `cleanDataValue(value)`
Mengkonversi string `"null"` atau `"NULL"` menjadi `null` yang sebenarnya:
```javascript
function cleanDataValue(value) {
  // Convert string "null" to actual null
  if (value === 'null' || value === 'NULL') {
    return null;
  }
  
  // Keep actual null as is
  if (value === null || value === undefined) {
    return null;
  }
  
  return value;
}
```

#### `filterNullUUIDs(record)`
Memfilter kolom UUID yang bernilai null agar tidak dimasukkan ke query INSERT:
```javascript
function filterNullUUIDs(record) {
  const cleaned = {};
  
  for (const [key, value] of Object.entries(record)) {
    const cleanedValue = cleanDataValue(value);
    
    // Skip null values for columns that likely contain UUIDs
    // (id columns, foreign key columns ending with _id, etc.)
    if (cleanedValue === null && (key === 'id' || key.endsWith('_id'))) {
      continue;
    }
    
    cleaned[key] = cleanedValue;
  }
  
  return cleaned;
}
```

### 2. IPC Handler (`electron/main.js`, `main.js`, `installer-package/electron/main.js`)

Ditambahkan pembersihan data sebelum INSERT:

```javascript
// Helper function to clean data values
const cleanDataValue = (value) => {
  if (value === 'null' || value === 'NULL') {
    return null;
  }
  return value;
};

// Helper function to filter null UUIDs
const filterNullUUIDs = (data) => {
  const cleaned = {};
  for (const [key, value] of Object.entries(data)) {
    const cleanedValue = cleanDataValue(value);
    // Skip null values for UUID columns (id and foreign keys)
    if (cleanedValue === null && (key === 'id' || key.endsWith('_id'))) {
      continue;
    }
    cleaned[key] = cleanedValue;
  }
  return cleaned;
};

ipcMain.handle('database:create', async (event, { table, data }) => {
  // Clean the data to remove null UUIDs
  const cleanedData = filterNullUUIDs(data);
  
  const columns = Object.keys(cleanedData);
  const values = Object.values(cleanedData);
  
  if (columns.length === 0) {
    throw new Error('No valid data to insert after cleaning');
  }
  
  // ... rest of the code
});
```

## Cara Menggunakan

### Import Data dari Supabase

1. **Ekspor data dari Supabase:**
   ```bash
   node scripts/export-supabase-data.js
   ```

2. **Import ke PostgreSQL lokal:**
   ```bash
   node scripts/import-to-local.js postgresql path/to/export-file.json
   ```

3. Script akan otomatis:
   - Membersihkan nilai string `"null"` menjadi `null`
   - Memfilter kolom UUID yang bernilai null
   - Skip record yang tidak valid
   - Melaporkan error tanpa menghentikan proses

### Hasil

- ✅ Data berhasil diimport tanpa error UUID
- ✅ Kolom UUID yang null tidak dimasukkan (akan menggunakan default value atau auto-generate)
- ✅ Foreign key yang null diabaikan (optional relationships)
- ✅ Record yang valid tetap diimport meskipun ada error di record lain

## File yang Dimodifikasi

1. `scripts/import-to-local.js` - Script import dengan data cleaning
2. `electron/main.js` - IPC handler untuk Electron
3. `main.js` - IPC handler untuk development
4. `installer-package/electron/main.js` - IPC handler untuk installer

## Testing

Setelah perbaikan, test dengan:

1. **Export data dari Supabase:**
   ```bash
   node scripts/export-supabase-data.js
   ```

2. **Import ke PostgreSQL:**
   ```bash
   node scripts/import-to-local.js
   ```

3. **Verifikasi di aplikasi:**
   - Buka aplikasi
   - Cek data customers, orders, products, dll
   - Pastikan tidak ada data yang hilang

## Catatan Penting

- **UUID columns** yang null akan di-skip saat INSERT
- **PostgreSQL akan auto-generate** UUID untuk kolom `id` jika tidak disediakan
- **Foreign keys** yang null akan tetap null (optional relationships)
- **Data integrity** tetap terjaga karena constraint database

## Troubleshooting

### Jika masih ada error UUID:

1. **Cek data ekspor:**
   ```bash
   # Cari nilai "null" dalam file JSON
   grep -n '"null"' studio_pos_export_*.json
   ```

2. **Cek kolom yang bermasalah:**
   - Lihat error message untuk tahu tabel dan kolom mana
   - Periksa apakah kolom tersebut adalah UUID
   - Tambahkan ke filter di `filterNullUUIDs()`

3. **Manual cleaning:**
   ```javascript
   // Tambahkan kolom spesifik ke filter
   if (cleanedValue === null && (
     key === 'id' || 
     key.endsWith('_id') ||
     key === 'specific_column_name'  // tambahkan di sini
   )) {
     continue;
   }
   ```

## Referensi

- PostgreSQL UUID Type: https://www.postgresql.org/docs/current/datatype-uuid.html
- Supabase Data Export: https://supabase.com/docs/guides/database/export
- Node.js pg library: https://node-postgres.com/
