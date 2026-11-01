# Panduan Role Permissions

## Deskripsi
Dokumen ini menjelaskan struktur role permissions dalam sistem Studio POS dan hak akses untuk setiap role.

## Struktur Role

### 1. Administrator (Full Access)
Role dengan akses penuh ke semua fitur sistem.

#### Settings Permissions
- ✅ `view_settings` - Melihat halaman settings
- ✅ `program_settings` - Mengakses pengaturan program
- ✅ `database_settings` - Mengakses pengaturan database
- ✅ `hardware_settings` - Mengakses pengaturan hardware
- ✅ `user_management` - Mengelola user
- ✅ `role_management` - Mengelola role
- ✅ `system_tools` - Mengakses tools sistem (Struk)
- ✅ `transaction_settings` - Mengakses pengaturan transaksi ⭐ **BARU**

#### Dashboard Permissions
- ✅ `view_stats` - Melihat statistik
- ✅ `view_orders` - Melihat orderan
- ✅ `view_income` - Melihat pendapatan
- ✅ `view_calendar` - Melihat kalender
- ✅ `view_inbox` - Melihat inbox
- ✅ `view_quick_access` - Melihat quick access

#### Orderan Permissions
- ✅ `view_orders` - Melihat orderan
- ✅ `create_order` - Membuat orderan baru
- ✅ `edit_order` - Mengedit orderan
- ✅ `delete_order` - Menghapus orderan
- ✅ `print_spk` - Print SPK
- ✅ `print_nota` - Print nota
- ✅ `change_status` - Mengubah status order

#### Transaction Permissions
- ✅ `view_transactions` - Melihat transaksi
- ✅ `print_receipt` - Print struk
- ✅ `export_data` - Export data transaksi
- ✅ `filter_data` - Filter data transaksi

#### Finance Permissions
- ✅ `view_finance` - Melihat halaman finance
- ✅ `view_profit_loss` - Melihat laba rugi
- ✅ `view_cash_flow` - Melihat cash flow
- ✅ `manage_expenses` - Mengelola pengeluaran
- ✅ `financial_reports` - Melihat laporan keuangan

#### Inventory Permissions
- ✅ `view_inventory` - Melihat inventory
- ✅ `add_stock` - Menambah stok
- ✅ `adjust_stock` - Menyesuaikan stok
- ✅ `view_materials` - Melihat material
- ✅ `manage_stock_minimum` - Mengelola stok minimum

#### Master Data Permissions
- ✅ `view_products` - Melihat produk
- ✅ `manage_products` - Mengelola produk
- ✅ `view_customers` - Melihat customer
- ✅ `manage_customers` - Mengelola customer
- ✅ `view_suppliers` - Melihat supplier
- ✅ `manage_suppliers` - Mengelola supplier
- ✅ `view_employees` - Melihat karyawan
- ✅ `manage_employees` - Mengelola karyawan

#### Report Permissions
- ✅ `view_reports` - Melihat laporan
- ✅ `daily_reports` - Laporan harian
- ✅ `monthly_reports` - Laporan bulanan
- ✅ `export_reports` - Export laporan
- ✅ `financial_analysis` - Analisis keuangan

---

### 2. Manager (High Level Access)
Role dengan akses tinggi tapi terbatas pada beberapa fitur sensitif.

#### Settings Permissions
- ✅ `view_settings` - Melihat halaman settings
- ✅ `program_settings` - Mengakses pengaturan program
- ✅ `transaction_settings` - Mengakses pengaturan transaksi ⭐ **BARU**
- ❌ `database_settings` - Tidak ada akses
- ❌ `hardware_settings` - Tidak ada akses
- ❌ `user_management` - Tidak ada akses
- ❌ `role_management` - Tidak ada akses
- ❌ `system_tools` - Tidak ada akses

#### Dashboard Permissions
- ✅ `view_stats` - Melihat statistik
- ✅ `view_orders` - Melihat orderan
- ✅ `view_income` - Melihat pendapatan
- ✅ `view_calendar` - Melihat kalender
- ✅ `view_inbox` - Melihat inbox
- ✅ `view_quick_access` - Melihat quick access

#### Orderan Permissions
- ✅ `view_orders` - Melihat orderan
- ✅ `create_order` - Membuat orderan baru
- ✅ `edit_order` - Mengedit orderan
- ❌ `delete_order` - Tidak ada akses
- ✅ `print_spk` - Print SPK
- ✅ `print_nota` - Print nota
- ✅ `change_status` - Mengubah status order

#### Transaction Permissions
- ✅ `view_transactions` - Melihat transaksi
- ❌ `print_receipt` - Tidak ada akses
- ✅ `export_data` - Export data transaksi
- ✅ `filter_data` - Filter data transaksi

#### Finance Permissions
- ✅ `view_finance` - Melihat halaman finance
- ✅ `view_profit_loss` - Melihat laba rugi
- ✅ `view_cash_flow` - Melihat cash flow
- ✅ `manage_expenses` - Mengelola pengeluaran
- ✅ `financial_reports` - Melihat laporan keuangan

#### Inventory Permissions
- ✅ `view_inventory` - Melihat inventory
- ✅ `add_stock` - Menambah stok
- ✅ `adjust_stock` - Menyesuaikan stok
- ✅ `view_materials` - Melihat material
- ✅ `manage_stock_minimum` - Mengelola stok minimum

#### Master Data Permissions
- ✅ `view_products` - Melihat produk
- ✅ `manage_products` - Mengelola produk
- ✅ `view_customers` - Melihat customer
- ✅ `manage_customers` - Mengelola customer
- ✅ `view_suppliers` - Melihat supplier
- ✅ `manage_suppliers` - Mengelola supplier
- ✅ `view_employees` - Melihat karyawan
- ❌ `manage_employees` - Tidak ada akses

#### Report Permissions
- ✅ `view_reports` - Melihat laporan
- ✅ `daily_reports` - Laporan harian
- ✅ `monthly_reports` - Laporan bulanan
- ✅ `export_reports` - Export laporan
- ✅ `financial_analysis` - Analisis keuangan

---

### 3. Cashier (Basic Access)
Role dengan akses dasar untuk operasional kasir.

#### Settings Permissions
- ✅ `view_settings` - Melihat halaman settings (view only)
- ❌ `program_settings` - Tidak ada akses
- ❌ `database_settings` - Tidak ada akses
- ❌ `hardware_settings` - Tidak ada akses
- ❌ `user_management` - Tidak ada akses
- ❌ `role_management` - Tidak ada akses
- ❌ `system_tools` - Tidak ada akses
- ❌ `transaction_settings` - Tidak ada akses

#### Dashboard Permissions
- ❌ `view_stats` - Tidak ada akses
- ✅ `view_orders` - Melihat orderan
- ❌ `view_income` - Tidak ada akses
- ✅ `view_calendar` - Melihat kalender
- ❌ `view_inbox` - Tidak ada akses
- ✅ `view_quick_access` - Melihat quick access

#### Orderan Permissions
- ✅ `view_orders` - Melihat orderan
- ✅ `create_order` - Membuat orderan baru
- ❌ `edit_order` - Tidak ada akses
- ❌ `delete_order` - Tidak ada akses
- ❌ `print_spk` - Tidak ada akses
- ✅ `print_nota` - Print nota
- ❌ `change_status` - Tidak ada akses

#### Transaction Permissions
- ✅ `view_transactions` - Melihat transaksi
- ✅ `print_receipt` - Print struk
- ❌ `export_data` - Tidak ada akses
- ❌ `filter_data` - Tidak ada akses

#### Finance Permissions
- ❌ Tidak ada akses ke semua fitur Finance

#### Inventory Permissions
- ❌ Tidak ada akses ke semua fitur Inventory

#### Master Data Permissions
- ✅ `view_products` - Melihat produk
- ✅ `view_customers` - Melihat customer
- ✅ `manage_customers` - Mengelola customer
- ❌ `manage_products` - Tidak ada akses
- ❌ `view_suppliers` - Tidak ada akses
- ❌ `manage_suppliers` - Tidak ada akses
- ❌ `view_employees` - Tidak ada akses
- ❌ `manage_employees` - Tidak ada akses

#### Report Permissions
- ❌ Tidak ada akses ke semua fitur Report

---

## Perbandingan Role

| Fitur | Administrator | Manager | Cashier |
|-------|--------------|---------|---------|
| **Settings** |
| View Settings | ✅ | ✅ | ✅ |
| Program Settings | ✅ | ✅ | ❌ |
| Database Settings | ✅ | ❌ | ❌ |
| Hardware Settings | ✅ | ❌ | ❌ |
| User Management | ✅ | ❌ | ❌ |
| Role Management | ✅ | ❌ | ❌ |
| System Tools | ✅ | ❌ | ❌ |
| **Transaction Settings** ⭐ | ✅ | ✅ | ❌ |
| **Dashboard** |
| View Stats | ✅ | ✅ | ❌ |
| View Orders | ✅ | ✅ | ✅ |
| View Income | ✅ | ✅ | ❌ |
| View Calendar | ✅ | ✅ | ✅ |
| View Inbox | ✅ | ✅ | ❌ |
| Quick Access | ✅ | ✅ | ✅ |
| **Orderan** |
| View Orders | ✅ | ✅ | ✅ |
| Create Order | ✅ | ✅ | ✅ |
| Edit Order | ✅ | ✅ | ❌ |
| Delete Order | ✅ | ❌ | ❌ |
| Print SPK | ✅ | ✅ | ❌ |
| Print Nota | ✅ | ✅ | ✅ |
| Change Status | ✅ | ✅ | ❌ |
| **Transaction** |
| View Transactions | ✅ | ✅ | ✅ |
| Print Receipt | ✅ | ❌ | ✅ |
| Export Data | ✅ | ✅ | ❌ |
| Filter Data | ✅ | ✅ | ❌ |
| **Finance** |
| All Features | ✅ | ✅ | ❌ |
| **Inventory** |
| All Features | ✅ | ✅ | ❌ |
| **Master Data** |
| View Products | ✅ | ✅ | ✅ |
| Manage Products | ✅ | ✅ | ❌ |
| View Customers | ✅ | ✅ | ✅ |
| Manage Customers | ✅ | ✅ | ✅ |
| View Suppliers | ✅ | ✅ | ❌ |
| Manage Suppliers | ✅ | ✅ | ❌ |
| View Employees | ✅ | ✅ | ❌ |
| Manage Employees | ✅ | ❌ | ❌ |
| **Report** |
| All Features | ✅ | ✅ | ❌ |

---

## Update Permissions

### Menggunakan Script SQL
```bash
# PostgreSQL/Supabase
supabase db execute --file scripts\update-all-role-permissions.sql
```

### Menggunakan Batch Script
```bash
scripts\update-all-role-permissions.bat
```

### Manual Update (SQLite)
```sql
-- Lihat file: scripts/update-all-role-permissions.sql
-- Copy paste SQL sesuai kebutuhan
```

---

## Menambahkan Permission Baru

### 1. Tambahkan ke Migration File
Edit: `supabase/migrations/20250101000000_create_role_permissions_table.sql`

```sql
-- Tambahkan di VALUES untuk setiap role
('Settings', 'nama_permission_baru')
```

### 2. Buat Migration Baru
```sql
-- File: supabase/migrations/YYYYMMDDHHMMSS_add_new_permission.sql
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Menu', 'action_name', true, NOW()),
  ('Manager', 'Menu', 'action_name', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET allowed = EXCLUDED.allowed;
```

### 3. Update Kode Frontend
```typescript
// Di komponen yang memerlukan permission check
const hasAccess = useHasAccess();

if (hasAccess('Menu', 'action_name')) {
  // Tampilkan fitur
}
```

---

## Troubleshooting

### Permission tidak berlaku
1. Logout dan login kembali
2. Clear browser cache
3. Cek database apakah permission sudah ada
4. Verify role user sudah benar

### Tab tidak muncul
1. Cek permission di database
2. Jalankan update script
3. Verify hasAccess() di kode

### Query untuk Cek Permission
```sql
-- Cek semua permission untuk role tertentu
SELECT * FROM role_permissions 
WHERE role = 'Administrator' 
ORDER BY menu, action;

-- Cek permission spesifik
SELECT * FROM role_permissions 
WHERE role = 'Manager' 
  AND menu = 'Settings' 
  AND action = 'transaction_settings';
```

---

## Best Practices

1. **Principle of Least Privilege**: Berikan hanya permission yang diperlukan
2. **Regular Audit**: Review permission secara berkala
3. **Documentation**: Dokumentasikan setiap perubahan permission
4. **Testing**: Test setiap role setelah update permission
5. **Backup**: Backup database sebelum update permission

---

## Changelog

### 2025-01-02
- ⭐ **BARU**: Menambahkan `transaction_settings` permission
- ✅ Administrator: Full access ke transaction settings
- ✅ Manager: Access ke transaction settings
- ❌ Cashier: Tidak ada access ke transaction settings
- 📝 Update dokumentasi lengkap untuk semua role

### 2025-01-01
- ✅ Initial role permissions structure
- ✅ Administrator, Manager, Cashier roles
- ✅ Basic permissions untuk semua menu
