# Implementasi Hak Akses Role di Dashboard

## Status Implementasi ✅

Hak akses role **SUDAH DITERAPKAN** di halaman Dashboard dengan pengecekan untuk setiap komponen.

## Komponen yang Dilindungi

### 1. Dashboard Stats (Statistik)
- **Permission**: `Dashboard` → `view_stats`
- **Lokasi**: `src/pages/Dashboard.tsx` line 46
- **Fungsi**: Menampilkan statistik total order, revenue, dll

### 2. Active Orders Table
- **Permission**: `Dashboard` → `view_orders`
- **Lokasi**: `src/pages/Dashboard.tsx` line 56
- **Fungsi**: Menampilkan tabel order yang sedang aktif

### 3. Calendar Section
- **Permission**: `Dashboard` → `view_calendar`
- **Lokasi**: `src/pages/Dashboard.tsx` line 71
- **Fungsi**: Menampilkan kalender untuk filter tanggal

### 4. Quick Access Section
- **Permission**: `Dashboard` → `view_quick_access`
- **Lokasi**: `src/pages/Dashboard.tsx` line 85
- **Fungsi**: Menampilkan tombol quick access untuk aksi cepat

## Cara Kerja

### 1. Context Provider
```typescript
// RoleAccessContext.tsx
export function useHasAccess() {
  const { permissions, userRole } = useContext(RoleAccessContext);
  return (menu: string, action: string) => {
    // Administrator always has access
    if (userRole === 'Administrator') {
      return true;
    }
    
    // Check specific permission
    const hasPermission = permissions.some(
      (perm) => perm.menu === menu && perm.action === action && perm.allowed
    );
    
    return hasPermission;
  };
}
```

### 2. Penggunaan di Dashboard
```tsx
const hasAccess = useHasAccess();

// Contoh pengecekan
{hasAccess('Dashboard', 'view_stats') && (
  <DashboardStats />
)}
```

## Setup Database

### Permissions yang Diperlukan

Jalankan script SQL berikut untuk menambahkan permissions:

```sql
-- Dashboard Stats
INSERT INTO role_permissions (role, menu, action, allowed)
VALUES 
  ('Administrator', 'Dashboard', 'view_stats', true),
  ('Manager', 'Dashboard', 'view_stats', true),
  ('Kasir', 'Dashboard', 'view_stats', true),
  ('Staff', 'Dashboard', 'view_stats', false);

-- Dashboard Orders
INSERT INTO role_permissions (role, menu, action, allowed)
VALUES 
  ('Administrator', 'Dashboard', 'view_orders', true),
  ('Manager', 'Dashboard', 'view_orders', true),
  ('Kasir', 'Dashboard', 'view_orders', true),
  ('Staff', 'Dashboard', 'view_orders', false);

-- Dashboard Calendar
INSERT INTO role_permissions (role, menu, action, allowed)
VALUES 
  ('Administrator', 'Dashboard', 'view_calendar', true),
  ('Manager', 'Dashboard', 'view_calendar', true),
  ('Kasir', 'Dashboard', 'view_calendar', true),
  ('Staff', 'Dashboard', 'view_calendar', false);

-- Dashboard Quick Access
INSERT INTO role_permissions (role, menu, action, allowed)
VALUES 
  ('Administrator', 'Dashboard', 'view_quick_access', true),
  ('Manager', 'Dashboard', 'view_quick_access', true),
  ('Kasir', 'Dashboard', 'view_quick_access', true),
  ('Staff', 'Dashboard', 'view_quick_access', false);
```

### Cara Menjalankan Script

#### Untuk Supabase (PostgreSQL):
1. Buka Supabase Dashboard
2. Pilih project Anda
3. Masuk ke SQL Editor
4. Copy-paste script di atas
5. Klik "Run"

#### Untuk SQLite (Local):
```bash
# Jalankan dari terminal
sqlite3 database/studio-pos.db < scripts/add-dashboard-quick-access-permission.sql
```

## Testing

### 1. Test sebagai Administrator
- Login sebagai Administrator
- Semua komponen Dashboard harus terlihat

### 2. Test sebagai Role Lain
- Login sebagai Manager/Kasir/Staff
- Hanya komponen dengan permission `allowed = true` yang terlihat

### 3. Test Tanpa Permission
- Buat role baru tanpa permission Dashboard
- Dashboard harus kosong atau menampilkan pesan "No access"

## Troubleshooting

### Komponen Tidak Muncul Padahal Sudah Ada Permission

1. **Cek localStorage**:
```javascript
// Di browser console
const user = JSON.parse(localStorage.getItem('azuro_user'));
console.log('Current role:', user.role);
```

2. **Cek permissions di context**:
```javascript
// Di browser console
// Lihat React DevTools → Components → RoleAccessContext
```

3. **Cek database**:
```sql
SELECT * FROM role_permissions 
WHERE role = 'NamaRole' AND menu = 'Dashboard';
```

4. **Clear cache dan reload**:
- Logout
- Clear localStorage
- Login kembali

### Permission Tidak Ter-load

1. **Cek koneksi database**
2. **Cek console untuk error**
3. **Pastikan tabel `role_permissions` ada**
4. **Pastikan user memiliki role yang valid**

## File Terkait

- `src/pages/Dashboard.tsx` - Halaman Dashboard dengan pengecekan akses
- `src/context/RoleAccessContext.tsx` - Context untuk role access
- `src/components/Sidebar.tsx` - Sidebar dengan filter menu berdasarkan role
- `src/components/dashboard/QuickAccessSection.tsx` - Quick access dengan pengecekan akses
- `scripts/add-dashboard-quick-access-permission.sql` - Script SQL untuk permission baru

## Catatan Penting

1. **Administrator** selalu memiliki akses penuh ke semua fitur
2. **Permissions** di-load saat login dan di-cache di context
3. **Logout** akan clear semua permissions
4. **Role change** memerlukan logout dan login ulang
5. Jika permission tidak ditemukan di database, akses akan **ditolak** (deny by default)

## Next Steps

Jika ingin menambahkan permission baru:

1. Tambahkan pengecekan `hasAccess()` di komponen
2. Buat script SQL untuk insert permission
3. Jalankan script di database
4. Test dengan berbagai role
5. Update dokumentasi ini
