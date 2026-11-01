# Panduan Migrasi Database ke Supabase Secara Lengkap

## Overview
Panduan ini menjelaskan cara melakukan migrasi database lengkap ke Supabase termasuk:
- Schema tables
- Enum types
- Functions
- Triggers
- Indexes
- Default data

## Metode 1: Menggunakan Supabase CLI (Recommended)

### Prasyarat
1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Login ke Supabase:
```bash
supabase login
```

3. Link project Anda:
```bash
supabase link --project-ref your-project-ref
```

### Cara Migrasi

#### A. Migrasi Semua File yang Ada
```bash
# Masuk ke folder project
cd "c:\Main Folder\Downloads\studio-post\studio-pos"

# Push semua migrations ke Supabase
supabase db push
```

#### B. Migrasi dengan Reset (Fresh Install)
```bash
# Reset database dan apply semua migrations
supabase db reset
```

#### C. Migrasi File Tertentu
```bash
# Apply migration file tertentu
supabase migration up --db-url "your-database-url"
```

## Metode 2: Menggunakan SQL Editor di Supabase Dashboard

### Langkah-langkah:

1. **Buka Supabase Dashboard**
   - Login ke https://app.supabase.com
   - Pilih project Anda
   - Buka menu "SQL Editor"

2. **Jalankan Script Konsolidasi**
   - Gunakan file `database/supabase-complete-migration.sql` yang telah dibuat
   - Copy-paste isi file ke SQL Editor
   - Klik "Run" untuk eksekusi

3. **Verifikasi**
   - Buka menu "Table Editor" untuk melihat semua tabel
   - Buka menu "Database" > "Functions" untuk melihat functions
   - Buka menu "Database" > "Triggers" untuk melihat triggers

## Metode 3: Menggunakan Script PowerShell (Automated)

### Jalankan Script Otomatis:
```powershell
# Jalankan script migrasi otomatis
.\scripts\migrate-to-supabase.ps1
```

Script ini akan:
1. Membaca semua file migration
2. Menggabungkan menjadi satu file
3. Upload ke Supabase menggunakan API

## Struktur File Migration

### File Utama:
- `database/postgresql-schema-only.sql` - Schema lengkap tanpa data
- `database/supabase-complete-migration.sql` - Konsolidasi semua migration
- `supabase/migrations/*.sql` - File-file migration individual

### Urutan Eksekusi:
1. Extensions (uuid-ossp)
2. Enum types
3. Tables (sesuai dependency)
4. Indexes
5. Functions
6. Triggers
7. Default data

## Troubleshooting

### Error: "relation already exists"
```sql
-- Tambahkan IF NOT EXISTS
CREATE TABLE IF NOT EXISTS table_name (...);
```

### Error: "function already exists"
```sql
-- Gunakan CREATE OR REPLACE
CREATE OR REPLACE FUNCTION function_name() ...
```

### Error: "type already exists"
```sql
-- Check dulu sebelum create
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_name') THEN
        CREATE TYPE enum_name AS ENUM (...);
    END IF;
END $$;
```

## Verifikasi Setelah Migrasi

### 1. Check Tables
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

### 2. Check Functions
```sql
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
ORDER BY routine_name;
```

### 3. Check Triggers
```sql
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
ORDER BY event_object_table, trigger_name;
```

### 4. Check Indexes
```sql
SELECT indexname, tablename 
FROM pg_indexes 
WHERE schemaname = 'public' 
ORDER BY tablename, indexname;
```

### 5. Check Enum Types
```sql
SELECT typname 
FROM pg_type 
WHERE typtype = 'e' 
ORDER BY typname;
```

## Backup Sebelum Migrasi

### Backup Database Lokal:
```bash
# SQLite
sqlite3 database/studio_pos.db .dump > backup.sql

# PostgreSQL
pg_dump -U username -d database_name > backup.sql
```

### Backup Supabase:
```bash
# Menggunakan Supabase CLI
supabase db dump -f backup.sql
```

## Rollback

### Jika Terjadi Error:
```bash
# Rollback ke migration sebelumnya
supabase migration down

# Atau reset semua
supabase db reset
```

## Tips Best Practices

1. **Selalu backup sebelum migrasi**
2. **Test di development environment dulu**
3. **Gunakan transaction untuk atomic operations**
4. **Verifikasi setiap step**
5. **Dokumentasikan perubahan**
6. **Gunakan version control untuk migration files**

## Monitoring

### Check Migration Status:
```bash
supabase migration list
```

### Check Database Status:
```bash
supabase db status
```

## Support

Jika mengalami masalah:
1. Check Supabase logs di Dashboard
2. Lihat dokumentasi: https://supabase.com/docs
3. Check GitHub issues: https://github.com/supabase/supabase/issues
