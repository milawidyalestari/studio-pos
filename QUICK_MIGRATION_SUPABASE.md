# Quick Start: Migrasi Database ke Supabase

## 🚀 Cara Tercepat (3 Langkah)

### Opsi 1: Menggunakan Supabase CLI (Recommended)

```bash
# 1. Install Supabase CLI
npm install -g supabase

# 2. Login dan Link Project
supabase login
supabase link --project-ref YOUR_PROJECT_REF

# 3. Push Migrations
supabase db push
```

**Done!** ✅ Semua migration akan otomatis tereksekusi.

---

### Opsi 2: Manual via Dashboard (Tanpa CLI)

```powershell
# 1. Jalankan script konsolidasi
.\scripts\consolidate-migrations.ps1

# 2. Buka file yang dihasilkan
# File: database\supabase-complete-migration.sql

# 3. Copy-paste ke Supabase Dashboard
# Dashboard > SQL Editor > Paste > Run
```

**Done!** ✅ Database siap digunakan.

---

## 📋 Verifikasi Cepat

Jalankan query ini di Supabase SQL Editor:

```sql
-- Check berapa tabel yang berhasil dibuat
SELECT COUNT(*) as total_tables 
FROM information_schema.tables 
WHERE table_schema = 'public';

-- Lihat semua tabel
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

Expected result: **~30+ tables**

---

## 🔧 Troubleshooting

### Error: "relation already exists"
**Solusi:** Database sudah ada isinya. Reset dulu:
```bash
supabase db reset
```

### Error: "permission denied"
**Solusi:** Pastikan menggunakan service_role key atau owner account.

### Error: "function already exists"
**Solusi:** Normal, skip error ini atau gunakan `CREATE OR REPLACE`.

---

## 📦 Apa yang Akan Dimigrasikan?

✅ **Tables** (30+ tables)
- customers, products, orders, materials, dll
- accounting tables (chart_of_accounts, journal_entries, dll)
- system tables (employees, roles, notifications, dll)

✅ **Functions**
- update_updated_at_column()
- accounting functions
- payment functions

✅ **Triggers**
- Auto update timestamps
- Payment update triggers
- Accounting integration triggers

✅ **Indexes**
- Performance indexes untuk semua tabel utama

✅ **Default Data**
- Order statuses
- Payment types
- Default roles
- Chart of accounts
- Default admin user

---

## 🎯 Next Steps Setelah Migrasi

1. **Update Environment Variables**
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

2. **Test Connection**
   - Buka aplikasi
   - Login dengan default admin
   - Coba create/read data

3. **Setup RLS (Row Level Security)** - Optional
   ```sql
   ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
   -- Add policies sesuai kebutuhan
   ```

---

## 📚 File Penting

| File | Deskripsi |
|------|-----------|
| `SUPABASE_MIGRATION_GUIDE.md` | Panduan lengkap detail |
| `scripts/consolidate-migrations.ps1` | Script gabung migrations |
| `scripts/migrate-to-supabase.ps1` | Script auto migration |
| `database/supabase-complete-migration.sql` | Output konsolidasi |
| `supabase/migrations/*.sql` | File-file migration individual |

---

## 💡 Tips

- **Selalu backup** sebelum migrasi
- **Test di development** dulu sebelum production
- **Gunakan transaction** untuk atomic operations
- **Monitor logs** di Supabase Dashboard

---

## 🆘 Butuh Bantuan?

1. Check logs di Supabase Dashboard > Logs
2. Baca dokumentasi lengkap: `SUPABASE_MIGRATION_GUIDE.md`
3. Supabase Docs: https://supabase.com/docs
