# Studio POS - Database Migration Guide

## Overview

Folder ini berisi migration scripts untuk database PostgreSQL Studio POS. Migration scripts dirancang untuk membuat dan mengkonfigurasi database dari awal dengan struktur yang lengkap dan data default yang diperlukan.

## Migration Files

### 001_initial_schema.sql
**Deskripsi**: Schema database lengkap untuk Studio POS  
**Versi**: 1.0.0  
**Fungsi**: Membuat semua tabel, relasi, index, trigger, dan function yang diperlukan

**Sections**:
1. **Master Data Tables** - Groups, Categories, Units
2. **Customer & Supplier Management** - Customers, Suppliers
3. **Inventory Management** - Materials, Products, Product Materials, Inventory Movements
4. **Order Management** - Order Statuses, Orders, Order Items
5. **Payment & Transaction** - Payment Types, Transaction Master
6. **Accounting System** - Chart of Accounts, Cash Accounts, Journal Entries
7. **User Management** - Employees, Users, Role Permissions
8. **Notifications & System** - Notifications, System Settings
9. **Indexes** - Performance optimization indexes
10. **Triggers & Functions** - Auto-update triggers

### 002_seed_data.sql
**Deskripsi**: Data default/initial untuk aplikasi  
**Versi**: 1.0.0  
**Fungsi**: Insert data awal yang diperlukan untuk menjalankan aplikasi

**Data yang di-insert**:
1. Order Statuses (Request, Desain, Cek File, dll)
2. Payment Types (Tunai, Transfer, QRIS, dll)
3. Groups & Categories
4. Units (Pcs, Meter, Roll, dll)
5. Chart of Accounts (Akun-akun akuntansi)
6. Cash Accounts
7. Default Admin User & Employee
8. Role Permissions (untuk Administrator)
9. System Settings

## Cara Menjalankan Migration

### Metode 1: Menggunakan psql (Command Line)

```bash
# 1. Buat database baru
createdb studio_pos

# 2. Jalankan migration schema
psql -U postgres -d studio_pos -f 001_initial_schema.sql

# 3. Jalankan migration seed data
psql -U postgres -d studio_pos -f 002_seed_data.sql
```

### Metode 2: Menggunakan pgAdmin

1. Buka pgAdmin
2. Buat database baru bernama `studio_pos`
3. Klik kanan pada database → **Query Tool**
4. Buka file `001_initial_schema.sql`
5. Execute (F5)
6. Buka file `002_seed_data.sql`
7. Execute (F5)

### Metode 3: Menggunakan DBeaver

1. Buka DBeaver
2. Connect ke PostgreSQL server
3. Buat database baru: `studio_pos`
4. Klik kanan pada database → **SQL Editor** → **Open SQL Script**
5. Pilih `001_initial_schema.sql` dan Execute
6. Pilih `002_seed_data.sql` dan Execute

### Metode 4: Menggunakan Docker

```bash
# 1. Start PostgreSQL container
docker run --name studio-pos-db \
  -e POSTGRES_PASSWORD=yourpassword \
  -e POSTGRES_DB=studio_pos \
  -p 5432:5432 \
  -d postgres:15

# 2. Copy migration files ke container
docker cp 001_initial_schema.sql studio-pos-db:/tmp/
docker cp 002_seed_data.sql studio-pos-db:/tmp/

# 3. Execute migrations
docker exec -it studio-pos-db psql -U postgres -d studio_pos -f /tmp/001_initial_schema.sql
docker exec -it studio-pos-db psql -U postgres -d studio_pos -f /tmp/002_seed_data.sql
```

## Struktur Database

### Tabel Utama

#### Master Data
- `groups` - Grup produk/kategori
- `categories` - Kategori produk
- `units` - Satuan ukuran

#### Customer & Supplier
- `customers` - Data pelanggan
- `suppliers` - Data supplier

#### Inventory
- `materials` - Bahan baku/material
- `products` - Produk
- `product_materials` - Relasi produk-material (many-to-many)
- `inventory_movements` - Log pergerakan stok

#### Orders
- `order_statuses` - Status order (Request, Desain, Done, dll)
- `orders` - Data order
- `order_items` - Item dalam order

#### Payment & Transaction
- `payment_types` - Jenis pembayaran
- `transaction_master` - Transaksi kasir

#### Accounting
- `chart_of_accounts` - Bagan akun
- `cash_accounts` - Akun kas
- `payment_method_accounts` - Link payment method ke akun
- `journal_entries` - Jurnal umum
- `journal_entry_lines` - Detail jurnal
- `pos_accounting` - Integrasi POS-Accounting

#### User Management
- `employees` - Data karyawan
- `users` - User login
- `role_permissions` - Hak akses per role

#### System
- `notifications` - Notifikasi sistem
- `system_settings` - Pengaturan sistem

## Default Credentials

Setelah menjalankan migration, gunakan kredensial berikut untuk login:

```
Username: admin
Password: admin123
Role: Administrator
```

**⚠️ PENTING**: Segera ubah password default setelah login pertama kali!

## Verifikasi Migration

Setelah menjalankan migration, verifikasi dengan query berikut:

```sql
-- Cek jumlah tabel
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'public';
-- Expected: ~30 tables

-- Cek order statuses
SELECT * FROM order_statuses ORDER BY display_order;
-- Expected: 8 statuses

-- Cek payment types
SELECT * FROM payment_types;
-- Expected: 5 payment types

-- Cek chart of accounts
SELECT COUNT(*) FROM chart_of_accounts;
-- Expected: ~40 accounts

-- Cek admin user
SELECT username, role FROM users WHERE username = 'admin';
-- Expected: admin | Administrator
```

## Rollback Migration

Jika perlu rollback (menghapus semua data dan struktur):

```sql
-- WARNING: This will delete ALL data!
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
```

## Troubleshooting

### Error: "extension uuid-ossp does not exist"

**Solusi**:
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### Error: "permission denied"

**Solusi**: Pastikan user PostgreSQL memiliki hak akses yang cukup:
```sql
GRANT ALL PRIVILEGES ON DATABASE studio_pos TO your_username;
```

### Error: "relation already exists"

**Solusi**: Tabel sudah ada. Jika ingin re-run migration:
```sql
-- Drop specific table
DROP TABLE IF EXISTS table_name CASCADE;

-- Or drop all and re-run
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
```

### Error: "duplicate key value violates unique constraint"

**Solusi**: Data seed sudah ada. Migration menggunakan `ON CONFLICT DO NOTHING` sehingga aman di-run ulang.

## Best Practices

1. **Backup Database**: Selalu backup database sebelum menjalankan migration
   ```bash
   pg_dump -U postgres studio_pos > backup_$(date +%Y%m%d_%H%M%S).sql
   ```

2. **Test di Development**: Test migration di environment development terlebih dahulu

3. **Version Control**: Simpan migration files di version control (Git)

4. **Naming Convention**: Gunakan naming convention yang konsisten:
   - Tables: lowercase, plural (e.g., `customers`, `orders`)
   - Columns: snake_case (e.g., `customer_name`, `created_at`)
   - Indexes: `idx_tablename_columnname`

5. **Documentation**: Update dokumentasi jika ada perubahan schema

## Migration Checklist

Sebelum menjalankan migration di production:

- [ ] Backup database existing (jika ada)
- [ ] Review migration scripts
- [ ] Test di development environment
- [ ] Test di staging environment
- [ ] Verifikasi semua tabel terbuat
- [ ] Verifikasi data seed ter-insert
- [ ] Test login dengan default credentials
- [ ] Test basic functionality (create order, add product, dll)
- [ ] Update password default
- [ ] Monitor performance dan error logs

## Support & Contact

Jika ada pertanyaan atau masalah:
- Check dokumentasi di folder `docs/`
- Review error logs di PostgreSQL
- Contact: admin@studiopos.com

## Changelog

### Version 1.0.0 (Initial Release)
- Initial database schema
- Complete table structure
- Default seed data
- Accounting system integration
- Role-based permissions
- Auto-update triggers
- Performance indexes

---

**Last Updated**: 2025-01-03  
**Maintainer**: Studio POS Development Team
