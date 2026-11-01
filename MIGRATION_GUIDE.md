# 📦 Studio POS - Database Migration Guide

## 🎯 Overview

Panduan lengkap untuk melakukan migration database PostgreSQL untuk aplikasi Studio POS. Migration ini mencakup pembuatan schema lengkap dan data default yang diperlukan untuk menjalankan aplikasi.

## 📁 File Migration

Semua file migration berada di folder `migrations/`:

```
migrations/
├── 001_initial_schema.sql      # Schema database lengkap
├── 002_seed_data.sql            # Data default/initial
├── run-migration.bat            # Script runner untuk Windows
├── run-migration.sh             # Script runner untuk Linux/Mac
└── README.md                    # Dokumentasi detail
```

## 🚀 Quick Start

### Windows

```bash
cd migrations
run-migration.bat
```

### Linux/Mac

```bash
cd migrations
chmod +x run-migration.sh
./run-migration.sh
```

## 📋 Prerequisites

1. **PostgreSQL 12+** terinstall
2. **psql client** tersedia di PATH
3. **Akses ke PostgreSQL server** dengan user yang memiliki hak CREATE DATABASE

## 🔧 Manual Installation

### Step 1: Buat Database

```sql
CREATE DATABASE studio_pos;
```

### Step 2: Jalankan Schema Migration

```bash
psql -U postgres -d studio_pos -f migrations/001_initial_schema.sql
```

### Step 3: Jalankan Seed Data

```bash
psql -U postgres -d studio_pos -f migrations/002_seed_data.sql
```

## 📊 Database Schema

### Struktur Tabel (30+ tables)

#### 1. Master Data
- `groups` - Grup produk/kategori
- `categories` - Kategori produk  
- `units` - Satuan ukuran

#### 2. Customer & Supplier
- `customers` - Data pelanggan
- `suppliers` - Data supplier

#### 3. Inventory Management
- `materials` - Bahan baku/material
- `products` - Produk
- `product_materials` - Relasi produk-material (many-to-many)
- `inventory_movements` - Log pergerakan stok

#### 4. Order Management
- `order_statuses` - Status order (8 statuses)
- `orders` - Data order
- `order_items` - Item dalam order

#### 5. Payment & Transaction
- `payment_types` - Jenis pembayaran (5 types)
- `transaction_master` - Transaksi kasir

#### 6. Accounting System
- `chart_of_accounts` - Bagan akun (40+ accounts)
- `cash_accounts` - Akun kas (4 accounts)
- `payment_method_accounts` - Link payment method ke akun
- `journal_entries` - Jurnal umum
- `journal_entry_lines` - Detail jurnal
- `pos_accounting` - Integrasi POS-Accounting

#### 7. User Management
- `employees` - Data karyawan
- `users` - User login
- `role_permissions` - Hak akses per role (50+ permissions)

#### 8. System
- `notifications` - Notifikasi sistem
- `system_settings` - Pengaturan sistem (13 settings)

## 🔐 Default Credentials

Setelah migration selesai:

```
Username: admin
Password: admin123
Role: Administrator
```

**⚠️ PENTING**: Segera ubah password setelah login pertama!

## ✅ Verifikasi Migration

### Cek Jumlah Tabel

```sql
SELECT COUNT(*) as table_count 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

**Expected**: ~30 tables

### Cek Order Statuses

```sql
SELECT * FROM order_statuses ORDER BY display_order;
```

**Expected**: 8 statuses (Request → Selesai-Diambil)

### Cek Payment Types

```sql
SELECT code, payment_method FROM payment_types;
```

**Expected**: 5 payment types (Tunai, Transfer, QRIS, Debit, Credit)

### Cek Chart of Accounts

```sql
SELECT account_code, account_name, account_type 
FROM chart_of_accounts 
ORDER BY account_code;
```

**Expected**: ~40 accounts

### Cek Admin User

```sql
SELECT username, role, is_active FROM users WHERE username = 'admin';
```

**Expected**: admin | Administrator | true

## 🎨 Fitur Migration

### ✨ Auto-Update Triggers

Semua tabel utama memiliki trigger `updated_at` yang otomatis update timestamp ketika data diubah.

### 🔍 Performance Indexes

Migration mencakup 30+ indexes untuk optimasi query:
- Customer indexes (kode, nama, level)
- Product indexes (kode, nama, category)
- Material indexes (kode, nama, stok_aktif)
- Order indexes (order_number, customer, tanggal, status)
- Transaction indexes (date, type, code)
- Accounting indexes (account_code, type, date)

### 🔗 Foreign Key Constraints

Semua relasi antar tabel menggunakan foreign keys dengan:
- `ON DELETE CASCADE` - untuk detail records
- `ON DELETE SET NULL` - untuk optional references
- `ON DELETE RESTRICT` - untuk critical references

### 📝 Data Integrity

- UUID primary keys untuk semua tabel utama
- UNIQUE constraints untuk kode/code fields
- CHECK constraints untuk enum values
- NOT NULL constraints untuk required fields

## 🛠️ Configuration

### Environment Variables

Untuk script runner, set environment variables:

```bash
# Windows
set DB_HOST=localhost
set DB_PORT=5432
set DB_NAME=studio_pos
set DB_USER=postgres
set DB_PASSWORD=yourpassword

# Linux/Mac
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=studio_pos
export DB_USER=postgres
export DB_PASSWORD=yourpassword
```

### Custom Database Name

Jika ingin menggunakan nama database berbeda:

```bash
# Edit di script runner atau run manual
psql -U postgres -c "CREATE DATABASE my_custom_db;"
psql -U postgres -d my_custom_db -f 001_initial_schema.sql
psql -U postgres -d my_custom_db -f 002_seed_data.sql
```

## 🔄 Rollback Migration

Jika perlu rollback (hapus semua):

```sql
-- WARNING: This will delete ALL data!
DROP DATABASE IF EXISTS studio_pos;
```

Atau drop schema saja:

```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
```

## 🐛 Troubleshooting

### Error: "extension uuid-ossp does not exist"

**Solusi**:
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### Error: "permission denied"

**Solusi**: Grant privileges:
```sql
GRANT ALL PRIVILEGES ON DATABASE studio_pos TO your_username;
```

### Error: "relation already exists"

**Solusi**: Migration sudah pernah dijalankan. Jika ingin re-run:
```sql
DROP TABLE IF EXISTS table_name CASCADE;
```

### Error: "duplicate key value"

**Solusi**: Data seed sudah ada. Migration menggunakan `ON CONFLICT DO NOTHING` sehingga aman di-run ulang.

### Error: "psql command not found"

**Solusi Windows**: 
- Install PostgreSQL
- Add ke PATH: `C:\Program Files\PostgreSQL\15\bin`

**Solusi Linux**:
```bash
sudo apt-get install postgresql-client
```

**Solusi Mac**:
```bash
brew install postgresql
```

## 📦 Backup & Restore

### Backup Database

```bash
# Full backup
pg_dump -U postgres studio_pos > backup_$(date +%Y%m%d_%H%M%S).sql

# Schema only
pg_dump -U postgres -s studio_pos > schema_backup.sql

# Data only
pg_dump -U postgres -a studio_pos > data_backup.sql
```

### Restore Database

```bash
# Create database
createdb studio_pos

# Restore
psql -U postgres studio_pos < backup_20250103_120000.sql
```

## 🚢 Production Deployment

### Checklist

- [ ] Backup existing database (jika ada)
- [ ] Review migration scripts
- [ ] Test di development environment
- [ ] Test di staging environment
- [ ] Schedule maintenance window
- [ ] Run migration di production
- [ ] Verify all tables created
- [ ] Verify seed data inserted
- [ ] Test application functionality
- [ ] Update default password
- [ ] Monitor error logs
- [ ] Update documentation

### Best Practices

1. **Always Backup**: Backup sebelum migration
2. **Test First**: Test di dev/staging dulu
3. **Maintenance Window**: Schedule di jam non-peak
4. **Monitor**: Monitor logs selama dan setelah migration
5. **Rollback Plan**: Siapkan rollback plan
6. **Documentation**: Update dokumentasi

## 📈 Performance Tuning

Setelah migration, optimize PostgreSQL:

```sql
-- Analyze tables
ANALYZE;

-- Vacuum
VACUUM ANALYZE;

-- Reindex
REINDEX DATABASE studio_pos;
```

## 🔒 Security

### Post-Migration Security Steps

1. **Change Default Password**:
```sql
UPDATE users SET password = 'new_secure_password' WHERE username = 'admin';
```

2. **Create Database User** (jangan pakai postgres):
```sql
CREATE USER studiopos_app WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE studio_pos TO studiopos_app;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO studiopos_app;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO studiopos_app;
```

3. **Restrict Access**:
```sql
-- Revoke public access
REVOKE ALL ON DATABASE studio_pos FROM PUBLIC;
```

## 📚 Additional Resources

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Migration Best Practices](https://www.postgresql.org/docs/current/backup.html)
- [Performance Tuning](https://www.postgresql.org/docs/current/performance-tips.html)

## 🆘 Support

Jika ada masalah:
1. Check `migrations/README.md` untuk detail
2. Review error logs di PostgreSQL
3. Check aplikasi logs
4. Contact: admin@studiopos.com

## 📝 Changelog

### Version 1.0.0 (2025-01-03)
- ✅ Initial database schema (30+ tables)
- ✅ Complete seed data
- ✅ Accounting system integration
- ✅ Role-based permissions (50+ permissions)
- ✅ Auto-update triggers
- ✅ Performance indexes (30+ indexes)
- ✅ Foreign key constraints
- ✅ Default admin user
- ✅ System settings (13 settings)

---

**Last Updated**: 2025-01-03  
**Version**: 1.0.0  
**Maintainer**: Studio POS Development Team
