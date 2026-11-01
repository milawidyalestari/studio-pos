# Panduan Hak Akses Berdasarkan Role

## Ringkasan Perubahan

Sistem hak akses telah diperbaiki untuk memastikan permissions benar-benar diterapkan saat login dengan username dan role yang berbeda.

### Perubahan Utama:

1. **RoleAccessContext** - Diperbaiki untuk menggunakan `databaseService` yang konsisten
2. **Login Flow** - Permissions di-refresh setiap kali user login
3. **Logout Flow** - Permissions di-clear sepenuhnya saat logout
4. **Security First** - Jika permissions tidak ditemukan di database, akses ditolak (kecuali Administrator)

## Cara Kerja Sistem

### 1. Login
Saat user login:
```typescript
// Login.tsx
const result = await authService.login({ username, password });
authService.saveUser(result.user);
await refresh(result.user.role); // ← Memuat permissions dari database
navigate('/');
```

### 2. Permissions Loading
```typescript
// RoleAccessContext.tsx
const refresh = async (role: string) => {
  // Administrator: Full access tanpa cek database
  if (role === 'Administrator') {
    setPermissions([]);
    return;
  }
  
  // Role lain: Load dari database
  const data = await databaseService.query('role_permissions', {
    select: 'menu, action, allowed',
    where: { role: role, allowed: true }
  });
  
  setPermissions(data || []);
};
```

### 3. Access Check
```typescript
// Di komponen
const hasAccess = useHasAccess();

// Cek akses
if (!hasAccess('Settings', 'view_settings')) {
  return <div>Akses Ditolak</div>;
}
```

### 4. Logout
Saat user logout:
```typescript
// Sidebar.tsx / MinimizedNavigation.tsx
const handleLogout = async () => {
  await refresh(''); // ← Clear permissions
  localStorage.removeItem('azuro_user');
  sessionStorage.removeItem('current_user');
  navigate('/login');
};
```

## Role yang Tersedia

### 1. Administrator
- **Username**: `admin`
- **Password**: `admin123`
- **Akses**: Full access ke semua menu dan fitur
- **Catatan**: Tidak perlu konfigurasi permissions di database

### 2. Manager
- **Username**: `manager`
- **Password**: `manager123`
- **Akses**: Berdasarkan konfigurasi di tabel `role_permissions`
- **Default**: Perlu dikonfigurasi di Settings > User Settings > Role Access

### 3. Cashier
- **Username**: `cashier`
- **Password**: `cashier123`
- **Akses**: Berdasarkan konfigurasi di tabel `role_permissions`
- **Default**: Perlu dikonfigurasi di Settings > User Settings > Role Access

## Konfigurasi Permissions

### Melalui UI (Recommended)
1. Login sebagai **Administrator**
2. Buka **Settings** > **User Settings**
3. Pilih tab **Role Access**
4. Pilih role yang ingin dikonfigurasi
5. Centang permissions yang diinginkan
6. Klik **Simpan**

### Menu dan Actions yang Tersedia

| Menu | Actions |
|------|---------|
| Dashboard | view_stats, view_calendar, view_quick_access |
| Orderan | view_orders, create_order, edit_order, delete_order, print_order |
| Transaction | view_transactions, create_transaction, edit_transaction, delete_transaction |
| Inventory | view_inventory, adjust_inventory, view_logs |
| Master Data | view_products, create_product, edit_product, delete_product, view_suppliers, manage_suppliers, view_employees, manage_employees |
| Finance | view_finance, create_transaction, edit_transaction, delete_transaction |
| Accounting | view_accounting, manage_accounts, create_journal, view_reports |
| Report | view_reports, export_reports |
| Settings | view_settings, manage_database, manage_users, manage_print, manage_nota |

## Testing Role Access

### Test Case 1: Login sebagai Manager
```bash
1. Logout jika sudah login
2. Login dengan:
   - Username: manager
   - Password: manager123
3. Verifikasi:
   - Hanya menu dengan permissions yang dikonfigurasi yang muncul
   - Menu tanpa permissions tidak muncul di sidebar
   - Akses langsung via URL ke menu tanpa permissions ditolak
```

### Test Case 2: Login sebagai Cashier
```bash
1. Logout jika sudah login
2. Login dengan:
   - Username: cashier
   - Password: cashier123
3. Verifikasi:
   - Hanya menu dengan permissions yang dikonfigurasi yang muncul
   - Tidak bisa akses Settings atau menu admin lainnya
```

### Test Case 3: Switch User
```bash
1. Login sebagai manager
2. Verifikasi menu yang muncul
3. Logout
4. Login sebagai cashier
5. Verifikasi menu berubah sesuai role cashier
6. Logout
7. Login sebagai admin
8. Verifikasi full access
```

## Troubleshooting

### Permissions tidak berubah setelah update di Settings
**Solusi**: Logout dan login kembali. Permissions di-refresh saat login.

### User non-admin tidak bisa akses apapun
**Solusi**: 
1. Login sebagai Administrator
2. Buka Settings > User Settings > Role Access
3. Konfigurasi permissions untuk role tersebut
4. Klik "Terapkan Preset Default" untuk menggunakan preset
5. Klik Simpan

### Error "No permissions found"
**Solusi**: 
1. Pastikan tabel `role_permissions` ada di database
2. Pastikan ada data permissions untuk role tersebut
3. Cek console browser untuk error details

## Database Schema

### Tabel: role_permissions
```sql
CREATE TABLE role_permissions (
  id SERIAL PRIMARY KEY,
  role VARCHAR(50) NOT NULL,
  menu VARCHAR(100) NOT NULL,
  action VARCHAR(100) NOT NULL,
  allowed BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(role, menu, action)
);
```

### Contoh Data
```sql
-- Manager permissions
INSERT INTO role_permissions (role, menu, action, allowed) VALUES
('Manager', 'Dashboard', 'view_stats', true),
('Manager', 'Orderan', 'view_orders', true),
('Manager', 'Orderan', 'create_order', true),
('Manager', 'Transaction', 'view_transactions', true),
('Manager', 'Report', 'view_reports', true);

-- Cashier permissions
INSERT INTO role_permissions (role, menu, action, allowed) VALUES
('Cashier', 'Dashboard', 'view_stats', true),
('Cashier', 'Orderan', 'view_orders', true),
('Cashier', 'Transaction', 'view_transactions', true),
('Cashier', 'Transaction', 'create_transaction', true);
```

## Security Notes

1. **Administrator bypass**: Administrator selalu punya full access, tidak perlu cek database
2. **Deny by default**: Jika permissions tidak ditemukan, akses ditolak
3. **Database required**: Role non-admin HARUS punya permissions di database
4. **Logout clears all**: Saat logout, semua permissions di-clear dari memory
5. **No fallback**: Tidak ada fallback permissions untuk security

## Logging

Sistem akan log ke console:
- `🔄 Refreshing permissions for role: [role]` - Saat load permissions
- `✅ Administrator role - full access granted` - Admin login
- `✅ Loaded X permissions for role: [role]` - Permissions loaded
- `⚠️ No permissions found for role: [role]` - Permissions tidak ditemukan
- `❌ Fatal error in refresh` - Error saat load permissions

## Best Practices

1. **Selalu logout** setelah mengubah permissions
2. **Test setiap role** setelah konfigurasi
3. **Gunakan preset** sebagai starting point
4. **Backup permissions** sebelum perubahan besar
5. **Monitor logs** untuk troubleshooting
