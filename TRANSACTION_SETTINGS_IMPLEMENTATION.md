# Implementasi Tab Transaksi di Settings

## Ringkasan
Telah ditambahkan tab baru **Transaksi** pada halaman Settings dengan berbagai pengaturan untuk mengontrol perilaku sistem dalam proses transaksi dan pembelian.

## File yang Dibuat/Dimodifikasi

### 1. File Baru
- ✅ `src/components/settings/TransactionSettings.tsx` - Komponen utama untuk pengaturan transaksi
- ✅ `supabase/migrations/20250102000001_add_transaction_settings_permission.sql` - Migration untuk menambahkan permission
- ✅ `scripts/add-transaction-settings-permission.sql` - Script SQL untuk menambahkan permission
- ✅ `scripts/add-transaction-settings-permission.bat` - Batch script untuk menjalankan SQL
- ✅ `scripts/update-all-role-permissions.sql` - Script SQL lengkap untuk update semua role permissions
- ✅ `scripts/update-all-role-permissions.bat` - Batch script untuk update semua permissions
- ✅ `TRANSACTION_SETTINGS_GUIDE.md` - Dokumentasi lengkap pengaturan transaksi
- ✅ `ROLE_PERMISSIONS_GUIDE.md` - Dokumentasi lengkap role permissions untuk semua role

### 2. File yang Dimodifikasi
- ✅ `src/components/settings/SettingsTabs.tsx` - Menambahkan tab Transaksi dan integrasi komponen
- ✅ `supabase/migrations/20250101000000_create_role_permissions_table.sql` - Menambahkan transaction_settings ke Administrator dan Manager role

## Fitur yang Diimplementasikan

### Checkbox Settings (14 opsi)
1. ✅ Aktifkan User Login
2. ✅ Update Harga Master saat Transaksi Pembelian
3. ✅ Izinkan user bisa edit harga jual
4. ✅ Izinkan user bisa edit diskon penjualan
5. ✅ Hubungkan Semua Transaksi dengan Transaksi Kas
6. ✅ Izinkan stok minus saat penjualan
7. ✅ Tampilkan Semua Data ketika membuka Master Data
8. ✅ Aktifkan Otentikasi Admin untuk Edit/Hapus Transaksi
9. ✅ Aktifkan Foto/Gambar Barang

### Input Fields
10. ✅ Lokasi Upload Files dengan tombol browse folder
11. ✅ Pembulatan Nominal (numeric input)
12. ✅ Pembulatan Dimensi Minimal (numeric input)

### Select Dropdown
13. ✅ Urutan Status Monitor (3 pilihan: No Order terlamai, No Order terbaru, Deadline terdekat)

### Additional Checkbox
14. ✅ Cek Masa Aktif Member

## Struktur Komponen

### TransactionSettings.tsx
```typescript
- State Management: 14 state variables untuk setiap pengaturan
- LocalStorage Integration: Load dan save ke localStorage dengan prefix 'transaction_'
- Folder Browser: Integrasi dengan Electron API untuk memilih folder
- Toast Notifications: Feedback untuk user saat save/error
- Responsive Layout: Grid dan flex layout untuk tampilan yang rapi
```

### SettingsTabs.tsx
```typescript
- Dynamic Tab Grid: Otomatis menyesuaikan grid columns (2-5 kolom)
- Permission Check: Menggunakan hasAccess untuk 'transaction_settings'
- Tab Integration: Menambahkan tab "Transaksi" dengan proper routing
```

## Permission System

### Permission Required
- **Menu**: Settings
- **Action**: transaction_settings
- **Roles dengan akses default**: Administrator, Manager

### Role Access Matrix
| Role | Access | Keterangan |
|------|--------|------------|
| Administrator | ✅ Full Access | Dapat melihat dan mengubah semua pengaturan transaksi |
| Manager | ✅ Full Access | Dapat melihat dan mengubah semua pengaturan transaksi |
| Cashier | ❌ No Access | Tidak dapat mengakses tab Transaksi di Settings |

### Setup Permission

#### Opsi 1: Update Semua Role Permissions (Recommended)
```bash
# PostgreSQL/Supabase - Update semua permissions untuk semua role
supabase db execute --file scripts\update-all-role-permissions.sql

# Atau menggunakan batch script
scripts\update-all-role-permissions.bat
```

#### Opsi 2: Update Transaction Settings Permission Saja
```bash
# PostgreSQL/Supabase - Hanya update transaction_settings
supabase db execute --file supabase/migrations/20250102000001_add_transaction_settings_permission.sql

# Atau menggunakan batch script
scripts\add-transaction-settings-permission.bat
```

#### Opsi 3: Manual (SQLite)
```sql
-- Jalankan manual SQL dari scripts/add-transaction-settings-permission.sql
INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Settings', 'transaction_settings', 1, datetime('now')),
  ('Manager', 'Settings', 'transaction_settings', 1, datetime('now'));
```

### Verify Permission
```sql
-- Cek permission untuk transaction_settings
SELECT * FROM role_permissions 
WHERE menu = 'Settings' 
  AND action = 'transaction_settings'
ORDER BY role;

-- Expected result:
-- Administrator | Settings | transaction_settings | true
-- Manager       | Settings | transaction_settings | true
```

## LocalStorage Keys
Semua pengaturan disimpan dengan prefix `transaction_`:
- `transaction_enableUserLogin`
- `transaction_updateMasterPrice`
- `transaction_allowEditPrice`
- `transaction_allowEditDiscount`
- `transaction_linkAllTransactionsWithCash`
- `transaction_allowMinusStock`
- `transaction_showAllDataOnMasterDataChange`
- `transaction_enableAdminAuth`
- `transaction_enablePhotoImage`
- `transaction_uploadPath`
- `transaction_nominalRounding`
- `transaction_minimalDimensionRounding`
- `transaction_monitorStatusOrder`
- `transaction_checkMemberExpiry`

## Default Values
```typescript
enableUserLogin: true
updateMasterPrice: true
allowEditPrice: true
allowEditDiscount: false
linkAllTransactionsWithCash: true
allowMinusStock: false
showAllDataOnMasterDataChange: true
enableAdminAuth: true
enablePhotoImage: false
uploadPath: 'C:\\Upload Files (x86)\\Software Percetakan\\_Joto\\'
nominalRounding: '0'
minimalDimensionRounding: '0'
monitorStatusOrder: 'No Order terlamai'
checkMemberExpiry: false
```

## UI/UX Features

### Layout
- Card-based design dengan icon Receipt
- Organized sections dengan border separators
- Responsive grid untuk input fields (2 columns)
- Proper spacing dan padding

### Interactivity
- Checkbox dengan label yang clickable
- Browse button dengan icon FolderOpen
- Select dropdown dengan 3 pilihan
- Save button dengan feedback toast
- Input validation untuk numeric fields

### Accessibility
- Proper label associations
- Keyboard navigation support
- Clear visual feedback
- Descriptive placeholders

## Testing Checklist

### Functionality
- [ ] Tab Transaksi muncul di Settings (dengan permission yang sesuai)
- [ ] Semua checkbox dapat di-toggle
- [ ] Input fields dapat diisi dan disimpan
- [ ] Select dropdown dapat dipilih
- [ ] Browse folder button berfungsi (di Electron)
- [ ] Save button menyimpan semua pengaturan
- [ ] Toast notification muncul saat save
- [ ] Settings persist setelah refresh

### Permission
- [ ] Administrator dapat mengakses tab Transaksi
- [ ] Manager dapat mengakses tab Transaksi
- [ ] Cashier tidak dapat mengakses (jika tidak diberi permission)
- [ ] Tab tidak muncul jika user tidak punya permission

### Data Persistence
- [ ] Settings tersimpan di localStorage
- [ ] Settings ter-load saat komponen mount
- [ ] Settings persist setelah logout/login
- [ ] Settings persist setelah browser restart

## Langkah Deployment

### 1. Database Migration
```bash
# Jalankan migration untuk menambahkan permission
supabase db execute --file supabase/migrations/20250102000001_add_transaction_settings_permission.sql
```

### 2. Restart Application
```bash
# Development
npm run dev

# Production
npm run build
npm run preview
```

### 3. Verify
1. Login sebagai Administrator
2. Buka Settings
3. Pastikan tab "Transaksi" muncul
4. Test semua fitur
5. Verify data tersimpan

## Catatan Penting

### Electron Integration
- Folder browser hanya berfungsi di aplikasi Electron
- Perlu implementasi IPC handler di `electron/main.js`:
```javascript
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });
  return result.filePaths[0];
});
```

### Web Version
- Folder browser tidak tersedia di web version
- User harus input path secara manual
- Toast notification akan memberitahu user

### Future Enhancements
- [ ] Validasi path folder yang diinput
- [ ] Preview settings sebelum save
- [ ] Export/Import settings
- [ ] Reset to default button
- [ ] Settings history/audit log
- [ ] Bulk settings management

## Troubleshooting

### Issue: Tab tidak muncul
**Solution**: 
1. Cek permission di database
2. Jalankan migration script
3. Logout dan login kembali
4. Clear browser cache

### Issue: Settings tidak tersimpan
**Solution**:
1. Cek console untuk error
2. Verify localStorage tidak penuh
3. Cek browser privacy settings
4. Try incognito mode untuk test

### Issue: Folder browser tidak berfungsi
**Solution**:
1. Pastikan running di Electron app
2. Cek IPC handler sudah diimplementasi
3. Untuk web version, input path manual
4. Cek electron preload script

## Referensi
- Dokumentasi lengkap: `TRANSACTION_SETTINGS_GUIDE.md`
- Migration file: `supabase/migrations/20250102000001_add_transaction_settings_permission.sql`
- SQL script: `scripts/add-transaction-settings-permission.sql`
- Batch script: `scripts/add-transaction-settings-permission.bat`
