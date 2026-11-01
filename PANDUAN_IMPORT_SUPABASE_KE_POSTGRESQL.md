# Panduan Import Data dari Supabase ke PostgreSQL Lokal

## 📋 Daftar Isi

1. [Masalah yang Diperbaiki](#masalah-yang-diperbaiki)
2. [Solusi yang Diterapkan](#solusi-yang-diterapkan)
3. [Cara Menggunakan](#cara-menggunakan)
4. [Troubleshooting](#troubleshooting)
5. [Technical Details](#technical-details)

---

## 🐛 Masalah yang Diperbaiki

### Error yang Terjadi
```
Error invoking remote method 'database:create': 
error: invalid input syntax for type uuid: "null"
```

### Penyebab
1. **Data dari Supabase** mengandung nilai UUID yang berupa string `"null"` (bukan `null` yang sebenarnya)
2. **PostgreSQL menolak** string `"null"` sebagai nilai UUID yang valid
3. **Aplikasi crash** saat mencoba insert data dengan UUID null

### Dampak
- ❌ Import data gagal
- ❌ Aplikasi tidak bisa menyimpan data baru
- ❌ Migrasi dari Supabase ke PostgreSQL lokal terhambat

---

## ✅ Solusi yang Diterapkan

### 1. Data Cleaning di Script Import
Script `import-to-local.js` sekarang otomatis:
- ✅ Mengkonversi string `"null"` menjadi `null` yang sebenarnya
- ✅ Memfilter kolom UUID yang bernilai null
- ✅ Skip kolom `id` dan foreign key (`*_id`) yang null
- ✅ Melanjutkan import meskipun ada error di beberapa record

### 2. Data Validation di IPC Handler
Handler `database:create` di Electron sekarang:
- ✅ Membersihkan data sebelum INSERT
- ✅ Memfilter UUID null otomatis
- ✅ Mencegah error saat save data dari aplikasi

### 3. File yang Dimodifikasi
- ✅ `scripts/import-to-local.js` - Script import dengan data cleaning
- ✅ `electron/main.js` - IPC handler untuk Electron
- ✅ `main.js` - IPC handler untuk development
- ✅ `installer-package/electron/main.js` - IPC handler untuk installer

---

## 🚀 Cara Menggunakan

### Metode 1: Menggunakan Batch File (Paling Mudah)

#### Step 1: Export Data dari Supabase
```batch
# Jalankan di root folder project
scripts\export-from-supabase.bat
```

**Proses:**
1. Script akan mengekspor semua tabel dari Supabase
2. Membuat 3 file:
   - `studio_pos_export_[timestamp].json` - Data dalam format JSON
   - `studio_pos_export_[timestamp].sql` - SQL script
   - `studio_pos_export_[timestamp]_summary.txt` - Ringkasan export

#### Step 2: Import ke PostgreSQL Lokal
```batch
# Jalankan di root folder project
scripts\import-from-supabase.bat
```

**Proses:**
1. Script akan mencari file export terbaru
2. Konfirmasi database configuration
3. Import data dengan data cleaning otomatis
4. Membuat report hasil import

### Metode 2: Menggunakan Node.js Langsung

#### Step 1: Export Data
```bash
node scripts/export-supabase-data.js
```

#### Step 2: Import Data
```bash
# Format: node scripts/import-to-local.js [database-type] [file-path]
node scripts/import-to-local.js postgresql scripts/studio_pos_export_2025-01-15.json
```

---

## 📊 Hasil Import

### Console Output
```
🐘 Connecting to PostgreSQL...
✅ Connected to PostgreSQL: localhost:5432/studio_pos
🔓 Disabling foreign key constraints...

📥 Importing 5 records to customers...
   ✅ customers: 5 records imported successfully

📥 Importing 10 records to products...
   ✅ products: 10 records imported successfully

📥 Importing 3 records to orders...
   ⚠️  orders: 2 imported, 1 errors
   
🔒 Re-enabling foreign key constraints...
🔄 Updating sequences...

🎉 Import completed successfully!
📊 Total records imported: 17
📋 Import report saved: import_report_2025-01-15.txt
```

### Import Report
File `import_report_[timestamp].txt` akan dibuat dengan detail:
- Tanggal import
- Source file
- Total records imported
- Detail per tabel
- Next steps

---

## 🔧 Troubleshooting

### Problem 1: File Export Tidak Ditemukan
```
[ERROR] File export tidak ditemukan!
```

**Solusi:**
1. Jalankan `export-from-supabase.bat` terlebih dahulu
2. Atau letakkan file export di folder `scripts/`
3. Pastikan nama file dimulai dengan `studio_pos_export_`

### Problem 2: PostgreSQL Tidak Berjalan
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solusi:**
1. Start PostgreSQL service:
   ```batch
   net start postgresql-x64-14
   ```
2. Atau buka pgAdmin dan start server
3. Cek dengan: `psql -U postgres -l`

### Problem 3: Database Belum Dibuat
```
Error: database "studio_pos" does not exist
```

**Solusi:**
1. Buat database terlebih dahulu:
   ```sql
   CREATE DATABASE studio_pos;
   ```
2. Atau jalankan setup wizard di aplikasi
3. Import schema dari `database/postgresql-schema-only.sql`

### Problem 4: Masih Ada Error UUID
```
error: invalid input syntax for type uuid: "null"
```

**Solusi:**
1. Cek kolom yang bermasalah di error message
2. Edit `scripts/import-to-local.js`:
   ```javascript
   // Tambahkan kolom spesifik ke filter
   if (cleanedValue === null && (
     key === 'id' || 
     key.endsWith('_id') ||
     key === 'nama_kolom_bermasalah'  // tambahkan di sini
   )) {
     continue;
   }
   ```
3. Jalankan ulang import

### Problem 5: Foreign Key Constraint Error
```
Error: insert or update on table violates foreign key constraint
```

**Solusi:**
1. Pastikan urutan import sudah benar di `IMPORT_ORDER`
2. Cek apakah parent record sudah ada
3. Atau disable foreign key sementara (sudah otomatis di script)

---

## 🔍 Technical Details

### Data Cleaning Function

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

### UUID Filter Function

```javascript
function filterNullUUIDs(record) {
  const cleaned = {};
  
  for (const [key, value] of Object.entries(record)) {
    const cleanedValue = cleanDataValue(value);
    
    // Skip null values for UUID columns
    if (cleanedValue === null && (key === 'id' || key.endsWith('_id'))) {
      continue;
    }
    
    cleaned[key] = cleanedValue;
  }
  
  return cleaned;
}
```

### Import Order (Dependency Order)

```javascript
const IMPORT_ORDER = [
  'roles',           // 1. Master data tanpa dependency
  'employees',       // 2. User data
  'categories',      // 3. Product categories
  'groups',          // 4. Product groups
  'units',           // 5. Units of measurement
  'payment_types',   // 6. Payment methods
  'customers',       // 7. Customer data
  'suppliers',       // 8. Supplier data
  'materials',       // 9. Materials/inventory
  'products',        // 10. Products
  'product_materials', // 11. Product-material relations
  'positions',       // 12. Employee positions
  'order_statuses',  // 13. Order status types
  'orders',          // 14. Orders (depends on customers, products)
  'order_items',     // 15. Order items (depends on orders)
  'transactions',    // 16. Financial transactions
  'inventory_movements' // 17. Inventory movements
];
```

---

## 📝 Catatan Penting

### UUID Auto-Generation
- Kolom `id` yang null akan di-skip
- PostgreSQL akan auto-generate UUID baru
- Default value: `gen_random_uuid()` atau `uuid_generate_v4()`

### Foreign Key Handling
- Foreign key yang null akan tetap null (optional relationship)
- Tidak akan error jika parent record tidak ada
- `ON CONFLICT DO NOTHING` mencegah duplicate key error

### Data Integrity
- ✅ Constraint database tetap aktif setelah import
- ✅ Sequences di-update otomatis
- ✅ Foreign key constraints di-enable kembali
- ✅ Data validation tetap berjalan

### Performance
- Import menggunakan batch processing
- Delay 100ms antar tabel untuk menghindari overload
- Transaction per record untuk isolasi error
- Continue on error untuk maksimalkan data imported

---

## 📚 Referensi

### Database
- [PostgreSQL UUID Type](https://www.postgresql.org/docs/current/datatype-uuid.html)
- [PostgreSQL Foreign Keys](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK)
- [Node.js pg Library](https://node-postgres.com/)

### Supabase
- [Supabase Database Export](https://supabase.com/docs/guides/database/export)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/introduction)

### Project Files
- `FIX_UUID_NULL_ERROR.md` - Technical details of the fix
- `scripts/import-to-local.js` - Import script with data cleaning
- `scripts/export-supabase-data.js` - Export script from Supabase

---

## 🎯 Next Steps

Setelah import berhasil:

1. ✅ **Restart aplikasi** untuk load data baru
2. ✅ **Verifikasi data** di setiap halaman:
   - Master Data (Customers, Products, Suppliers)
   - Orders
   - Inventory
   - Transactions
3. ✅ **Test functionality**:
   - Create new order
   - Update inventory
   - Process payment
4. ✅ **Backup database**:
   ```bash
   pg_dump -U postgres studio_pos > backup.sql
   ```

---

## 💡 Tips

### Backup Sebelum Import
```bash
# Backup database sebelum import
pg_dump -U postgres studio_pos > backup_before_import.sql
```

### Restore Jika Gagal
```bash
# Drop dan recreate database
dropdb -U postgres studio_pos
createdb -U postgres studio_pos

# Restore dari backup
psql -U postgres studio_pos < backup_before_import.sql
```

### Cek Data Setelah Import
```sql
-- Cek jumlah records per tabel
SELECT 
  schemaname,
  tablename,
  n_live_tup as row_count
FROM pg_stat_user_tables
ORDER BY n_live_tup DESC;

-- Cek UUID null
SELECT * FROM customers WHERE id IS NULL;
SELECT * FROM orders WHERE customer_id IS NULL;
```

---

## 📞 Support

Jika masih ada masalah:
1. Cek error message di console
2. Baca file `import_report_*.txt`
3. Lihat dokumentasi di `FIX_UUID_NULL_ERROR.md`
4. Periksa log PostgreSQL

---

**Last Updated:** 2025-01-15  
**Version:** 1.0.0  
**Status:** ✅ Tested & Working
