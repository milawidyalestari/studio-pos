# Database Migrations

## Cara Menjalankan Migration

### Option 1: PowerShell Script (Recommended untuk Windows)

```powershell
# Dari root folder project
.\scripts\run-migration.ps1 add_account_id_to_payment_types.sql
```

Jika database config berbeda:
```powershell
.\scripts\run-migration.ps1 add_account_id_to_payment_types.sql -Host localhost -Port 5432 -Database studio_pos -User postgres -Password your_password
```

### Option 2: Node.js Script

```bash
node scripts/run-migration.js add_account_id_to_payment_types.sql
```

### Option 3: Manual via psql

```bash
psql -U postgres -d studio_pos -f database/migrations/add_account_id_to_payment_types.sql
```

### Option 4: Via pgAdmin

1. Buka pgAdmin
2. Connect ke database `studio_pos`
3. Klik kanan pada database → Query Tool
4. Buka file `database/migrations/add_account_id_to_payment_types.sql`
5. Copy-paste isi file ke Query Tool
6. Klik Execute (F5)

### Option 5: Via DBeaver

1. Buka DBeaver
2. Connect ke database `studio_pos`
3. Klik SQL Editor → New SQL Script
4. Buka file `database/migrations/add_account_id_to_payment_types.sql`
5. Copy-paste isi file ke SQL Editor
6. Klik Execute SQL Statement (Ctrl+Enter)

---

## Migration: add_account_id_to_payment_types.sql

**Tujuan:** Menambahkan kolom `account_id` ke tabel `payment_types` untuk linking payment types dengan accounting accounts.

**Status:** ⚠️ BELUM DIJALANKAN

**Perubahan:**
- Menambah kolom `account_id UUID` ke tabel `payment_types`
- Kolom nullable (optional)
- Safe untuk dijalankan berkali-kali (idempotent)

**Setelah migration:**
```sql
payment_types
├── id (UUID)
├── code (VARCHAR)
├── type (VARCHAR)
├── payment_method (VARCHAR)
├── account_id (UUID) ← BARU
├── created_at (TIMESTAMP)
└── updated_at (TIMESTAMP)
```

---

## Troubleshooting

### Error: psql command not found

**Solusi:** Install PostgreSQL atau tambahkan psql ke PATH:
```
C:\Program Files\PostgreSQL\16\bin
```

### Error: password authentication failed

**Solusi:** Periksa username dan password PostgreSQL Anda.

### Error: database "studio_pos" does not exist

**Solusi:** Buat database terlebih dahulu atau periksa nama database.

---

## Verifikasi Migration Berhasil

Setelah menjalankan migration, verifikasi dengan query:

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'payment_types'
ORDER BY ordinal_position;
```

Harusnya ada kolom `account_id` dengan type `uuid` dan `is_nullable = YES`.
